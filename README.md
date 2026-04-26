# Agent_25 — AI-Powered Excel Add-in

An AI assistant for Microsoft Excel that works with **local or cloud Ollama models** and any **OpenAI-compatible API endpoint** (Groq, Together AI, OpenRouter, etc.) via BYOK (Bring Your Own Key).

## Features

- **Task Pane Chat** — Stream AI responses in a side panel, attach spreadsheet data as context
- **Custom Functions** — Use `=AGENT25.ASK()`, `=AGENT25.FORMULA()`, `=AGENT25.EXTRACT()` directly in cells
- **Ribbon Commands** — One-click "Analyze Selection" and "Explain Formula" buttons
- **BYOK Provider System** — Configure any OpenAI-compatible endpoint with your own API key
- **Local Ollama Support** — Run AI locally with zero cloud dependency
- **Encrypted Key Storage** — API keys are encrypted with AES-GCM before storage

## Quick Start

### Prerequisites

- Node.js 18+
- npm
- Microsoft Excel (Microsoft 365)
- Ollama (for local AI) or an API key for a cloud provider

### Setup

```bash
# Install dependencies
npm install

# Start dev server (HTTPS on port 3000)
npm start
```

### Sideload in Excel

1. Open Excel > Insert > Add-ins > Manage My Add-ins > Upload My Add-in
2. Browse to `manifest.xml` in this project
3. The Agent_25 tab appears in the ribbon

### Configure Ollama (Local)

```bash
# Start Ollama with CORS enabled for the add-in
OLLAMA_ORIGINS="https://localhost:3000" ollama serve

# Pull a model
ollama pull llama3.2
```

The add-in will auto-detect Ollama on `localhost:11434`.

### Configure Cloud Providers

Open Settings in the add-in and select a pre-configured provider (Groq, OpenRouter, Together AI) or add a custom endpoint with your API key.

## Custom Functions

| Function | Description |
|---|---|
| `=AGENT25.ASK("question")` | Ask the AI a question |
| `=AGENT25.ASK_WITH_DATA("question", A1:D10)` | Ask about specific data |
| `=AGENT25.EXTRACT(A1, "email addresses")` | Extract entities from text |
| `=AGENT25.CLASSIFY(A1, "Positive,Negative,Neutral")` | Classify text |
| `=AGENT25.SUMMARIZE(A1:A10)` | Summarize a range |
| `=AGENT25.TRANSLATE(A1, "Spanish")` | Translate text |
| `=AGENT25.FORMULA("sum of column A where B is yes")` | Generate a formula |
| `=AGENT25.FIX_FORMULA("=VLOKUP(...)")` | Fix a broken formula |
| `=AGENT25.FORMAT(A1, "title case")` | Format text |
| `=AGENT25.SENTIMENT(A1)` | Sentiment analysis |

## Architecture

```
Excel App
├── Ribbon Tab (Agent_25)
├── Task Pane (React Chat UI)
├── Custom Functions (=AGENT25.*)
└── Shared Runtime
    ├── ProviderManager (BYOK routing)
    ├── LLMClient (OpenAI-compatible HTTP)
    ├── ExcelBridge (Office.js wrapper)
    └── ConversationManager (chat history)
```

## Build for Production

```bash
npm run build
```

Output goes to `dist/`. Host the files on any HTTPS server and update the URLs in `manifest.xml`.

## Supported Providers

| Provider | Type | API Format |
|---|---|---|
| Ollama (Local) | Local | OpenAI-compatible |
| Ollama (Cloud) | Self-hosted | OpenAI-compatible |
| Groq | Cloud | OpenAI-compatible |
| Together AI | Cloud | OpenAI-compatible |
| OpenRouter | Cloud | OpenAI-compatible |
| Any OpenAI-compatible | Custom | OpenAI-compatible |

## License

MIT