import { QuizQuestion } from "@/types/testLab";

type Token =
  | { type: "num"; value: number }
  | { type: "op"; value: "+" | "-" | "*" | "/" | "%" | "^" }
  | { type: "paren"; value: "(" | ")" };

function tokenize(expr: string): Token[] | null {
  const cleaned = expr.replace(/,/g, "").trim();
  if (!cleaned || cleaned.length > 160) return null;

  const tokens: Token[] = [];
  let i = 0;

  while (i < cleaned.length) {
    const ch = cleaned[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    if ((ch >= "0" && ch <= "9") || ch === ".") {
      let numStr = "";
      let dotCount = 0;
      while (i < cleaned.length && ((cleaned[i] >= "0" && cleaned[i] <= "9") || cleaned[i] === ".")) {
        if (cleaned[i] === ".") dotCount++;
        if (dotCount > 1) return null;
        numStr += cleaned[i];
        i++;
      }
      const parsed = Number(numStr);
      if (!Number.isFinite(parsed)) return null;

      // Support trailing % like 15% => 0.15
      while (i < cleaned.length && /\s/.test(cleaned[i])) i++;
      if (i < cleaned.length && cleaned[i] === "%") {
        // Distinguish modulo operator vs percentage suffix:
        // If followed by end, op, or ')', treat as percentage; if followed by digit/'(', treat as modulo
        let nextIdx = i + 1;
        while (nextIdx < cleaned.length && /\s/.test(cleaned[nextIdx])) nextIdx++;
        const nextCh = cleaned[nextIdx];
        if (!nextCh || "+-*/^)".includes(nextCh)) {
          tokens.push({ type: "num", value: parsed / 100 });
          i++;
          continue;
        }
      }

      tokens.push({ type: "num", value: parsed });
      continue;
    }

    if (ch === "+" || ch === "-" || ch === "*" || ch === "/" || ch === "%" || ch === "^") {
      tokens.push({ type: "op", value: ch });
      i++;
      continue;
    }

    if (ch === "(" || ch === ")") {
      tokens.push({ type: "paren", value: ch });
      i++;
      continue;
    }

    return null;
  }

  return tokens.length > 0 ? tokens : null;
}

/**
 * Pure recursive-descent arithmetic evaluator (no eval / no Function).
 */
export function evaluateSafeMath(expr: string): number | null {
  const tokens = tokenize(expr);
  if (!tokens) return null;

  let pos = 0;

  function peek(): Token | undefined {
    return tokens![pos];
  }

  function consume(): Token {
    return tokens![pos++];
  }

  function parseExpression(): number | null {
    let left = parseTerm();
    if (left === null) return null;

    while (true) {
      const t = peek();
      if (t && t.type === "op" && (t.value === "+" || t.value === "-")) {
        consume();
        const right = parseTerm();
        if (right === null) return null;
        left = t.value === "+" ? left + right : left - right;
      } else {
        break;
      }
    }
    return left;
  }

  function parseTerm(): number | null {
    let left = parsePower();
    if (left === null) return null;

    while (true) {
      const t = peek();
      if (t && t.type === "op" && (t.value === "*" || t.value === "/" || t.value === "%")) {
        consume();
        const right = parsePower();
        if (right === null) return null;
        if ((t.value === "/" || t.value === "%") && Math.abs(right) < 1e-12) return null;
        if (t.value === "*") left = left * right;
        else if (t.value === "/") left = left / right;
        else left = left % right;
      } else {
        break;
      }
    }
    return left;
  }

  function parsePower(): number | null {
    const base = parseUnary();
    if (base === null) return null;
    const t = peek();
    if (t && t.type === "op" && t.value === "^") {
      consume();
      const exp = parsePower();
      if (exp === null || Math.abs(exp) > 20) return null;
      const res = Math.pow(base, exp);
      return Number.isFinite(res) ? res : null;
    }
    return base;
  }

  function parseUnary(): number | null {
    const t = peek();
    if (t && t.type === "op" && (t.value === "+" || t.value === "-")) {
      consume();
      const val = parseUnary();
      if (val === null) return null;
      return t.value === "-" ? -val : val;
    }
    return parsePrimary();
  }

  function parsePrimary(): number | null {
    const t = peek();
    if (!t) return null;

    if (t.type === "num") {
      consume();
      return t.value;
    }

    if (t.type === "paren" && t.value === "(") {
      consume();
      const inner = parseExpression();
      if (inner === null) return null;
      const close = peek();
      if (!close || close.type !== "paren" || close.value !== ")") return null;
      consume();
      return inner;
    }

    return null;
  }

  const result = parseExpression();
  if (result === null || pos !== tokens.length || !Number.isFinite(result)) {
    return null;
  }
  return result;
}

/**
 * Extract numeric value from an option string if it represents a single quantity (e.g. "612 credits", "20%", "2/15").
 * Returns null for ratios ("9 : 12 : 10") or multi-number text.
 */
export function extractNumericFromOption(optionText: string): number | null {
  const trimmed = optionText.trim();
  if (!trimmed || trimmed.includes(":")) return null;

  // Fraction like "2/15" or "1 / 9"
  const fracMatch = trimmed.match(/^(-?\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)(?:\s*[a-zA-Z%]*)$/);
  if (fracMatch) {
    return evaluateSafeMath(`${fracMatch[1]}/${fracMatch[2]}`);
  }

  // Plain numeric prefix like "612 credits", "7.5 minutes", "20%", "2% increase"
  const numMatch = trimmed.match(/^(-?\d[\d,]*(?:\.\d+)?)\s*(?:%|[a-zA-Z\s]{0,24})?$/);
  if (numMatch) {
    const val = Number(numMatch[1].replace(/,/g, ""));
    return Number.isFinite(val) ? val : null;
  }

  return null;
}

/**
 * Re-computes explicit equations in `workingSteps` for aptitude problems and drops
 * questions whose arithmetic steps contradict themselves or the marked option.
 */
export function verifyAptitudeNumericQuestion(q: QuizQuestion): {
  valid: boolean;
  mathVerified: boolean;
} {
  if (!q.workingSteps || !q.workingSteps.trim()) {
    return { valid: true, mathVerified: false };
  }

  // Split workingSteps into clauses
  const clauses = q.workingSteps
    .split(/[;\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  let lastComputedResult: number | null = null;
  let verifiedAnyEquation = false;

  for (const clause of clauses) {
    // Strip leading variable assignments like "x =" or "total =" if only LHS has arithmetic
    const eqParts = clause.split("=").map((s) => s.trim());
    if (eqParts.length >= 2) {
      // Evaluate arithmetic expressions containing operators
      let prevVal: number | null = null;
      for (let i = 0; i < eqParts.length; i++) {
        // Strip non-math trailing units cleanly (e.g. "12 km/h" -> skip if non-math text, or take numeric)
        const part = eqParts[i];
        const looksPureMath = /^[0-9+\-*/%^().\s%,]+$/.test(part);
        if (!looksPureMath) {
          // If it's a single numeric value with unit at the end (final RHS), extract numeric
          if (i === eqParts.length - 1) {
            const rhsNum = extractNumericFromOption(part);
            if (rhsNum !== null && prevVal !== null) {
              verifiedAnyEquation = true;
              if (Math.abs(prevVal - rhsNum) > Math.max(0.05, Math.abs(prevVal) * 0.01)) {
                return { valid: false, mathVerified: false };
              }
              lastComputedResult = rhsNum;
            }
          }
          continue;
        }

        const val = evaluateSafeMath(part);
        if (val !== null) {
          if (prevVal !== null) {
            verifiedAnyEquation = true;
            if (Math.abs(prevVal - val) > Math.max(0.05, Math.abs(prevVal) * 0.01)) {
              return { valid: false, mathVerified: false };
            }
          }
          prevVal = val;
          lastComputedResult = val;
        }
      }
    } else if (/^[0-9+\-*/%^().\s%,]+$/.test(clause)) {
      const val = evaluateSafeMath(clause);
      if (val !== null) {
        verifiedAnyEquation = true;
        lastComputedResult = val;
      }
    }
  }

  if (lastComputedResult !== null) {
    const markedOption = q.options[q.correctIndex];
    const optNum = extractNumericFromOption(markedOption);
    if (optNum !== null) {
      // Check if lastComputedResult matches optNum (or optNum/100 if percentage converted)
      const directMatch =
        Math.abs(lastComputedResult - optNum) <= Math.max(0.05, Math.abs(optNum) * 0.01);
      const percentScaleMatch =
        markedOption.includes("%") &&
        Math.abs(lastComputedResult * 100 - optNum) <= Math.max(0.05, Math.abs(optNum) * 0.01);

      if (!directMatch && !percentScaleMatch) {
        return { valid: false, mathVerified: false };
      }
      return { valid: true, mathVerified: verifiedAnyEquation };
    }
  }

  return { valid: true, mathVerified: verifiedAnyEquation };
}
