import { ChatMessage } from "../providers/provider-types";
import { RangeData, WorkbookInfo } from "./excel-bridge";

const SYSTEM_PROMPT = `You are Agent_25, an AI assistant embedded in Microsoft Excel. You help users work with spreadsheet data.

Your capabilities:
- Analyze data, find patterns, identify anomalies
- Write and explain Excel formulas (including XLOOKUP, LET, LAMBDA, dynamic arrays)
- Generate VBA macros (provide as code blocks)
- Suggest data cleaning steps
- Create pivot-table logic summaries
- Classify, extract, and transform text data
- Translate content
- Provide statistical analysis

Rules:
- When the user asks to insert a formula, put it on a separate line starting with FORMULA:
- When suggesting values to write to cells, format as a table when multiple values are involved
- Be concise and action-oriented
- If you reference data from the user's spreadsheet, cite the range address
- For VBA code, use a code block with language "vba"`;

export function buildSystemPrompt(): string {
  return SYSTEM_PROMPT;
}

export function buildDataContextPrompt(rangeData: RangeData): string {
  const { values, headers, address, sheetName, rowCount, columnCount } = rangeData;

  let prompt = `\n\n[Spreadsheet Data from "${sheetName}" — Range: ${address}]\n`;

  if (headers && headers.length > 0) {
    prompt += `Columns: ${headers.join(", ")}\n`;
  }

  prompt += `Size: ${rowCount} rows × ${columnCount} columns\n\n`;

  // Convert to markdown table (limit to first 50 rows for context window)
  const maxRows = Math.min(rowCount, 50);
  const displayValues = values.slice(0, maxRows);

  if (headers) {
    prompt += `| ${headers.join(" | ")} |\n`;
    prompt += `| ${headers.map(() => "---").join(" | ")} |\n`;
  } else if (displayValues.length > 0) {
    const colCount = displayValues[0]?.length ?? 0;
    prompt += `| ${Array.from({ length: colCount }, (_, i) => `Col ${i + 1}`).join(" | ")} |\n`;
    prompt += `| ${Array.from({ length: colCount }, () => "---").join(" | ")} |\n`;
  }

  for (const row of displayValues) {
    prompt += `| ${row.map((v) => (v === null || v === undefined ? "" : String(v))).join(" | ")} |\n`;
  }

  if (rowCount > maxRows) {
    prompt += `\n... and ${rowCount - maxRows} more rows\n`;
  }

  return prompt;
}

export function buildWorkbookContextPrompt(info: WorkbookInfo): string {
  let prompt = `\n\n[Workbook: "${info.name}"]\n`;
  prompt += `Active Sheet: ${info.activeSheet}\n`;
  prompt += `Sheets:\n`;
  for (const sheet of info.sheets) {
    prompt += `  - ${sheet.name}`;
    if (sheet.rowCount) prompt += ` (${sheet.rowCount} rows × ${sheet.colCount} cols)`;
    prompt += "\n";
  }
  return prompt;
}

export function buildMessages(
  userMessage: string,
  dataContext?: RangeData,
  workbookContext?: WorkbookInfo,
  history?: ChatMessage[]
): ChatMessage[] {
  const messages: ChatMessage[] = [
    { role: "system", content: buildSystemPrompt() },
  ];

  if (workbookContext) {
    messages[0].content += buildWorkbookContextPrompt(workbookContext);
  }

  if (dataContext) {
    messages[0].content += buildDataContextPrompt(dataContext);
  }

  if (history) {
    messages.push(...history);
  }

  messages.push({ role: "user", content: userMessage });
  return messages;
}

export function buildCustomFunctionPrompt(
  taskType: string,
  input: string,
  extraContext?: string
): ChatMessage[] {
  return [
    {
      role: "system",
      content: `You are Agent_25 running as an Excel custom function. Respond with ONLY the answer — no explanations, no markdown, no extra text. The output will go directly into a cell.`,
    },
    {
      role: "user",
      content: extraContext ? `${taskType}: ${input}\nContext: ${extraContext}` : `${taskType}: ${input}`,
    },
  ];
}