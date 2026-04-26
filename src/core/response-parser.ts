export interface ParsedAction {
  type: "formula" | "table" | "text" | "vba";
  content: string;
  address?: string;
}

const EXCEL_FORMULA_PATTERN = /(?:^|\n)FORMULA:\s*(=[^\n]+)/;
const FORMULA_INLINE_PATTERN = /=\s*[A-Z]+\([^)]*\)/;
const VBA_BLOCK_PATTERN = /```vba\n([\s\S]*?)```/;
const TABLE_PATTERN = /\|.+\|[\r\n]+\|[-\s|]+\|[\r\n]+(\|.+\|[\r\n]?)+/;

export function parseResponse(text: string): ParsedAction[] {
  const actions: ParsedAction[] = [];

  // Check for explicit FORMULA: marker
  const formulaMatch = text.match(EXCEL_FORMULA_PATTERN);
  if (formulaMatch) {
    actions.push({ type: "formula", content: formulaMatch[1].trim() });
  } else {
    // Check for inline formula suggestion
    const inlineMatch = text.match(FORMULA_INLINE_PATTERN);
    if (inlineMatch) {
      actions.push({ type: "formula", content: inlineMatch[0].trim() });
    }
  }

  // Check for VBA code block
  const vbaMatch = text.match(VBA_BLOCK_PATTERN);
  if (vbaMatch) {
    actions.push({ type: "vba", content: vbaMatch[1].trim() });
  }

  // Check for table data
  const tableMatch = text.match(TABLE_PATTERN);
  if (tableMatch) {
    actions.push({ type: "table", content: tableMatch[0].trim() });
  }

  // Always include the full text
  actions.push({ type: "text", content: text });

  return actions;
}

export function hasFormula(actions: ParsedAction[]): boolean {
  return actions.some((a) => a.type === "formula");
}

export function hasVBA(actions: ParsedAction[]): boolean {
  return actions.some((a) => a.type === "vba");
}

export function extractFormula(actions: ParsedAction[]): string | null {
  const formula = actions.find((a) => a.type === "formula");
  return formula?.content ?? null;
}

export function extractTableAsArrays(text: string): (string | null)[][] {
  const lines = text
    .split("\n")
    .filter((l) => l.trim().startsWith("|") && l.trim().endsWith("|"))
    .filter((l) => !l.match(/^\|[\s\-|]+\|$/)); // skip separator rows

  return lines.map((line) =>
    line
      .split("|")
      .slice(1, -1)
      .map((cell) => {
        const trimmed = cell.trim();
        return trimmed === "" ? null : trimmed;
      })
  );
}