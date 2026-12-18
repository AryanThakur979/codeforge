"use client";

import {
  useState,
  useEffect,
  useRef,
  useMemo,
  useCallback,
  forwardRef,
  useImperativeHandle,
} from "react";
import CodeMirror, {
  ReactCodeMirrorRef,
  ExternalChange,
} from "@uiw/react-codemirror";
import {
  EditorView,
  Decoration,
  DecorationSet,
  WidgetType,
} from "@codemirror/view";
import {
  EditorState,
  RangeSetBuilder,
  StateEffect,
  StateField,
  Text,
  Transaction,
} from "@codemirror/state";
import { oneDark } from "@codemirror/theme-one-dark";
import { useCodeForgeStore } from "@/store/useCodeForgeStore";
import { SupportedLanguage } from "@/types/problem";

export interface CodeEditorHandle {
  insertText: (text: string) => void;
  goToLine: (line: number, column?: number) => void;
  focusSlot: (offsetInSlot?: number) => void;
}

interface LockedConfig {
  headLen: number;
  tailLen: number;
  isLocked: boolean;
  foldLocked: boolean;
}

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  language: SupportedLanguage;
  height?: string;
  className?: string;
  lockedHeadLen?: number;
  lockedTailLen?: number;
  isLocked?: boolean;
  foldLocked?: boolean;
  cursorOffsetInSlot?: number;
  onRequestUnfoldIo?: () => void;
  onLockedEditBlocked?: () => void;
}

const refreshIoLockDecorations = StateEffect.define<void>();

class FoldedIoWidget extends WidgetType {
  constructor(
    readonly label: string,
    readonly lineCount: number,
    readonly onUnfold: () => void
  ) {
    super();
  }

  eq(other: FoldedIoWidget): boolean {
    return other.label === this.label && other.lineCount === this.lineCount;
  }

  toDOM(): HTMLElement {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cm-io-fold-chip";
    btn.setAttribute("aria-label", `${this.label} (${this.lineCount} lines)`);
    btn.title = `Click to unfold ${this.lineCount} read-only lines`;

    const lockIcon = document.createElement("span");
    lockIcon.textContent = "▸";
    lockIcon.style.fontSize = "10px";

    const textSpan = document.createElement("span");
    textSpan.textContent = `${this.label} (${this.lineCount} lines)`;

    btn.appendChild(lockIcon);
    btn.appendChild(textSpan);

    const trigger = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
      this.onUnfold();
    };
    btn.addEventListener("mousedown", trigger);
    btn.addEventListener("click", trigger);
    return btn;
  }

  ignoreEvent(): boolean {
    return true;
  }
}

function buildIoDecorations(
  doc: Text,
  cfg: LockedConfig,
  onUnfold: () => void
): DecorationSet {
  if (!cfg.isLocked || (cfg.headLen <= 0 && cfg.tailLen <= 0)) {
    return Decoration.none;
  }

  const slotFrom = cfg.headLen;
  const slotTo = doc.length - cfg.tailLen;
  if (slotTo < slotFrom || slotFrom < 0 || slotTo > doc.length) {
    return Decoration.none;
  }

  const builder = new RangeSetBuilder<Decoration>();

  if (cfg.foldLocked) {
    // Fold head up to (slotFrom - 1), leaving the trailing '\n' so slot starts on its real continuous line number
    if (slotFrom >= 2) {
      const headEnd = slotFrom - 1;
      const headLineCount = doc.lineAt(headEnd).number;
      builder.add(
        0,
        headEnd,
        Decoration.replace({
          widget: new FoldedIoWidget(
            "Input/Output code (read-only) - click to show",
            headLineCount,
            onUnfold
          ),
        })
      );
    }

    // Fold tail starting after the leading '\n' right after slotTo
    if (doc.length - slotTo >= 2) {
      const tailStart = slotTo + 1;
      const tailEnd = doc.length;
      if (tailStart <= tailEnd) {
        const tailStartLine = doc.lineAt(tailStart).number;
        const tailLineCount = Math.max(1, doc.lines - tailStartLine + 1);
        builder.add(
          tailStart,
          tailEnd,
          Decoration.replace({
            widget: new FoldedIoWidget(
              "Input/Output code (read-only) - click to show",
              tailLineCount,
              onUnfold
            ),
          })
        );
      }
    }
  } else {
    // Unfolded but read-only: highlight locked head and tail lines subtly
    if (slotFrom >= 2) {
      const headLastLine = doc.lineAt(slotFrom - 1).number;
      for (let ln = 1; ln <= headLastLine; ln++) {
        const lineObj = doc.line(ln);
        builder.add(lineObj.from, lineObj.from, Decoration.line({ class: "cm-locked-io-line" }));
      }
    }
    if (doc.length - slotTo >= 2) {
      const tailStartLine = doc.lineAt(slotTo + 1).number;
      for (let ln = tailStartLine; ln <= doc.lines; ln++) {
        const lineObj = doc.line(ln);
        builder.add(lineObj.from, lineObj.from, Decoration.line({ class: "cm-locked-io-line" }));
      }
    }
  }

  return builder.finish();
}

export const CodeEditor = forwardRef<CodeEditorHandle, CodeEditorProps>(
  (
    {
      value,
      onChange,
      language,
      height = "100%",
      className = "",
      lockedHeadLen = 0,
      lockedTailLen = 0,
      isLocked = false,
      foldLocked = true,
      cursorOffsetInSlot = 0,
      onRequestUnfoldIo,
      onLockedEditBlocked,
    },
    ref
  ) => {
    const { theme } = useCodeForgeStore();
    const cmRef = useRef<ReactCodeMirrorRef>(null);
    const [langExtension, setLangExtension] = useState<any[]>([]);

    const lockedConfigRef = useRef<LockedConfig>({
      headLen: lockedHeadLen,
      tailLen: lockedTailLen,
      isLocked,
      foldLocked,
    });
    lockedConfigRef.current = {
      headLen: lockedHeadLen,
      tailLen: lockedTailLen,
      isLocked,
      foldLocked,
    };

    const unfoldCallbackRef = useRef<(() => void) | undefined>(onRequestUnfoldIo);
    unfoldCallbackRef.current = onRequestUnfoldIo;

    const blockedCallbackRef = useRef<(() => void) | undefined>(onLockedEditBlocked);
    blockedCallbackRef.current = onLockedEditBlocked;

    const placeCursorInSlot = useCallback(
      (view: EditorView, customOffset?: number, shouldFocus: boolean = false) => {
        const cfg = lockedConfigRef.current;
        const docLen = view.state.doc.length;
        const slotFrom = cfg.isLocked ? Math.min(cfg.headLen, docLen) : 0;
        const slotTo = cfg.isLocked ? Math.max(slotFrom, docLen - cfg.tailLen) : docLen;
        const offset = customOffset !== undefined ? customOffset : cursorOffsetInSlot;
        const targetPos = Math.max(slotFrom, Math.min(slotFrom + Math.max(0, offset), slotTo));
        view.dispatch({
          selection: { anchor: targetPos, head: targetPos },
          scrollIntoView: true,
        });
        if (shouldFocus) {
          view.focus();
        }
      },
      [cursorOffsetInSlot]
    );

    useImperativeHandle(ref, () => ({
      insertText: (text: string) => {
        const view = cmRef.current?.view;
        if (!view) return;

        const cfg = lockedConfigRef.current;
        const docLen = view.state.doc.length;
        let { from, to } = view.state.selection.main;

        if (cfg.isLocked && (cfg.headLen > 0 || cfg.tailLen > 0)) {
          const slotFrom = cfg.headLen;
          const slotTo = Math.max(slotFrom, docLen - cfg.tailLen);
          if (from < slotFrom || to > slotTo) {
            from = Math.max(slotFrom, Math.min(from, slotTo));
            to = from;
          }
        }

        view.dispatch({
          changes: { from, to, insert: text },
          selection: { anchor: from + text.length },
          annotations: Transaction.userEvent.of("input"),
        });
        view.focus();
      },
      goToLine: (line: number, column?: number) => {
        const view = cmRef.current?.view;
        if (!view) return;

        const cfg = lockedConfigRef.current;
        const doc = view.state.doc;
        const targetLine = Math.max(1, Math.min(line, doc.lines));

        const moveCursor = () => {
          const curView = cmRef.current?.view;
          if (!curView) return;
          const curDoc = curView.state.doc;
          const ln = Math.max(1, Math.min(targetLine, curDoc.lines));
          const lineObj = curDoc.line(ln);
          const targetPos = Math.min(
            lineObj.from + Math.max(0, (column || 1) - 1),
            lineObj.to
          );
          curView.dispatch({
            selection: { anchor: targetPos, head: targetPos },
            scrollIntoView: true,
          });
          curView.focus();
        };

        // Unfold automatically if user clicks "Go to line" targeting locked head/tail
        if (cfg.isLocked && cfg.foldLocked && (cfg.headLen > 0 || cfg.tailLen > 0)) {
          const slotFrom = cfg.headLen;
          const slotTo = doc.length - cfg.tailLen;
          const headEndLine = slotFrom >= 2 ? doc.lineAt(slotFrom - 1).number : 0;
          const tailStartLine = doc.length - slotTo >= 2 ? doc.lineAt(slotTo + 1).number : doc.lines + 1;
          if (targetLine <= headEndLine || targetLine >= tailStartLine) {
            unfoldCallbackRef.current?.();
            requestAnimationFrame(moveCursor);
            return;
          }
        }

        moveCursor();
      },
      focusSlot: (offsetInSlot?: number) => {
        const view = cmRef.current?.view;
        if (!view) return;
        placeCursorInSlot(view, offsetInSlot, true);
      },
    }));

    // Re-sync fold/lock decorations whenever lock flags or boundary offsets update
    useEffect(() => {
      const view = cmRef.current?.view;
      if (!view) return;
      view.dispatch({ effects: refreshIoLockDecorations.of() });
    }, [isLocked, foldLocked, lockedHeadLen, lockedTailLen, value]);

    // Lazy load language syntax highlighter on demand to avoid bloating initial bundle
    useEffect(() => {
      let isMounted = true;

      async function loadLanguagePack() {
        try {
          const l = language.toLowerCase();
          if (l === "javascript" || l === "js") {
            const { javascript } = await import("@codemirror/lang-javascript");
            if (isMounted) setLangExtension([javascript({ jsx: false, typescript: false })]);
          } else if (l === "typescript" || l === "ts") {
            const { javascript } = await import("@codemirror/lang-javascript");
            if (isMounted) setLangExtension([javascript({ jsx: false, typescript: true })]);
          } else if (l === "python" || l === "python3" || l === "py") {
            const { python } = await import("@codemirror/lang-python");
            if (isMounted) setLangExtension([python()]);
          } else if (l === "cpp" || l === "c") {
            const { cpp } = await import("@codemirror/lang-cpp");
            if (isMounted) setLangExtension([cpp()]);
          } else if (
            l === "java" ||
            l === "csharp" ||
            l === "cs" ||
            l === "kotlin" ||
            l === "scala" ||
            l === "dart" ||
            l === "swift" ||
            l === "d" ||
            l === "objectivec"
          ) {
            const { java } = await import("@codemirror/lang-java");
            if (isMounted) setLangExtension([java()]);
          } else if (l === "go") {
            const { go } = await import("@codemirror/lang-go");
            if (isMounted) setLangExtension([go()]);
          } else if (l === "rust" || l === "rs") {
            const { rust } = await import("@codemirror/lang-rust");
            if (isMounted) setLangExtension([rust()]);
          } else if (l === "php") {
            const { php } = await import("@codemirror/lang-php");
            if (isMounted) setLangExtension([php()]);
          } else {
            if (isMounted) setLangExtension([]);
          }
        } catch {
          if (isMounted) setLangExtension([]);
        }
      }

      loadLanguagePack();
      return () => {
        isMounted = false;
      };
    }, [language]);

    // Set contentAttributes to disable autocorrect/capitalization/spellcheck/suggestions that break Backspace/Delete/Cut
    const contentAttributesExtension = useMemo(
      () =>
        EditorView.contentAttributes.of({
          autocorrect: "off",
          autocapitalize: "off",
          spellcheck: "false",
          autocomplete: "off",
          autocorrectionType: "none",
        }),
      []
    );

    // StateField managing folded I/O widgets (folded by default) & subtle read-only line tints (when unfolded)
    const ioLockDecorationsExtension = useMemo(() => {
      const handleUnfold = () => unfoldCallbackRef.current?.();

      const decoField = StateField.define<DecorationSet>({
        create(state) {
          return buildIoDecorations(state.doc, lockedConfigRef.current, handleUnfold);
        },
        update(deco, tr) {
          const shouldRebuild =
            tr.docChanged ||
            tr.effects.some((e) => e.is(refreshIoLockDecorations));
          if (shouldRebuild) {
            return buildIoDecorations(tr.state.doc, lockedConfigRef.current, handleUnfold);
          }
          return deco;
        },
        provide: (f) => EditorView.decorations.from(f),
      });

      const atomicPlugin = EditorView.atomicRanges.of((view) => {
        const cfg = lockedConfigRef.current;
        if (!cfg.isLocked || !cfg.foldLocked || (cfg.headLen <= 0 && cfg.tailLen <= 0)) {
          return Decoration.none;
        }
        return view.state.field(decoField, false) ?? Decoration.none;
      });

      return [decoField, atomicPlugin];
    }, []);

    // Enforce read-only head and tail while allowing Ctrl+A + Delete to clear ONLY the editable slot
    const lockedTransactionFilter = useMemo(
      () =>
        EditorState.transactionFilter.of((tr) => {
          const cfg = lockedConfigRef.current;
          if (!cfg.isLocked || (cfg.headLen <= 0 && cfg.tailLen <= 0)) {
            return tr;
          }
          if (!tr.docChanged) {
            return tr;
          }
          if (tr.annotation(ExternalChange)) {
            return tr;
          }

          const prevDoc = tr.startState.doc;
          const prevLen = prevDoc.length;
          const slotFrom = cfg.headLen;
          const slotTo = prevLen - cfg.tailLen;

          if (slotTo < slotFrom || slotFrom < 0 || slotTo > prevLen) {
            return tr;
          }

          let changeCount = 0;
          let singleFrom = 0;
          let singleTo = 0;
          let singleInsert = "";
          let touchesLocked = false;

          tr.changes.iterChanges((fromA, toA, _fromB, _toB, inserted) => {
            changeCount++;
            singleFrom = fromA;
            singleTo = toA;
            singleInsert = inserted.toString();
            if (fromA < slotFrom || toA > slotTo) {
              touchesLocked = true;
            }
          });

          if (!touchesLocked) {
            return tr;
          }

          // Special case: Ctrl+A (full doc selected) followed by Delete / Backspace / Cut / Replace:
          // Remap cleanly to operate ONLY on the editable slot [slotFrom, slotTo].
          if (changeCount === 1 && singleFrom === 0 && singleTo === prevLen) {
            const ue = tr.annotation(Transaction.userEvent);
            return {
              changes: { from: slotFrom, to: slotTo, insert: singleInsert },
              selection: { anchor: slotFrom + singleInsert.length },
              scrollIntoView: true,
              annotations: ue ? Transaction.userEvent.of(ue) : undefined,
            };
          }

          // Any other edit overlapping locked head or tail is silently rejected
          blockedCallbackRef.current?.();
          return [];
        }),
      []
    );

    const mergedExtensions = useMemo(
      () => [
        ...langExtension,
        contentAttributesExtension,
        ...ioLockDecorationsExtension,
        lockedTransactionFilter,
      ],
      [
        langExtension,
        contentAttributesExtension,
        ioLockDecorationsExtension,
        lockedTransactionFilter,
      ]
    );

    return (
      <div
        className={`relative overflow-hidden font-mono text-sm h-full w-full flex-1 flex flex-col min-h-0 ${className}`}
      >
        <CodeMirror
          ref={cmRef}
          value={value}
          height={height || "100%"}
          extensions={mergedExtensions}
          theme={theme === "dark" ? oneDark : "light"}
          onChange={onChange}
          onCreateEditor={(view) => {
            if (cursorOffsetInSlot > 0) {
              placeCursorInSlot(view, cursorOffsetInSlot, false);
            }
          }}
          basicSetup={{
            lineNumbers: true,
            highlightActiveLineGutter: true,
            highlightSpecialChars: true,
            history: true,
            foldGutter: true,
            drawSelection: true,
            dropCursor: true,
            allowMultipleSelections: true,
            indentOnInput: true,
            syntaxHighlighting: true,
            bracketMatching: true,
            closeBrackets: true,
            autocompletion: true,
            rectangularSelection: true,
            crosshairCursor: true,
            highlightActiveLine: true,
            highlightSelectionMatches: true,
            closeBracketsKeymap: true,
            defaultKeymap: true,
            searchKeymap: true,
            historyKeymap: true,
            foldKeymap: true,
            completionKeymap: true,
            lintKeymap: true,
          }}
          className="h-full w-full flex-1 min-h-0 border-none outline-none font-mono text-[13px] leading-relaxed"
        />
      </div>
    );
  }
);

CodeEditor.displayName = "CodeEditor";
