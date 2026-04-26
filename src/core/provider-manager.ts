import {
  ProviderConfig,
  ProviderType,
  DEFAULT_PROVIDERS,
  PRECONFIGURED_PROVIDERS,
} from "../providers/provider-types";
import { storeApiKey, getApiKey, removeApiKey } from "./key-vault";

const PROVIDERS_KEY = "agent25_providers";
const ACTIVE_PROVIDER_KEY = "agent25_active_provider";

function generateId(): string {
  return `prov_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export class ProviderManager {
  private providers: Map<string, ProviderConfig> = new Map();
  private activeId: string | null = null;
  private listeners: Set<() => void> = new Set();

  constructor() {
    this.load();
  }

  onChange(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private notify(): void {
    this.listeners.forEach((fn) => fn());
  }

  private load(): void {
    try {
      const raw = localStorage.getItem(PROVIDERS_KEY);
      if (raw) {
        const arr: ProviderConfig[] = JSON.parse(raw);
        arr.forEach((p) => this.providers.set(p.id, p));
      }
      this.activeId = localStorage.getItem(ACTIVE_PROVIDER_KEY);
    } catch {
      // first run or corrupted data
    }

    if (this.providers.size === 0) {
      this.initDefaults();
    }
  }

  private save(): void {
    const arr = Array.from(this.providers.values());
    localStorage.setItem(PROVIDERS_KEY, JSON.stringify(arr));
    if (this.activeId) {
      localStorage.setItem(ACTIVE_PROVIDER_KEY, this.activeId);
    }
  }

  private initDefaults(): void {
    DEFAULT_PROVIDERS.forEach((d) => {
      const id = generateId();
      const config: ProviderConfig = { ...d, id };
      this.providers.set(id, config);
      if (d.isDefault) this.activeId = id;
    });
    this.save();
  }

  getAll(): ProviderConfig[] {
    return Array.from(this.providers.values());
  }

  get(id: string): ProviderConfig | undefined {
    return this.providers.get(id);
  }

  getActive(): ProviderConfig | undefined {
    if (this.activeId) return this.providers.get(this.activeId);
    return this.providers.values().next().value;
  }

  setActive(id: string): void {
    if (this.providers.has(id)) {
      this.activeId = id;
      this.save();
      this.notify();
    }
  }

  async add(config: Omit<ProviderConfig, "id">): Promise<string> {
    const id = generateId();
    const full: ProviderConfig = { ...config, id };
    this.providers.set(id, full);
    if (config.apiKey) {
      await storeApiKey(id, config.apiKey);
      full.apiKey = undefined;
    }
    if (!this.activeId) this.activeId = id;
    this.save();
    this.notify();
    return id;
  }

  async update(id: string, updates: Partial<ProviderConfig>): Promise<void> {
    const existing = this.providers.get(id);
    if (!existing) return;
    if (updates.apiKey) {
      await storeApiKey(id, updates.apiKey);
      updates.apiKey = undefined;
    }
    Object.assign(existing, updates);
    this.save();
    this.notify();
  }

  async remove(id: string): Promise<void> {
    this.providers.delete(id);
    await removeApiKey(id);
    if (this.activeId === id) {
      this.activeId = this.providers.keys().next().value ?? null;
    }
    this.save();
    this.notify();
  }

  async getDecryptedApiKey(id: string): Promise<string> {
    return getApiKey(id);
  }

  getPreconfigured(): Omit<ProviderConfig, "id">[] {
    return PRECONFIGURED_PROVIDERS;
  }

  async testConnection(config: Omit<ProviderConfig, "id">): Promise<{ ok: boolean; error?: string; models?: string[] }> {
    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (config.apiKey) {
        headers["Authorization"] = `Bearer ${config.apiKey}`;
      }

      // Try OpenAI-compatible /v1/models first
      let url: string;
      if (config.type === "ollama-local" || config.type === "ollama-cloud") {
        url = `${config.baseUrl}/api/tags`;
      } else {
        url = `${config.baseUrl}/models`;
      }

      const response = await fetch(url, { method: "GET", headers, signal: AbortSignal.timeout(10000) });

      if (!response.ok) {
        return { ok: false, error: `HTTP ${response.status}: ${response.statusText}` };
      }

      const data = await response.json();
      let models: string[] = [];

      if (config.type === "ollama-local" || config.type === "ollama-cloud") {
        models = (data.models ?? []).map((m: { name: string }) => m.name);
      } else {
        models = (data.data ?? []).map((m: { id: string }) => m.id);
      }

      return { ok: true, models };
    } catch (err: any) {
      return { ok: false, error: err.message || "Connection failed" };
    }
  }

  async autoDetectOllama(): Promise<ProviderConfig | null> {
    try {
      const result = await this.testConnection({
        name: "Ollama (Auto-detected)",
        type: "ollama-local",
        baseUrl: "http://localhost:11434",
        defaultModel: "",
        models: [],
        isDefault: false,
        maxTokens: 4096,
        temperature: 0.7,
      });

      if (result.ok && result.models && result.models.length > 0) {
        return {
          id: generateId(),
          name: "Ollama (Local)",
          type: "ollama-local",
          baseUrl: "http://localhost:11434",
          defaultModel: result.models[0],
          models: result.models,
          isDefault: false,
          maxTokens: 4096,
          temperature: 0.7,
        };
      }
    } catch {
      // not running
    }
    return null;
  }
}

// Singleton shared across task pane, custom functions, and commands
let instance: ProviderManager | null = null;

export function getProviderManager(): ProviderManager {
  if (!instance) {
    instance = new ProviderManager();
  }
  return instance;
}