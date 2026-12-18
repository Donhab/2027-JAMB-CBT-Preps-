import React from "react";

interface MathTextProps {
  text: string;
  className?: string;
}

/**
 * Safely renders math/science formulas (e.g. x^2, 10^-3, H_2O, CO_2, ->, <->, alpha, beta, lambda, Delta)
 * using pure React elements without HTML injection.
 */
export const MathText: React.FC<MathTextProps> = ({ text, className = "" }) => {
  // Replace common ASCII math/chemistry tokens with crisp Unicode symbols first
  const normalized = text
    .replace(/<->/g, "⇌")
    .replace(/->/g, "→")
    .replace(/<=/g, "≤")
    .replace(/>=/g, "≥")
    .replace(/\balpha\b/g, "α")
    .replace(/\bbeta\b/g, "β")
    .replace(/\bgamma\b/g, "γ")
    .replace(/\blambda\b/g, "λ")
    .replace(/\bDelta\b/g, "Δ")
    .replace(/\btheta\b/g, "θ")
    .replace(/\bohms?\b/gi, (m) => (m.toLowerCase() === "ohms" || m.toLowerCase() === "ohm" ? m : m));

  // Tokenize superscripts ^(expr) or ^x and subscripts _(expr) or _2
  const pattern = /(\^\{[^}]+\}|\^-?[0-9a-zA-Z]+|_\{[^}]+\}|_[0-9a-zA-Z+-]+)/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyCounter = 0;

  while ((match = pattern.exec(normalized)) !== null) {
    if (match.index > lastIndex) {
      parts.push(normalized.slice(lastIndex, match.index));
    }

    const token = match[0];
    if (token.startsWith("^")) {
      const inner = token.startsWith("^{") ? token.slice(2, -1) : token.slice(1);
      parts.push(
        <sup key={`sup-${keyCounter++}`} className="font-mono text-[0.76em] leading-none">
          {inner}
        </sup>
      );
    } else if (token.startsWith("_")) {
      const inner = token.startsWith("_{") ? token.slice(2, -1) : token.slice(1);
      parts.push(
        <sub key={`sub-${keyCounter++}`} className="font-mono text-[0.76em] leading-none">
          {inner}
        </sub>
      );
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < normalized.length) {
    parts.push(normalized.slice(lastIndex));
  }

  return <span className={className}>{parts}</span>;
};
