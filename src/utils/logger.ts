export type LogLevel = "debug" | "info" | "warn" | "error";

class Logger {
  private level: LogLevel = "info";
  private readonly levels: Record<LogLevel, number> = {
    debug: 0,
    info: 1,
    warn: 2,
    error: 3,
  };

  setLevel(level: LogLevel): void {
    this.level = level;
  }

  debug(message: string, ...args: any[]): void {
    this.log("debug", message, args);
  }

  info(message: string, ...args: any[]): void {
    this.log("info", message, args);
  }

  warn(message: string, ...args: any[]): void {
    this.log("warn", message, args);
  }

  error(message: string, ...args: any[]): void {
    this.log("error", message, args);
  }

  private log(level: LogLevel, message: string, args: any[]): void {
    if (this.levels[level] < this.levels[this.level]) return;
    const prefix = `[Agent_25][${level.toUpperCase()}]`;
    if (args.length > 0) {
      console[level === "error" ? "error" : level === "warn" ? "warn" : "log"](prefix, message, ...args);
    } else {
      console[level === "error" ? "error" : level === "warn" ? "warn" : "log"](prefix, message);
    }
  }
}

export const logger = new Logger();