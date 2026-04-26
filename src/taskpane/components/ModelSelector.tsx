import React from "react";

interface Props {
  models: string[];
  selected: string;
  onSelect: (model: string) => void;
}

export default function ModelSelector({ models, selected, onSelect }: Props) {
  if (models.length === 0) return null;
  return (
    <select value={selected} onChange={(e) => onSelect(e.target.value)} className="model-selector">
      {models.map((m) => (
        <option key={m} value={m}>
          {m}
        </option>
      ))}
    </select>
  );
}