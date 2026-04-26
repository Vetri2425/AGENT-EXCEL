import React from "react";
import { ParsedAction, hasFormula, extractFormula } from "../../core/response-parser";

interface Props {
  actions: ParsedAction[];
  onInsertToCell: (text: string) => void;
  onInsertFormula: (formula: string) => void;
}

export default function ResponseActions({ actions, onInsertToCell, onInsertFormula }: Props) {
  const formula = extractFormula(actions);
  const textAction = actions.find((a) => a.type === "text");
  const hasVBA = actions.some((a) => a.type === "vba");
  const hasTable = actions.some((a) => a.type === "table");

  return (
    <div className="response-actions">
      {formula && (
        <button className="action-btn formula" onClick={() => onInsertFormula(formula)}>
          Insert Formula
        </button>
      )}
      {textAction && !formula && (
        <button className="action-btn" onClick={() => onInsertToCell(textAction.content.slice(0, 200))}>
          Insert to Cell
        </button>
      )}
      {hasVBA && (
        <button
          className="action-btn vba"
          onClick={() => {
            const vba = actions.find((a) => a.type === "vba");
            if (vba) navigator.clipboard.writeText(vba.content);
          }}
        >
          Copy VBA
        </button>
      )}
      {hasTable && (
        <button
          className="action-btn"
          onClick={() => {
            const table = actions.find((a) => a.type === "table");
            if (table) onInsertToCell(table.content);
          }}
        >
          Insert Table
        </button>
      )}
      <button
        className="action-btn copy"
        onClick={() => {
          const text = actions.find((a) => a.type === "text");
          if (text) navigator.clipboard.writeText(text.content);
        }}
      >
        Copy
      </button>
    </div>
  );
}