import { ChatMessage } from "../providers/provider-types";

const STORAGE_KEY_PREFIX = "agent25_conv_";
const MAX_MESSAGES = 50;
const MAX_CHARS = 80000;

export class ConversationManager {
  private messages: ChatMessage[] = [];
  private workbookId: string = "default";

  init(workbookId: string): void {
    this.workbookId = workbookId;
    this.messages = this.load();
  }

  getMessages(): ChatMessage[] {
    return [...this.messages];
  }

  addUserMessage(content: string): void {
    this.messages.push({ role: "user", content });
    this.trimIfNeeded();
    this.save();
  }

  addAssistantMessage(content: string): void {
    this.messages.push({ role: "assistant", content });
    this.trimIfNeeded();
    this.save();
  }

  getRecentMessages(maxCount: number = 20): ChatMessage[] {
    return this.messages.slice(-maxCount);
  }

  clear(): void {
    this.messages = [];
    localStorage.removeItem(`${STORAGE_KEY_PREFIX}${this.workbookId}`);
  }

  getTotalChars(): number {
    return this.messages.reduce((sum, m) => sum + m.content.length, 0);
  }

  private trimIfNeeded(): void {
    while (this.messages.length > MAX_MESSAGES || this.getTotalChars() > MAX_CHARS) {
      // Keep system messages, remove oldest user/assistant pair
      const firstNonSystem = this.messages.findIndex((m) => m.role !== "system");
      if (firstNonSystem === -1) break;
      this.messages.splice(firstNonSystem, 1);
    }
  }

  private save(): void {
    try {
      localStorage.setItem(
        `${STORAGE_KEY_PREFIX}${this.workbookId}`,
        JSON.stringify(this.messages)
      );
    } catch {
      // storage full
    }
  }

  private load(): ChatMessage[] {
    try {
      const raw = localStorage.getItem(`${STORAGE_KEY_PREFIX}${this.workbookId}`);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }
}

let instance: ConversationManager | null = null;

export function getConversationManager(): ConversationManager {
  if (!instance) instance = new ConversationManager();
  return instance;
}