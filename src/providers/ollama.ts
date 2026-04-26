import { ProviderConfig, PRECONFIGURED_PROVIDERS } from "./provider-types";

export const OLLAMA_LOCAL_DEFAULTS: Omit<ProviderConfig, "id"> = {
  name: "Ollama (Local)",
  type: "ollama-local",
  baseUrl: "http://localhost:11434",
  defaultModel: "llama3.2",
  models: ["llama3.2", "llama3.3", "mistral", "phi4", "qwen2.5", "deepseek-r1", "gemma3"],
  isDefault: true,
  maxTokens: 4096,
  temperature: 0.7,
};

export function getOllamaModelsUrl(baseUrl: string): string {
  return `${baseUrl}/api/tags`;
}

export function getOllamaChatUrl(baseUrl: string): string {
  return `${baseUrl}/v1/chat/completions`;
}

export function needsCorsProxy(type: ProviderConfig["type"]): boolean {
  return type === "ollama-local";
}

export const CORS_SETUP_INSTRUCTIONS = `
To use Agent_25 with local Ollama, set the CORS environment variable:

  OLLAMA_ORIGINS="https://localhost:3000" ollama serve

Or for all origins (development only):

  OLLAMA_ORIGINS="*" ollama serve

On Windows, set the system environment variable OLLAMA_ORIGINS before starting Ollama.
`;