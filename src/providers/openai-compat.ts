import { ProviderConfig } from "./provider-types";

export function buildOpenAICompatConfig(
  name: string,
  baseUrl: string,
  apiKey: string,
  defaultModel: string
): Omit<ProviderConfig, "id"> {
  return {
    name,
    type: "openai-compat",
    baseUrl: baseUrl.replace(/\/+$/, ""),
    apiKey,
    defaultModel,
    models: [defaultModel],
    isDefault: false,
    maxTokens: 4096,
    temperature: 0.7,
  };
}

export function validateBaseUrl(url: string): { valid: boolean; error?: string } {
  try {
    const parsed = new URL(url);
    if (!parsed.protocol.startsWith("http")) {
      return { valid: false, error: "URL must use http:// or https://" };
    }
    return { valid: true };
  } catch {
    return { valid: false, error: "Invalid URL format" };
  }
}

export function getProviderDisplayName(config: ProviderConfig): string {
  switch (config.type) {
    case "ollama-local":
      return `${config.name} (Local)`;
    case "ollama-cloud":
      return `${config.name} (Cloud)`;
    case "openai-compat":
      return config.name;
  }
}