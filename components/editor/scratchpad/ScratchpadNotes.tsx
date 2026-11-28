"use client";

import { useState, useEffect, useRef } from "react";
import { Copy, Download, Trash2, Check, FileText } from "lucide-react";
import { MAX_NOTES_CHARS } from "./types";
import { safeGetStorageString, safeSetStorage } from "./useStorage";

interface ScratchpadNotesProps {
  slug: string;
  onStorageError?: (msg: string | null) => void;
}

export function ScratchpadNotes({ slug, onStorageError }: ScratchpadNotesProps) {
  const storageKey = `codeforge_scratchpad_notes_${slug}`;
  const [text, setText] = useState<string>("");
  const [copied, setCopied] = useState(false);
  const [isConfirmingClear, setIsConfirmingClear] = useState(false);
  const [isSaved, setIsSaved] = useState(true);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  // Load saved notes for this problem
  useEffect(() => {
    const saved = safeGetStorageString(storageKey, "");
    setText(saved);
  }, [storageKey]);

  // Debounced autosave
  const handleTextChange = (newVal: string) => {
    if (newVal.length > MAX_NOTES_CHARS) {
      newVal = newVal.slice(0, MAX_NOTES_CHARS);
      onStorageError?.("Notes size limit reached (20 KB). Consider downloading notes.");
    }
    setText(newVal);
    setIsSaved(false);

    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      const res = safeSetStorage(storageKey, newVal);
      if (!res.success && res.error) {
        onStorageError?.(res.error);
      } else {
        onStorageError?.(null);
        setIsSaved(true);
      }
    }, 400);
  };

  const handleCopy = async () => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  const handleDownload = () => {
    if (!text) return;
    try {
      const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${slug}-rough-notes.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {}
  };

  const handleClear = () => {
    if (!isConfirmingClear) {
      setIsConfirmingClear(true);
      return;
    }
    setText("");
    safeSetStorage(storageKey, "");
    setIsConfirmingClear(false);
    setIsSaved(true);
    onStorageError?.(null);
  };

  const charCount = text.length;
  const isNearLimit = charCount > MAX_NOTES_CHARS * 0.85;

  return (
    <div className="flex flex-col h-full w-full bg-surface/50 text-slate-800 dark:text-gray-200">
      {/* Action Toolbar */}
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-surface-border bg-surface/90 text-xs font-mono select-none">
        <div className="flex items-center gap-2 text-slate-500 dark:text-gray-400 text-[11px]">
          <FileText className="w-3.5 h-3.5 text-forge-cyan" />
          <span>Quick Pseudocode &amp; Edge Cases</span>
          <span className="hidden sm:inline text-slate-400 dark:text-gray-600">•</span>
          <span className="hidden sm:inline text-[10px]">
            {isSaved ? "Saved" : "Saving..."}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Char counter */}
          <span
            className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
              isNearLimit
                ? "text-rose-500 bg-rose-500/10 font-bold"
                : "text-slate-500 dark:text-gray-400"
            }`}
            title="Max ~20 KB per problem"
          >
            {charCount.toLocaleString()} / {(MAX_NOTES_CHARS / 1024).toFixed(0)} KB
          </span>

          {/* Copy Button */}
          <button
            type="button"
            onClick={handleCopy}
            disabled={!text}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-mono text-slate-600 dark:text-gray-300 hover:text-slate-950 dark:hover:text-white hover:bg-surface-secondary transition-colors disabled:opacity-40 min-h-[30px]"
            title="Copy notes to clipboard"
          >
            {copied ? (
              <>
                <Check className="w-3 h-3 text-forge-green" />
                <span className="text-forge-green">Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3 h-3" />
                <span>Copy</span>
              </>
            )}
          </button>

          {/* Download Button */}
          <button
            type="button"
            onClick={handleDownload}
            disabled={!text}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-mono text-slate-600 dark:text-gray-300 hover:text-slate-950 dark:hover:text-white hover:bg-surface-secondary transition-colors disabled:opacity-40 min-h-[30px]"
            title="Download notes as .txt"
          >
            <Download className="w-3 h-3" />
            <span className="hidden sm:inline">Export</span>
          </button>

          {/* Clear Button with Confirm */}
          {isConfirmingClear ? (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleClear}
                className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/30 text-[11px] font-bold hover:bg-rose-500/30 transition-colors"
              >
                Clear Now?
              </button>
              <button
                type="button"
                onClick={() => setIsConfirmingClear(false)}
                className="px-1.5 py-0.5 rounded text-slate-500 hover:text-slate-700 dark:text-gray-400 dark:hover:text-gray-200 text-[11px]"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleClear}
              disabled={!text}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-mono text-slate-600 dark:text-gray-300 hover:text-rose-500 hover:bg-rose-500/10 transition-colors disabled:opacity-40 min-h-[30px]"
              title="Clear rough notes"
            >
              <Trash2 className="w-3 h-3" />
              <span>Clear</span>
            </button>
          )}
        </div>
      </div>

      {/* Monospace Textarea */}
      <div className="flex-1 min-h-0 relative">
        <textarea
          value={text}
          onChange={(e) => handleTextChange(e.target.value)}
          placeholder={`// Scratchpad rough notes for ${slug}...\n// Jot down variable values, recursion tree branches, or edge case logic.\n// Changes autosave to your browser.`}
          className="w-full h-full p-3 font-mono text-xs sm:text-[13px] leading-relaxed resize-none bg-transparent text-slate-900 dark:text-gray-100 placeholder:text-slate-400 dark:placeholder:text-gray-600 focus:outline-none focus:ring-1 focus:ring-forge-cyan/40"
          spellCheck={false}
        />
      </div>
    </div>
  );
}
