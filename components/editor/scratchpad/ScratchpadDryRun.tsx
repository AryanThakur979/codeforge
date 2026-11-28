"use client";

import { useState, useEffect, useRef } from "react";
import { Plus, Trash2, RotateCcw, Table, LayoutTemplate, X } from "lucide-react";
import { DryRunData, DRY_RUN_TEMPLATES } from "./types";
import { safeGetStorage, safeSetStorage } from "./useStorage";

interface ScratchpadDryRunProps {
  slug: string;
  problemTags?: string[];
  onStorageError?: (msg: string | null) => void;
}

const DEFAULT_DATA: DryRunData = {
  columns: ["i", "nums[i]", "diff", "map"],
  rows: [
    ["0", "", "", "{}"],
    ["1", "", "", ""],
    ["2", "", "", ""],
  ],
};

export function ScratchpadDryRun({ slug, onStorageError }: ScratchpadDryRunProps) {
  const storageKey = `codeforge_scratchpad_dryrun_${slug}`;
  const [data, setData] = useState<DryRunData>(DEFAULT_DATA);
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [isConfirmingClear, setIsConfirmingClear] = useState(false);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  // Load saved table data
  useEffect(() => {
    const saved = safeGetStorage<DryRunData>(storageKey, DEFAULT_DATA);
    if (saved && Array.isArray(saved.columns) && Array.isArray(saved.rows)) {
      setData(saved);
    }
  }, [storageKey]);

  // Debounced autosave
  const persist = (newData: DryRunData) => {
    setData(newData);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      const res = safeSetStorage(storageKey, newData);
      if (!res.success && res.error) {
        onStorageError?.(res.error);
      } else {
        onStorageError?.(null);
      }
    }, 400);
  };

  const handleCellChange = (rIndex: number, cIndex: number, val: string) => {
    const newRows = data.rows.map((row, r) =>
      r === rIndex ? row.map((cell, c) => (c === cIndex ? val : cell)) : row
    );
    persist({ ...data, rows: newRows });
  };

  const handleColumnHeaderChange = (cIndex: number, val: string) => {
    const newCols = data.columns.map((c, idx) => (idx === cIndex ? val : c));
    persist({ ...data, columns: newCols });
  };

  const handleAddColumn = () => {
    if (data.columns.length >= 10) return;
    const newName = `col_${data.columns.length + 1}`;
    const newCols = [...data.columns, newName];
    const newRows = data.rows.map((row) => [...row, ""]);
    persist({ columns: newCols, rows: newRows });
  };

  const handleDeleteColumn = (cIndex: number) => {
    if (data.columns.length <= 1) return;
    const newCols = data.columns.filter((_, idx) => idx !== cIndex);
    const newRows = data.rows.map((row) => row.filter((_, idx) => idx !== cIndex));
    persist({ columns: newCols, rows: newRows });
  };

  const handleAddRow = (afterIndex?: number) => {
    if (data.rows.length >= 50) return;
    const emptyRow = new Array(data.columns.length).fill("");
    let newRows: string[][];
    if (typeof afterIndex === "number" && afterIndex >= 0) {
      newRows = [
        ...data.rows.slice(0, afterIndex + 1),
        emptyRow,
        ...data.rows.slice(afterIndex + 1),
      ];
    } else {
      newRows = [...data.rows, emptyRow];
    }
    persist({ ...data, rows: newRows });

    // Focus cell in new row
    setTimeout(() => {
      const targetRow = typeof afterIndex === "number" ? afterIndex + 1 : data.rows.length;
      const el = document.getElementById(`dryrun-cell-${targetRow}-0`);
      el?.focus();
    }, 50);
  };

  const handleDeleteRow = (rIndex: number) => {
    if (data.rows.length <= 1) return;
    const newRows = data.rows.filter((_, idx) => idx !== rIndex);
    persist({ ...data, rows: newRows });
  };

  const handleApplyTemplate = (key: string) => {
    const template = DRY_RUN_TEMPLATES[key];
    if (!template) return;
    persist({
      columns: [...template.columns],
      rows: template.rows.map((r) => [...r]),
    });
    setShowTemplateModal(false);
  };

  const handleClearTable = () => {
    if (!isConfirmingClear) {
      setIsConfirmingClear(true);
      return;
    }
    const clearedRows = data.rows.map((row) => row.map(() => ""));
    persist({ ...data, rows: clearedRows });
    setIsConfirmingClear(false);
  };

  return (
    <div className="flex flex-col h-full w-full bg-surface/50 text-slate-800 dark:text-gray-200">
      {/* Table Toolbar */}
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-surface-border bg-surface/90 text-xs font-mono select-none flex-wrap gap-2">
        <div className="flex items-center gap-2 text-slate-500 dark:text-gray-400 text-[11px]">
          <Table className="w-3.5 h-3.5 text-forge-cyan" />
          <span>Step-by-Step State Matrix</span>
          <span className="hidden sm:inline text-slate-400 dark:text-gray-600">•</span>
          <span className="text-[10px] hidden sm:inline">
            Press <kbd className="px-1 py-0.5 rounded bg-surface-secondary border border-surface-border">Enter</kbd> to add row
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Templates Button */}
          <button
            type="button"
            onClick={() => setShowTemplateModal(true)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-mono text-forge-cyan bg-forge-cyan/10 border border-forge-cyan/20 hover:bg-forge-cyan/20 transition-colors min-h-[30px]"
          >
            <LayoutTemplate className="w-3 h-3" />
            <span>Templates</span>
          </button>

          {/* Add Col */}
          <button
            type="button"
            onClick={handleAddColumn}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-mono text-slate-600 dark:text-gray-300 hover:text-slate-950 dark:hover:text-white hover:bg-surface-secondary transition-colors min-h-[30px]"
            title="Add new column"
          >
            <Plus className="w-3 h-3" />
            <span>Col</span>
          </button>

          {/* Add Row */}
          <button
            type="button"
            onClick={() => handleAddRow()}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-mono text-slate-600 dark:text-gray-300 hover:text-slate-950 dark:hover:text-white hover:bg-surface-secondary transition-colors min-h-[30px]"
            title="Add row"
          >
            <Plus className="w-3 h-3" />
            <span>Row</span>
          </button>

          {/* Clear */}
          {isConfirmingClear ? (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleClearTable}
                className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/30 text-[11px] font-bold hover:bg-rose-500/30 transition-colors"
              >
                Clear?
              </button>
              <button
                type="button"
                onClick={() => setIsConfirmingClear(false)}
                className="px-1.5 py-0.5 rounded text-slate-500 hover:text-slate-700 dark:text-gray-400 text-[11px]"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleClearTable}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-mono text-slate-600 dark:text-gray-300 hover:text-rose-500 hover:bg-rose-500/10 transition-colors min-h-[30px]"
              title="Clear table cells"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Editable Matrix Table */}
      <div className="flex-1 min-h-0 overflow-auto p-2">
        <table className="w-full border-collapse font-mono text-xs">
          <thead>
            <tr>
              <th className="w-8 p-1 text-center text-[10px] text-slate-400 dark:text-gray-600 border border-surface-border bg-surface-secondary/40 font-normal">
                #
              </th>
              {data.columns.map((col, cIndex) => (
                <th
                  key={`col-header-${cIndex}`}
                  className="p-1 border border-surface-border bg-surface-secondary/60 text-left min-w-[90px]"
                >
                  <div className="flex items-center justify-between gap-1">
                    <input
                      type="text"
                      value={col}
                      onChange={(e) => handleColumnHeaderChange(cIndex, e.target.value)}
                      className="w-full bg-transparent font-bold text-forge-cyan text-xs focus:outline-none focus:border-b focus:border-forge-cyan px-1 py-0.5"
                    />
                    {data.columns.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteColumn(cIndex)}
                        title="Delete column"
                        className="text-slate-400 hover:text-rose-500 p-0.5 opacity-60 hover:opacity-100 transition-opacity"
                      >
                        <X className="w-2.5 h-2.5" />
                      </button>
                    )}
                  </div>
                </th>
              ))}
              <th className="w-8 p-1 border border-surface-border bg-surface-secondary/40" />
            </tr>
          </thead>
          <tbody>
            {data.rows.map((row, rIndex) => (
              <tr key={`dryrun-row-${rIndex}`} className="hover:bg-surface-secondary/20">
                <td className="p-1 text-center text-[10px] text-slate-400 dark:text-gray-600 border border-surface-border font-mono select-none">
                  {rIndex}
                </td>
                {row.map((cell, cIndex) => (
                  <td key={`dryrun-cell-${rIndex}-${cIndex}`} className="p-0 border border-surface-border">
                    <input
                      id={`dryrun-cell-${rIndex}-${cIndex}`}
                      type="text"
                      value={cell}
                      onChange={(e) => handleCellChange(rIndex, cIndex, e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddRow(rIndex);
                        }
                      }}
                      className="w-full h-8 px-2 bg-transparent text-slate-900 dark:text-gray-100 text-xs focus:outline-none focus:bg-forge-cyan/10 focus:ring-1 focus:ring-forge-cyan/50 font-mono"
                      placeholder="—"
                    />
                  </td>
                ))}
                <td className="p-1 text-center border border-surface-border">
                  {data.rows.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleDeleteRow(rIndex)}
                      title="Delete row"
                      className="text-slate-400 hover:text-rose-500 p-1 opacity-40 hover:opacity-100 transition-opacity"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Template Modal / Popover */}
      {showTemplateModal && (
        <div className="absolute inset-0 bg-background/80 backdrop-blur-sm z-30 flex items-center justify-center p-4">
          <div className="bg-surface border border-surface-border rounded-2xl p-5 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-surface-border pb-3">
              <div className="flex items-center gap-2">
                <LayoutTemplate className="w-4 h-4 text-forge-cyan" />
                <h4 className="font-bold text-sm text-slate-900 dark:text-white font-mono">
                  Dry Run Templates
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setShowTemplateModal(false)}
                className="text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 dark:text-gray-400">
              Select a specialized algorithmic trace matrix for this problem:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto">
              {Object.entries(DRY_RUN_TEMPLATES).map(([key, t]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleApplyTemplate(key)}
                  className="p-3 text-left rounded-xl border border-surface-border bg-surface-secondary/40 hover:border-forge-cyan/50 hover:bg-forge-cyan/5 transition-all text-xs space-y-1"
                >
                  <div className="font-bold text-slate-900 dark:text-white font-mono">
                    {t.label}
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-gray-400 leading-tight">
                    {t.description}
                  </div>
                </button>
              ))}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setShowTemplateModal(false)}
                className="px-4 py-1.5 rounded-lg text-xs font-mono border border-surface-border text-slate-600 dark:text-gray-400 hover:bg-surface-secondary"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
