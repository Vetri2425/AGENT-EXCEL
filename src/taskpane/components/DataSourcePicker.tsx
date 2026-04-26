import React, { useCallback, useState } from "react";
import { getExcelBridge } from "../../core/excel-bridge";

interface Props {
  onSelect: (address: string | null) => void;
  selected: string | null;
}

export default function DataSourcePicker({ onSelect, selected }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [customRange, setCustomRange] = useState("");

  const handleSelectCurrent = useCallback(async () => {
    try {
      const range = await getExcelBridge().getSelectedRange();
      onSelect(range.address);
      setIsOpen(false);
    } catch (err: any) {
      alert(`Could not read selection: ${err.message}`);
    }
  }, [onSelect]);

  const handleCustomRange = useCallback(() => {
    if (customRange.trim()) {
      onSelect(customRange.trim());
      setIsOpen(false);
      setCustomRange("");
    }
  }, [customRange, onSelect]);

  const handleUseSheet = useCallback(async () => {
    try {
      const range = await getExcelBridge().getUsedRange();
      onSelect(range.address);
      setIsOpen(false);
    } catch (err: any) {
      alert(`Could not read sheet data: ${err.message}`);
    }
  }, [onSelect]);

  return (
    <div className="data-source-picker">
      <button className="btn-data" onClick={() => setIsOpen(!isOpen)}>
        {selected ? `Data: ${selected}` : "Attach Data"}
      </button>
      {isOpen && (
        <div className="data-menu">
          <button onClick={handleSelectCurrent}>Use Selected Range</button>
          <button onClick={handleUseSheet}>Use Entire Sheet</button>
          <div className="custom-range">
            <input
              type="text"
              placeholder="e.g. A1:D100"
              value={customRange}
              onChange={(e) => setCustomRange(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleCustomRange()}
            />
            <button onClick={handleCustomRange}>Go</button>
          </div>
        </div>
      )}
    </div>
  );
}