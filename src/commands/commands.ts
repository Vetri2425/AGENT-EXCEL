import { getExcelBridge } from "../core/excel-bridge";
import { getProviderManager } from "../core/provider-manager";
import { getLLMClient } from "../core/llm-client";
import { buildMessages, buildCustomFunctionPrompt } from "../core/prompt-builder";
import { logger } from "../utils/logger";

Office.onReady(() => {
  Office.actions.associate("analyzeSelection", analyzeSelection);
  Office.actions.associate("explainFormula", explainFormula);
});

async function analyzeSelection(event: Office.AddinCommands.Event): Promise<void> {
  try {
    const bridge = getExcelBridge();
    const rangeData = await bridge.getSelectedRange();
    const provider = getProviderManager().getActive();

    if (!provider) {
      event.completed({ allowEvent: false });
      return;
    }

    const dataStr = rangeData.values
      .slice(0, 20)
      .map((row) => row.join(", "))
      .join("\n");

    const messages = buildCustomFunctionPrompt(
      "Analyze this spreadsheet data and provide key insights, patterns, and anomalies. Be concise.",
      `Range: ${rangeData.address}\n${dataStr}`
    );

    const client = getLLMClient();
    const result = await client.chat(provider, messages);

    // Write a comment on the selected range with the analysis
    const context = bridge["_runSafe"];
    if (context) {
      await Excel.run(async (ctx) => {
        const range = ctx.workbook.getSelectedRange();
        const comment = range.comments.add(result.slice(0, 500));
        await ctx.sync();
      });
    }

    event.completed();
  } catch (error: any) {
    logger.error("analyzeSelection failed", error);
    event.completed();
  }
}

async function explainFormula(event: Office.AddinCommands.Event): Promise<void> {
  try {
    const bridge = getExcelBridge();
    const formula = await bridge.getActiveCellFormula();
    const provider = getProviderManager().getActive();

    if (!formula || !provider) {
      event.completed({ allowEvent: false });
      return;
    }

    const messages = buildCustomFunctionPrompt(
      "Explain this Excel formula step by step in plain English",
      formula
    );

    const client = getLLMClient();
    const result = await client.chat(provider, messages);

    // Add a comment with the explanation
    await Excel.run(async (ctx) => {
      const range = ctx.workbook.getSelectedRange();
      range.comments.add(`Agent_25: ${result.slice(0, 500)}`);
      await ctx.sync();
    });

    event.completed();
  } catch (error: any) {
    logger.error("explainFormula failed", error);
    event.completed();
  }
}

// Export for webpack entry point
export { analyzeSelection, explainFormula };