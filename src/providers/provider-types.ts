export type ProviderType = "ollama-local" | "ollama-cloud" | "openai-compat";

export interface ProviderConfig {
  id: string;
  name: string;
  type: ProviderType;
  baseUrl: string;
  apiKey?: string;
  defaultModel: string;
  models: string[];
  isDefault: boolean;
  maxTokens: number;
  temperature: number;
}

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface ChatResponse {
  content: string;
  model: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

export interface ModelInfo {
  id: string;
  name: string;
  size?: number;
  family?: string;
}

export const DEFAULT_PROVIDERS: Omit<ProviderConfig, "id">[] = [
  {
    name: "Ollama (Local)",
    type: "ollama-local",
    baseUrl: "http://localhost:11434",
    defaultModel: "llama3.2",
    models: [],
    isDefault: true,
    maxTokens: 4096,
    temperature: 0.7,
  },
];

export const PRECONFIGURED_PROVIDERS: Omit<ProviderConfig, "id">[] = [
  {
    name: "Groq",
    type: "openai-compat",
    baseUrl: "https://api.groq.com/openai/v1",
    defaultModel: "llama-3.3-70b-versatile",
    models: ["llama-3.3-70b-versatile", "llama-3.1-8b-instant", "mixtral-8x7b-32768"],
    isDefault: false,
    maxTokens: 4096,
    temperature: 0.7,
  },
  {
    name: "OpenRouter",
    type: "openai-compat",
    baseUrl: "https://openrouter.ai/api/v1",
    defaultModel: "meta-llama/llama-3.3-70b-instruct",
    models: ["meta-llama/llama-3.3-70b-instruct", "google/gemma-2-27b-it"],
    isDefault: false,
    maxTokens: 4096,
    temperature: 0.7,
  },
  {
    name: "Together AI",
    type: "openai-compat",
    baseUrl: "https://api.together.xyz/v1",
    defaultModel: "meta-llama/Llama-3.3-70B-Instruct-Turbo",
    models: ["meta-llama/Llama-3.3-70B-Instruct-Turbo"],
    isDefault: false,
    maxTokens: 4096,
    temperature: 0.7,
  },
  {
    name: "Ollama (Cloud)",
    type: "ollama-cloud",
    baseUrl: "",
    defaultModel: "",
    models: [],
    isDefault: false,
    maxTokens: 4096,
    temperature: 0.7,
  },
];