"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Pen, Eraser, RotateCcw, Trash2, Check } from "lucide-react";
import { useCodeForgeStore } from "@/store/useCodeForgeStore";
import { safeGetStorageString, safeSetStorage } from "./useStorage";

interface ScratchpadDrawProps {
  slug: string;
  onStorageError?: (msg: string | null) => void;
}

const COLORS = [
  { id: "cyan", hex: "#00f0ff", label: "Cyan" },
  { id: "green", hex: "#10b981", label: "Green" },
  { id: "amber", hex: "#f59e0b", label: "Amber" },
  { id: "pink", hex: "#ff007a", label: "Pink" },
];

const THICKNESSES = [
  { id: "thin", size: 2, label: "Fine (2px)" },
  { id: "thick", size: 6, label: "Broad (6px)" },
];

export default function ScratchpadDraw({ slug, onStorageError }: ScratchpadDrawProps) {
  const { theme } = useCodeForgeStore();
  const isDark = theme !== "light";
  const storageKey = `codeforge_scratchpad_draw_${slug}`;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const undoStackRef = useRef<ImageData[]>([]);
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const [tool, setTool] = useState<"pen" | "eraser">("pen");
  const [selectedColor, setSelectedColor] = useState(COLORS[0].hex);
  const [selectedThickness, setSelectedThickness] = useState(THICKNESSES[0].size);
  const [canUndo, setCanUndo] = useState(false);
  const [isConfirmingClear, setIsConfirmingClear] = useState(false);

  // Set default pen color adapted to theme
  useEffect(() => {
    setSelectedColor(isDark ? "#00f0ff" : "#0284c7");
  }, [isDark]);

  // Save current canvas state to localStorage
  const saveCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const dataUrl = canvas.toDataURL("image/png");
      if (dataUrl.length > 300000) {
        // Size cap: ~300 KB data URL
        onStorageError?.("Drawing size cap reached. Older strokes preserved.");
        return;
      }
      const res = safeSetStorage(storageKey, dataUrl);
      if (!res.success && res.error) {
        onStorageError?.(res.error);
      } else {
        onStorageError?.(null);
      }
    } catch {
      onStorageError?.("Could not save canvas state to browser storage.");
    }
  }, [storageKey, onStorageError]);

  // Load and setup canvas with High-DPI support
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    let resizeObserver: ResizeObserver | null = null;

    const initCanvas = () => {
      const rect = container.getBoundingClientRect();
      const width = Math.max(200, Math.floor(rect.width));
      const height = Math.max(150, Math.floor(rect.height));

      const dpr = window.devicePixelRatio || 1;

      // Preserve existing content if canvas is resized
      let existingImg: HTMLImageElement | null = null;
      if (canvas.width > 0 && canvas.height > 0) {
        try {
          const prevData = canvas.toDataURL();
          existingImg = new Image();
          existingImg.src = prevData;
        } catch {}
      }

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      ctx.scale(dpr, dpr);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      if (existingImg && existingImg.src) {
        existingImg.onload = () => {
          ctx.drawImage(existingImg!, 0, 0, width, height);
        };
      } else {
        // Load from storage
        const savedDataUrl = safeGetStorageString(storageKey, "");
        if (savedDataUrl && savedDataUrl.startsWith("data:image")) {
          const img = new Image();
          img.src = savedDataUrl;
          img.onload = () => {
            ctx.drawImage(img, 0, 0, width, height);
          };
        }
      }
    };

    initCanvas();

    resizeObserver = new ResizeObserver(() => {
      initCanvas();
    });
    resizeObserver.observe(container);

    return () => {
      if (resizeObserver) resizeObserver.disconnect();
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    };
  }, [storageKey]);

  // Capture canvas state for undo
  const pushUndoState = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    try {
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      undoStackRef.current.push(imageData);
      if (undoStackRef.current.length > 20) {
        undoStackRef.current.shift();
      }
      setCanUndo(true);
    } catch {}
  };

  const handleUndo = () => {
    const canvas = canvasRef.current;
    if (!canvas || undoStackRef.current.length === 0) return;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    const previousState = undoStackRef.current.pop();
    if (previousState) {
      ctx.putImageData(previousState, 0, 0);
      setCanUndo(undoStackRef.current.length > 0);
      saveCanvas();
    }
  };

  const handleClear = () => {
    if (!isConfirmingClear) {
      setIsConfirmingClear(true);
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    pushUndoState();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setIsConfirmingClear(false);
    safeSetStorage(storageKey, "");
    onStorageError?.(null);
  };

  const getCanvasCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {}

    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    pushUndoState();
    isDrawingRef.current = true;
    const coords = getCanvasCoords(e);
    lastPointRef.current = coords;

    ctx.beginPath();
    ctx.moveTo(coords.x, coords.y);

    if (tool === "eraser") {
      ctx.globalCompositeOperation = "destination-out";
      ctx.lineWidth = selectedThickness * 2.5;
    } else {
      ctx.globalCompositeOperation = "source-over";
      ctx.strokeStyle = selectedColor;
      ctx.lineWidth = selectedThickness;
    }

    // Draw single point if clicked without moving
    ctx.lineTo(coords.x + 0.1, coords.y + 0.1);
    ctx.stroke();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    const coords = getCanvasCoords(e);
    ctx.lineTo(coords.x, coords.y);
    ctx.stroke();
    lastPointRef.current = coords;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      canvas.releasePointerCapture(e.pointerId);
    } catch {}

    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (ctx) {
      ctx.closePath();
    }

    // Debounced autosave
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(() => {
      saveCanvas();
    }, 500);
  };

  return (
    <div className="flex flex-col h-full w-full bg-surface/50 text-slate-800 dark:text-gray-200">
      {/* Drawing Toolbar */}
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-surface-border bg-surface/90 text-xs font-mono select-none flex-wrap gap-2">
        <div className="flex items-center gap-2">
          {/* Tool switch: Pen vs Eraser */}
          <div className="inline-flex rounded-lg border border-surface-border bg-surface-secondary/60 p-0.5">
            <button
              type="button"
              onClick={() => setTool("pen")}
              className={`px-2 py-1 rounded-md text-[11px] font-mono flex items-center gap-1 transition-colors min-h-[30px] ${
                tool === "pen"
                  ? "bg-forge-cyan text-white dark:text-background font-bold shadow-sm"
                  : "text-slate-600 dark:text-gray-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <Pen className="w-3 h-3" />
              <span>Pen</span>
            </button>
            <button
              type="button"
              onClick={() => setTool("eraser")}
              className={`px-2 py-1 rounded-md text-[11px] font-mono flex items-center gap-1 transition-colors min-h-[30px] ${
                tool === "eraser"
                  ? "bg-forge-cyan text-white dark:text-background font-bold shadow-sm"
                  : "text-slate-600 dark:text-gray-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <Eraser className="w-3 h-3" />
              <span>Eraser</span>
            </button>
          </div>

          {/* Color Palettes (Pen only) */}
          {tool === "pen" && (
            <div className="flex items-center gap-1.5 pl-1">
              {COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedColor(c.hex)}
                  aria-label={c.label}
                  className={`w-5 h-5 rounded-full transition-transform border border-black/20 ${
                    selectedColor === c.hex ? "scale-125 ring-2 ring-forge-cyan" : "hover:scale-110"
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          )}

          {/* Thickness options */}
          <div className="flex items-center gap-1 pl-1">
            {THICKNESSES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedThickness(t.size)}
                className={`px-2 py-0.5 rounded text-[10px] font-mono border transition-colors ${
                  selectedThickness === t.size
                    ? "border-forge-cyan bg-forge-cyan/15 text-forge-cyan font-bold"
                    : "border-surface-border text-slate-500 hover:text-slate-800 dark:hover:text-gray-200"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Undo */}
          <button
            type="button"
            onClick={handleUndo}
            disabled={!canUndo}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-mono text-slate-600 dark:text-gray-300 hover:text-slate-950 dark:hover:text-white hover:bg-surface-secondary transition-colors disabled:opacity-40 min-h-[30px]"
            title="Undo last stroke"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Undo</span>
          </button>

          {/* Clear */}
          {isConfirmingClear ? (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleClear}
                className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/30 text-[11px] font-bold hover:bg-rose-500/30 transition-colors"
              >
                Clear Canvas?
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
              onClick={handleClear}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-mono text-slate-600 dark:text-gray-300 hover:text-rose-500 hover:bg-rose-500/10 transition-colors min-h-[30px]"
              title="Clear entire canvas"
            >
              <Trash2 className="w-3 h-3" />
              <span>Clear</span>
            </button>
          )}
        </div>
      </div>

      {/* Canvas Board (touch-action: none ONLY on canvas) */}
      <div
        ref={containerRef}
        className="flex-1 min-h-0 relative w-full h-full bg-slate-950/20 dark:bg-black/40 overflow-hidden cursor-crosshair"
      >
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="absolute inset-0 block w-full h-full select-none"
          style={{ touchAction: "none" }}
        />
      </div>
    </div>
  );
}
