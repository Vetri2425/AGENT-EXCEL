declare namespace Excel {
  function run<T>(callback: (context: RequestContext) => Promise<T>): Promise<T>;

  interface RequestContext {
    workbook: Workbook;
    sync(pass?: any): Promise<void>;
  }

  interface Workbook {
    name: string;
    worksheets: WorksheetCollection;
    getSelectedRange(): Range;
  }

  interface WorksheetCollection {
    items: Worksheet[];
    getActiveWorksheet(): Worksheet;
    getItem(name: string): Worksheet;
    load(arg: any): void;
  }

  interface Worksheet {
    name: string;
    getUsedRange(): Range;
    getRange(address: string): Range;
    getRangeByIndexes(row: number, col: number, rowCount: number, colCount: number): Range;
    load(arg: any): void;
  }

  interface Range {
    address: string;
    values: any[][];
    formulas: any[][];
    rowCount: number;
    columnCount: number;
    rowIndex: number;
    columnIndex: number;
    worksheet: Worksheet;
    comments: Comments;
    load(arg: any): void;
    getCell(row: number, col: number): Range;
  }

  interface Comments {
    add(content: string): Comment;
  }

  interface Comment {}
}

declare namespace Office {
  function onReady(callback?: () => void): void;
  const actions: {
    associate(actionId: string, handler: (event: AddinCommands.Event) => Promise<void>): void;
  };

  namespace AddinCommands {
    interface Event {
      completed(options?: { allowEvent?: boolean }): void;
    }
  }
}