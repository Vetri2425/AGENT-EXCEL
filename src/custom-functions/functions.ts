/* eslint-disable @typescript-eslint/no-unused-vars */
import { getProviderManager } from "../core/provider-manager";
import { getLLMClient } from "../core/llm-client";
import { buildCustomFunctionPrompt } from "../core/prompt-builder";

/**
 * Ask the AI a question and return the answer as text
 * @customfunction AGENT25.ASK
 * @param prompt The question or instruction for the AI
 * @returns The AI's response
 */
async function ASK(prompt: string): Promise<string> {
  return executePrompt("Answer the following", prompt);
}

/**
 * Ask the AI about specific data from a range
 * @customfunction AGENT25.ASK_WITH_DATA
 * @param prompt The question about the data
 * @param dataRange The cell range containing the data
 * @returns The AI's analysis
 */
async function ASK_WITH_DATA(prompt: string, dataRange: string[][]): Promise<string> {
  const dataStr = dataRange.map((row) => row.join(", ")).join("\n");
  return executePrompt("Answer based on this data", prompt, `Data:\n${dataStr}`);
}

/**
 * Extract specific information from text (emails, phones, names, dates, etc.)
 * @customfunction AGENT25.EXTRACT
 * @param text The text to extract from
 * @param what What to extract (e.g., "email addresses", "phone numbers", "names")
 * @returns Extracted information as text
 */
async function EXTRACT(text: string, what: string): Promise<string> {
  return executePrompt(`Extract ${what} from the following text`, text);
}

/**
 * Classify text into categories
 * @customfunction AGENT25.CLASSIFY
 * @param text The text to classify
 * @param categories Comma-separated list of categories
 * @returns The best matching category
 */
async function CLASSIFY(text: string, categories: string): Promise<string> {
  return executePrompt(
    `Classify the following text into one of these categories: ${categories}. Return ONLY the category name.`,
    text
  );
}

/**
 * Summarize a range of text values
 * @customfunction AGENT25.SUMMARIZE
 * @param dataRange The cell range containing text to summarize
 * @returns A summary of the content
 */
async function SUMMARIZE(dataRange: string[][]): Promise<string> {
  const dataStr = dataRange.map((row) => row.join(" ")).join("\n");
  return executePrompt("Provide a concise summary of the following", dataStr);
}

/**
 * Translate text to another language
 * @customfunction AGENT25.TRANSLATE
 * @param text The text to translate
 * @param language The target language (e.g., "Spanish", "French", "Japanese")
 * @returns The translated text
 */
async function TRANSLATE(text: string, language: string): Promise<string> {
  return executePrompt(`Translate the following to ${language}. Return ONLY the translation.`, text);
}

/**
 * Generate an Excel formula from a natural language description
 * @customfunction AGENT25.FORMULA
 * @param description Describe what the formula should do
 * @returns An Excel formula (starting with =)
 */
async function FORMULA(description: string): Promise<string> {
  return executePrompt(
    "Generate an Excel formula for the following description. Return ONLY the formula starting with =, nothing else.",
    description
  );
}

/**
 * Debug and fix a broken Excel formula
 * @customfunction AGENT25.FIX_FORMULA
 * @param formula The broken formula to fix
 * @returns The corrected formula
 */
async function FIX_FORMULA(formula: string): Promise<string> {
  return executePrompt(
    "Fix the following broken Excel formula. Return ONLY the corrected formula starting with =, nothing else.",
    formula
  );
}

/**
 * Convert text to a specific format
 * @customfunction AGENT25.FORMAT
 * @param text The text to format
 * @param format The target format (e.g., "uppercase", "title case", "camelCase", "snake_case")
 * @returns The formatted text
 */
async function FORMAT(text: string, format: string): Promise<string> {
  return executePrompt(`Convert the following text to ${format}. Return ONLY the converted text.`, text);
}

/**
 * Sentiment analysis of text
 * @customfunction AGENT25.SENTIMENT
 * @param text The text to analyze
 * @returns Sentiment: Positive, Negative, or Neutral
 */
async function SENTIMENT(text: string): Promise<string> {
  return executePrompt(
    "Analyze the sentiment of the following text. Return ONLY one word: Positive, Negative, or Neutral.",
    text
  );
}

async function executePrompt(task: string, input: string, extraContext?: string): Promise<string> {
  try {
    const provider = getProviderManager().getActive();
    if (!provider) {
      return "[Error: No AI provider configured. Open Agent_25 Settings to add one.]";
    }

    const messages = buildCustomFunctionPrompt(task, input, extraContext);
    const client = getLLMClient();
    const response = await client.chat(provider, messages);
    return response.trim();
  } catch (error: any) {
    return `[Error: ${error.message}]`;
  }
}