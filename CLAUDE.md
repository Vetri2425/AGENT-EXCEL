# CLAUDE.md — Agent_25

## Project Overview

Agent_25 is a Microsoft Excel Office Add-in that embeds an AI assistant directly into Excel. It connects to **local or cloud Ollama models** and any **OpenAI-compatible API endpoint** (Groq, Together AI, OpenRouter, etc.) using a BYOK (Bring Your Own Key) architecture. No vendor lock-in — the user controls their AI provider and API keys.

**What it does:** Lets users chat with their spreadsheet data, generate formulas, extract entities, classify text, translate, summarize, debug formulas, and analyze data — all from inside Excel.

**Tech stack:** React 18 + TypeScript 5, Webpack 5, Office.js (Excel Add-in platform), no heavy AI SDKs (raw `fetch` against OpenAI-compatible endpoints).

---

## Build & Run Commands

```bash
npm install          # Install dependencies
npm start            # Dev server (HTTPS on https://localhost:3000)
npm run build        # Production build to dist/
npm run typecheck    # TypeScript type checking (tsc --noEmit)
```

**Dev server:** Runs on `https://localhost:3000` with HMR. The add-in manifest references this URL.

**Sideload:** Excel > Insert > Add-ins > Upload `manifest.xml`

**Ollama CORS requirement:** Local Ollama must be started with `OLLAMA_ORIGINS="https://localhost:3000"` (or `*` for dev) — the add-in runs in a WebView/browser context that enforces CORS.

---

## Architecture

### Three Surfaces, One Shared Runtime

All three integration points share a single JavaScript runtime so they can access the same state (provider config, API keys, conversation history):

```
┌─────────────────────────────────────────────┐
│  Ribbon Tab    │  Task Pane   │  Custom     │
│  (commands.ts) │  (React)     │  Functions  │
│                │              │  (functions) │
└───────┬────────┴──────┬───────┴──────┬──────┘
        └───────────────┼──────────────┘
                        │  Shared Runtime
               ┌────────▼────────┐
               │   Agent Core    │
               └────────┬────────┘
                        │
               ┌────────▼────────┐
               │ Provider Layer   │
               │ (BYOK Router)    │
               └──┬─────┬────┬───┘
                  │     │    │
            Ollama  OpenAI  Custom
            Local   Compat  Endpoint
```

### Webpack Entry Points

| Entry | Source | Output | Purpose |
|---|---|---|---|
| `taskpane` | `src/taskpane/index.tsx` | `taskpane.js` + `taskpane.html` | React chat UI side panel |
| `commands` | `src/commands/commands.ts` | `commands.js` | Ribbon button action handlers |
| `functions` | `src/custom-functions/functions.ts` | `functions.js` + `functions.html` | `=AGENT25.*` cell functions |

### Key Architectural Decisions

1. **OpenAI-compatible client only** — Ollama, Groq, Together, OpenRouter all use the same `/v1/chat/completions` format. One client (`llm-client.ts`) handles all providers by changing `baseUrl` + `apiKey`. No per-provider SDKs.

2. **Singleton services** — `ProviderManager`, `LLMClient`, `ExcelBridge`, `ConversationManager` are all singleton instances via `getX()` functions. This ensures shared state across the task pane, custom functions, and commands.

3. **Encrypted key storage** — API keys are encrypted with AES-GCM via Web Crypto API (`key-vault.ts`) before storing in localStorage. The `ProviderConfig.apiKey` field is cleared after encryption; decrypted keys are only held in memory during API calls.

4. **Streaming in task pane only** — Custom functions must return a single value (Excel constraint). Only the task pane chat uses streaming via `ReadableStream` + SSE parsing.

5. **XML manifest required** — Custom functions do not support the unified JSON manifest format. Must use the XML manifest (`manifest.xml`).

---

## Source Layout

```
src/
├── commands/commands.ts              # Ribbon button handlers (analyzeSelection, explainFormula)
├── custom-functions/
│   ├── functions.ts                   # 10 @customfunction definitions (=AGENT25.*)
│   ├── functions-metadata.json        # Machine-readable function metadata for Office.js
│   └── functions.html                 # Shared runtime loader for custom functions
├── taskpane/
│   ├── index.tsx                      # Entry point — ReactDOM render
│   ├── App.tsx                        # Tab router (Chat | Settings)
│   ├── components/
│   │   ├── ChatPanel.tsx              # Main chat interface with streaming, data attachment, actions
│   │   ├── MessageBubble.tsx          # Individual message display
│   │   ├── SettingsPanel.tsx          # Provider list, add/edit/delete, auto-detect, test connection
│   │   ├── ProviderSelector.tsx       # Add/edit provider form with presets
│   │   ├── ModelSelector.tsx          # Model dropdown (populated dynamically)
│   │   ├── ConnectionStatus.tsx       # Connection test result display
│   │   ├── DataSourcePicker.tsx       # Select Excel range to attach as chat context
│   │   └── ResponseActions.tsx        # "Insert Formula", "Insert to Cell", "Copy VBA" buttons
│   └── styles/taskpane.css            # Full CSS — Excel-inspired theme, CSS variables
├── core/
│   ├── provider-manager.ts            # BYOK provider registry — CRUD, routing, auto-detect, test connection
│   ├── llm-client.ts                  # OpenAI-compatible HTTP client — chat + streamChat + listModels
│   ├── excel-bridge.ts                # Office.js wrapper — read/write ranges, formulas, workbook metadata
│   ├── prompt-builder.ts              # Build system prompts with Excel data context (markdown tables)
│   ├── response-parser.ts             # Parse AI responses — detect formulas, VBA, tables, extract actions
│   ├── conversation-manager.ts         # Chat history with per-workbook storage, auto-trim
│   └── key-vault.ts                   # AES-GCM encrypt/decrypt for API keys in localStorage
├── providers/
│   ├── provider-types.ts              # TypeScript interfaces (ProviderConfig, ChatMessage, ModelInfo) + defaults
│   ├── ollama.ts                      # Ollama-specific constants, URL builders, CORS docs
│   └── openai-compat.ts               # Generic adapter, URL validation, display name helpers
├── types/office.d.ts                  # TypeScript declarations for Office.js and Excel namespace
└── utils/
    ├── logger.ts                      # Leveled logger (debug/info/warn/error)
    └── helpers.ts                     # generateId, truncateText, formatFileSize, escapeHtml
```

---

## Core Module Details

### ProviderManager (`core/provider-manager.ts`)

Central BYOK orchestrator. Stores provider configs in `localStorage` under `agent25_providers`. Manages:
- **Active provider** — `setActive(id)` switches which provider receives AI requests
- **CRUD** — `add()`, `update()`, `remove()` with encrypted key storage
- **Auto-detect** — `autoDetectOllama()` probes `localhost:11434/api/tags`
- **Test connection** — `testConnection()` hits provider's model list endpoint, returns `{ok, models, error}`
- **Listener pattern** — `onChange(fn)` for React re-renders when provider state changes

### LLMClient (`core/llm-client.ts`)

Single HTTP client for all OpenAI-compatible providers:
- `chat(config, messages)` — Non-streaming completion, returns full string
- `streamChat(config, messages)` — Async generator yielding content deltas from SSE stream
- `listModels(config)` — Fetch available models from provider
- `cancel()` — Abort active streaming request
- Routes: `${config.baseUrl}/v1/chat/completions` (works for Ollama, Groq, Together, OpenRouter)
- Auth: `Authorization: Bearer ${apiKey}` header (omitted for local Ollama)

### ExcelBridge (`core/excel-bridge.ts`)

Office.js wrapper with error handling:
- `getSelectedRange()` — Returns `RangeData` (values, address, headers, sheet name)
- `getRangeValues(address)` — Read arbitrary range
- `getUsedRange(sheetName?)` — Get all data from a sheet
- `writeToCell(value, address?)` — Write to active cell or specified address
- `writeToRange(startAddress, values)` — Write 2D array
- `addFormula(address, formula)` — Insert an `=` formula
- `getActiveCellFormula()` — Read the formula from the active cell
- `getWorkbookMetadata()` — Sheet names, used ranges, active sheet
- All methods wrapped in `_runSafe()` with context-lost error handling

### PromptBuilder (`core/prompt-builder.ts`)

Two prompt modes:
1. **Chat mode** — `buildMessages(userMsg, rangeData?, workbookInfo?, history?)` — System prompt with Excel-specific instructions, optional data context as markdown table, conversation history
2. **Custom function mode** — `buildCustomFunctionPrompt(task, input, extraContext?)` — Minimal system prompt instructing cell-output-only responses (no markdown, no explanations)

### ResponseParser (`core/response-parser.ts`)

Detects actionable content in AI responses:
- `FORMULA:` marker — explicit formula insertion
- Inline formula pattern — `=FUNCTION(...)` detection
- VBA code blocks — ````vba ... ````
- Markdown tables — for multi-cell data insertion

---

## Custom Functions Reference

All registered under the `AGENT25` namespace. Defined in `src/custom-functions/functions.ts` with metadata in `functions-metadata.json`.

| Function | Signature | Returns | Notes |
|---|---|---|---|
| `ASK` | `(prompt: string)` | string | General Q&A |
| `ASK_WITH_DATA` | `(prompt: string, dataRange: string[][])` | string | Q&A with cell data context |
| `EXTRACT` | `(text: string, what: string)` | string | Entity extraction ("email addresses", "names") |
| `CLASSIFY` | `(text: string, categories: string)` | string | Returns single category name |
| `SUMMARIZE` | `(dataRange: string[][])` | string | Summarize a range of text |
| `TRANSLATE` | `(text: string, language: string)` | string | Translation to target language |
| `FORMULA` | `(description: string)` | string | Natural language to Excel formula |
| `FIX_FORMULA` | `(formula: string)` | string | Debug/fix a broken formula |
| `FORMAT` | `(text: string, format: string)` | string | Text transformation (title case, etc.) |
| `SENTIMENT` | `(text: string)` | string | Positive/Negative/Neutral |

All functions route through `executePrompt()` which uses the active provider's config from `ProviderManager`.

---

## Ribbon Commands

Registered in `manifest.xml` under the `Agent_25` ribbon tab:

| Button | Action ID | Handler | Behavior |
|---|---|---|---|
| Open Panel | `Agent25OpenPanel` | `ShowTaskpane` | Opens/focuses task pane |
| Analyze | `Agent25Analyze` | `analyzeSelection` | Reads selected data, sends to AI, adds comment |
| Explain | `Agent25Explain` | `explainFormula` | Reads active cell formula, sends to AI, adds explanation comment |

Action handlers are in `src/commands/commands.ts` and associated via `Office.actions.associate()`.

---

## Provider Configuration

### ProviderConfig interface

```typescript
{
  id: string;              // Auto-generated (prov_TIMESTAMP_RANDOM)
  name: string;            // Display name
  type: "ollama-local" | "ollama-cloud" | "openai-compat"
  baseUrl: string;         // API endpoint root
  apiKey?: string;         // Encrypted after storage
  defaultModel: string;    // Model ID to use
  models: string[];        // Available models (populated by test connection)
  isDefault: boolean;       // Auto-activated on first run
  maxTokens: number;       // Default 4096
  temperature: number;     // Default 0.7
}
```

### Pre-configured providers

Defined in `src/providers/provider-types.ts` as `PRECONFIGURED_PROVIDERS`:
- **Groq** (`api.groq.com/openai/v1`) — Llama 3.3 70B, Mixtral
- **OpenRouter** (`openrouter.ai/api/v1`) — Multi-model gateway
- **Together AI** (`api.together.xyz/v1`) — Llama 3.3 70B Turbo
- **Ollama (Cloud)** — Empty template for user to fill in

### Default provider

On first run, a single **Ollama (Local)** provider at `http://localhost:11434` is created.

---

## Key Constraints & Gotchas

1. **CORS** — The add-in runs in WebView2/browser. Local Ollama **must** be configured with `OLLAMA_ORIGINS`. Without it, `fetch()` to `localhost:11434` will be blocked. Documented in `src/providers/ollama.ts`.

2. **XML manifest only** — Custom functions require the XML manifest format. The newer JSON-based unified manifest does not support custom functions (as of 2026).

3. **Shared runtime** — The manifest's `<Runtime>` element with `lifetime="long"` is required so custom functions and task pane share state. Without it, custom functions cannot access `ProviderManager`.

4. **No streaming in custom functions** — Excel custom functions return a single `Promise<string>`. Streaming only works in the task pane chat UI.

5. **API keys never stored in plain text** — `ProviderConfig.apiKey` is set to `undefined` after encryption. Decrypted keys exist only in memory during `LLMClient.chat()` / `LLMClient.streamChat()` calls.

6. **Icons required** — The manifest references `icon-16.png`, `icon-32.png`, `icon-80.png` in `assets/icons/`. These must exist for the add-in to load. Use `assets/icons/generate-icons.html` to create them.

7. **HTTPS required** — Office Add-ins require HTTPS. The dev server uses a self-signed cert. Excel may warn about this on first sideload.

---

## Adding New Features

### Adding a new custom function

1. Add the function in `src/custom-functions/functions.ts` with `@customfunction AGENT25.NAME` JSDoc
2. Add the metadata entry in `src/custom-functions/functions-metadata.json`
3. The function automatically routes through `executePrompt()` → active provider

### Adding a new provider type

1. Add the type to `ProviderType` union in `src/providers/provider-types.ts`
2. Add any provider-specific logic to `src/core/llm-client.ts` (if API format differs from OpenAI)
3. Add a preset to `PRECONFIGURED_PROVIDERS` or `DEFAULT_PROVIDERS`
4. Update `ProviderSelector.tsx` to show the new type in the dropdown

### Adding a new ribbon button

1. Add `<Control xsi:type="Button">` to `manifest.xml` under `Agent25Group`
2. Add string resources in the `<Resources>` section
3. Create the handler function in `src/commands/commands.ts`
4. Register with `Office.actions.associate(actionId, handler)`

---

## Testing

There are no automated tests currently. Manual verification:

1. **Sideload** — Load `manifest.xml` in Excel, verify Agent_25 tab appears
2. **Provider setup** — Settings > Auto-detect Ollama > Test Connection
3. **Chat** — Type a message, verify streaming response in task pane
4. **Insert to cell** — Click "Insert" on a response, verify cell value changes
5. **Custom function** — Type `=AGENT25.ASK("What is 2+2?")` in a cell
6. **Data context** — Select range > "Attach Data" > Ask question about data
7. **Ribbon** — Click "Analyze" or "Explain" buttons
8. **Error handling** — Stop Ollama, verify graceful error (no crash)