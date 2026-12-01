"use client";

import React, { useMemo } from "react";

interface CodeSnippetBlockProps {
  code: string;
  language?: string;
}

const KEYWORDS = new Set([
  "def",
  "return",
  "if",
  "elif",
  "else",
  "for",
  "while",
  "break",
  "continue",
  "in",
  "not",
  "and",
  "or",
  "True",
  "False",
  "None",
  "const",
  "let",
  "var",
  "function",
  "try",
  "catch",
  "finally",
  "throw",
  "new",
  "typeof",
  "class",
  "public",
  "private",
  "protected",
  "static",
  "void",
  "int",
  "double",
  "float",
  "char",
  "boolean",
  "bool",
  "struct",
  "virtual",
  "override",
  "include",
  "using",
  "namespace",
  "std",
  "sizeof",
  "true",
  "false",
  "null",
  "nullptr",
  "import",
  "range",
  "print",
]);

interface TokenSpan {
  text: string;
  kind: "comment" | "string" | "keyword" | "number" | "directive" | "plain";
}

function tokenizeLine(line: string): TokenSpan[] {
  const spans: TokenSpan[] = [];
  const trimmed = line.trimStart();

  // C/C++ preprocessor directive
  if (trimmed.startsWith("#include") || trimmed.startsWith("#define")) {
    return [{ text: line, kind: "directive" }];
  }

  let i = 0;
  while (i < line.length) {
    const ch = line[i];

    // Comments (# for python, // for C-family/JS)
    if (ch === "#" || (ch === "/" && line[i + 1] === "/")) {
      spans.push({ text: line.slice(i), kind: "comment" });
      break;
    }

    // String literals ("..." or '...')
    if (ch === '"' || ch === "'" || ch === "`") {
      const quote = ch;
      let j = i + 1;
      while (j < line.length) {
        if (line[j] === "\\") {
          j += 2;
          continue;
        }
        if (line[j] === quote) {
          j++;
          break;
        }
        j++;
      }
      spans.push({ text: line.slice(i, j), kind: "string" });
      i = j;
      continue;
    }

    // Identifiers / keywords
    if (/[a-zA-Z_]/.test(ch)) {
      let j = i + 1;
      while (j < line.length && /[a-zA-Z0-9_]/.test(line[j])) j++;
      const word = line.slice(i, j);
      spans.push({
        text: word,
        kind: KEYWORDS.has(word) ? "keyword" : "plain",
      });
      i = j;
      continue;
    }

    // Numbers
    if (/[0-9]/.test(ch)) {
      let j = i + 1;
      while (j < line.length && /[0-9.]/.test(line[j])) j++;
      spans.push({ text: line.slice(i, j), kind: "number" });
      i = j;
      continue;
    }

    // Plain character run
    let j = i + 1;
    while (
      j < line.length &&
      !/[a-zA-Z0-9_"'`#/]/.test(line[j])
    ) {
      j++;
    }
    spans.push({ text: line.slice(i, j), kind: "plain" });
    i = j;
  }

  return spans;
}

const KIND_CLASSES: Record<TokenSpan["kind"], string> = {
  comment: "text-slate-500 dark:text-gray-500 italic",
  string: "text-emerald-700 dark:text-emerald-400",
  keyword: "text-purple-700 dark:text-purple-400 font-semibold",
  number: "text-amber-700 dark:text-amber-300",
  directive: "text-sky-700 dark:text-cyan-400 font-medium",
  plain: "text-slate-900 dark:text-gray-100",
};

export function CodeSnippetBlock({ code, language }: CodeSnippetBlockProps) {
  const lines = useMemo(() => code.replace(/\r\n/g, "\n").split("\n"), [code]);

  return (
    <div className="rounded-2xl border border-surface-border bg-surface-secondary/70 dark:bg-[#090d1a] overflow-hidden shadow-sm">
      <div className="flex items-center justify-between px-3.5 py-2 border-b border-surface-border bg-surface/80 text-[11px] font-mono text-slate-600 dark:text-gray-400">
        <span className="uppercase tracking-wider font-semibold">
          {language ? language.toUpperCase() : "CODE SNIPPET"}
        </span>
        <span>{lines.length} {lines.length === 1 ? "line" : "lines"}</span>
      </div>
      <div className="overflow-x-auto p-3.5 font-mono text-xs sm:text-[13px] leading-relaxed">
        <table className="w-full border-collapse">
          <tbody>
            {lines.map((line, lineIdx) => {
              const tokens = tokenizeLine(line);
              return (
                <tr key={lineIdx}>
                  <td className="select-none pr-3 text-right text-slate-400 dark:text-gray-600 align-top w-7">
                    {lineIdx + 1}
                  </td>
                  <td className="whitespace-pre text-slate-900 dark:text-gray-100">
                    {tokens.length === 0 ? (
                      <span>&nbsp;</span>
                    ) : (
                      tokens.map((tok, ti) => (
                        <span key={ti} className={KIND_CLASSES[tok.kind]}>
                          {tok.text}
                        </span>
                      ))
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
