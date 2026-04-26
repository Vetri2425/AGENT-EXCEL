export interface RangeData {
  values: (string | number | boolean | null)[][];
  rowCount: number;
  columnCount: number;
  address: string;
  sheetName: string;
  headers?: string[];
}

export interface WorkbookInfo {
  name: string;
  sheets: { name: string; usedRangeAddress?: string; rowCount?: number; colCount?: number }[];
  activeSheet: string;
}

export class ExcelBridge {
  async getSelectedRange(): Promise<RangeData> {
    await Excel.run(async (context) => {
      const range = context.workbook.getSelectedRange();
      range.load(["address", "values", "rowCount", "columnCount", "worksheetOrChart"]);
      await context.sync();
      // Return handled below
    });
    // Office.js requires Excel.run for each operation — using helper
    return this._runSafe(async (context) => {
      const range = context.workbook.getSelectedRange();
      range.load(["address", "values", "rowCount", "columnCount"]);
      const sheet = range.worksheet;
      sheet.load("name");
      await context.sync();

      return {
        values: range.values as any,
        rowCount: range.rowCount,
        columnCount: range.columnCount,
        address: range.address,
        sheetName: sheet.name,
        headers: this.extractHeaders(range.values as any),
      };
    });
  }

  async getRangeValues(address: string): Promise<RangeData> {
    return this._runSafe(async (context) => {
      const range = context.workbook.worksheets.getActiveWorksheet().getRange(address);
      range.load(["address", "values", "rowCount", "columnCount"]);
      const sheet = range.worksheet;
      sheet.load("name");
      await context.sync();

      return {
        values: range.values as any,
        rowCount: range.rowCount,
        columnCount: range.columnCount,
        address: range.address,
        sheetName: sheet.name,
        headers: this.extractHeaders(range.values as any),
      };
    });
  }

  async getUsedRange(sheetName?: string): Promise<RangeData> {
    return this._runSafe(async (context) => {
      const sheet = sheetName
        ? context.workbook.worksheets.getItem(sheetName)
        : context.workbook.worksheets.getActiveWorksheet();
      const range = sheet.getUsedRange();
      range.load(["address", "values", "rowCount", "columnCount"]);
      sheet.load("name");
      await context.sync();

      return {
        values: range.values as any,
        rowCount: range.rowCount,
        columnCount: range.columnCount,
        address: range.address,
        sheetName: sheet.name,
        headers: this.extractHeaders(range.values as any),
      };
    });
  }

  async writeToCell(value: string | number, address?: string): Promise<void> {
    await this._runSafe(async (context) => {
      const range = address
        ? context.workbook.worksheets.getActiveWorksheet().getRange(address)
        : context.workbook.getSelectedRange();
      range.values = [[value]];
      await context.sync();
    });
  }

  async writeToRange(startAddress: string, values: (string | number | null)[][]): Promise<void> {
    await this._runSafe(async (context) => {
      const sheet = context.workbook.worksheets.getActiveWorksheet();
      const startRange = sheet.getRange(startAddress);
      const endRow = startRange.rowIndex + values.length - 1;
      const endCol = startRange.columnIndex + (values[0]?.length ?? 1) - 1;
      const targetRange = sheet.getRangeByIndexes(
        startRange.rowIndex,
        startRange.columnIndex,
        values.length,
        values[0]?.length ?? 1
      );
      targetRange.values = values as any;
      await context.sync();
    });
  }

  async addFormula(address: string, formula: string): Promise<void> {
    await this._runSafe(async (context) => {
      const range = context.workbook.worksheets.getActiveWorksheet().getRange(address);
      range.formulas = [[formula]];
      await context.sync();
    });
  }

  async getActiveCellFormula(): Promise<string | null> {
    return this._runSafe(async (context) => {
      const range = context.workbook.getSelectedRange().getCell(0, 0);
      range.load("formulas");
      await context.sync();
      const formula = (range.formulas as any)[0][0] as string;
      return formula.startsWith("=") ? formula : null;
    });
  }

  async getWorkbookMetadata(): Promise<WorkbookInfo> {
    return this._runSafe(async (context) => {
      const workbook = context.workbook;
      workbook.load("name");
      const sheets = workbook.worksheets;
      sheets.load("items");
      await context.sync();

      const activeSheet = workbook.worksheets.getActiveWorksheet();
      activeSheet.load("name");
      await context.sync();

      const sheetInfos = [];
      for (const sheet of sheets.items) {
        sheet.load("name");
        try {
          const usedRange = sheet.getUsedRange();
          usedRange.load(["address", "rowCount", "columnCount"]);
          await context.sync();
          sheetInfos.push({
            name: sheet.name,
            usedRangeAddress: usedRange.address,
            rowCount: usedRange.rowCount,
            colCount: usedRange.columnCount,
          });
        } catch {
          sheetInfos.push({ name: sheet.name });
        }
      }

      return {
        name: workbook.name,
        sheets: sheetInfos,
        activeSheet: activeSheet.name,
      };
    });
  }

  private extractHeaders(values: (string | number | boolean | null)[][]): string[] | undefined {
    if (!values || values.length < 2) return undefined;
    const firstRow = values[0];
    const isHeaderRow = firstRow.every((v) => typeof v === "string" && v.length > 0);
    return isHeaderRow ? (firstRow as string[]) : undefined;
  }

  private async _runSafe<T>(fn: (context: Excel.RequestContext) => Promise<T>): Promise<T> {
    try {
      return await Excel.run(fn);
    } catch (error: any) {
      if (error?.code === "GeneralException" && error?.message?.includes("context is not available")) {
        throw new Error("Excel context lost — please ensure the workbook is open and try again.");
      }
      throw new Error(`Excel error: ${error?.message || error}`);
    }
  }
}

let instance: ExcelBridge | null = null;

export function getExcelBridge(): ExcelBridge {
  if (!instance) instance = new ExcelBridge();
  return instance;
}