import React, { useState } from "react";
import { Delete, X } from "lucide-react";

interface CalculatorModalProps {
  open: boolean;
  onClose: () => void;
}

export const CalculatorModal: React.FC<CalculatorModalProps> = ({ open, onClose }) => {
  const [display, setDisplay] = useState("0");
  const [stored, setStored] = useState<number | null>(null);
  const [op, setOp] = useState<string | null>(null);
  const [resetNext, setResetNext] = useState(false);

  if (!open) return null;

  const inputDigit = (digit: string) => {
    if (resetNext) {
      setDisplay(digit === "." ? "0." : digit);
      setResetNext(false);
      return;
    }
    if (digit === "." && display.includes(".")) return;
    setDisplay((prev) => (prev === "0" && digit !== "." ? digit : prev + digit));
  };

  const compute = (a: number, b: number, operator: string): number => {
    switch (operator) {
      case "+":
        return a + b;
      case "-":
        return a - b;
      case "×":
        return a * b;
      case "÷":
        return b === 0 ? NaN : a / b;
      default:
        return b;
    }
  };

  const handleOperator = (nextOp: string) => {
    const current = parseFloat(display);
    if (stored === null) {
      setStored(current);
    } else if (op && !resetNext) {
      const result = compute(stored, current, op);
      setStored(result);
      setDisplay(Number.isNaN(result) ? "Error" : String(Number(result.toPrecision(10))));
    }
    setOp(nextOp);
    setResetNext(true);
  };

  const handleEquals = () => {
    if (op === null || stored === null) return;
    const current = parseFloat(display);
    const result = compute(stored, current, op);
    setDisplay(Number.isNaN(result) ? "Error" : String(Number(result.toPrecision(10))));
    setStored(null);
    setOp(null);
    setResetNext(true);
  };

  const handleSqrt = () => {
    const val = parseFloat(display);
    if (val < 0) {
      setDisplay("Error");
    } else {
      setDisplay(String(Number(Math.sqrt(val).toPrecision(10))));
    }
    setResetNext(true);
  };

  const handleClear = () => {
    setDisplay("0");
    setStored(null);
    setOp(null);
    setResetNext(false);
  };

  const handleBackspace = () => {
    if (resetNext) return;
    setDisplay((prev) => (prev.length <= 1 ? "0" : prev.slice(0, -1)));
  };

  const buttons = [
    ["C", "√", "←", "÷"],
    ["7", "8", "9", "×"],
    ["4", "5", "6", "-"],
    ["1", "2", "3", "+"],
    ["±", "0", ".", "="],
  ];

  const onButtonPress = (label: string) => {
    if (label >= "0" && label <= "9") inputDigit(label);
    else if (label === ".") inputDigit(".");
    else if (label === "C") handleClear();
    else if (label === "←") handleBackspace();
    else if (label === "√") handleSqrt();
    else if (label === "±") {
      setDisplay((prev) => (prev.startsWith("-") ? prev.slice(1) : prev === "0" ? "0" : `-${prev}`));
    } else if (label === "=") handleEquals();
    else handleOperator(label);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-label="UTME Basic Calculator"
    >
      <div className="w-full max-w-[300px] rounded-2xl border border-emerald-900/60 bg-[#101C18] p-4 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-sm font-semibold text-slate-200">CBT Calculator</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close calculator"
            className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-3 rounded-xl border border-slate-800 bg-[#09100E] px-3 py-2.5 text-right">
          <div className="min-h-[16px] font-mono text-xs text-emerald-400/80 tabular-nums">
            {stored !== null && op ? `${stored} ${op}` : "\u00A0"}
          </div>
          <div className="truncate font-mono text-2xl font-semibold text-white tabular-nums">
            {display}
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {buttons.flat().map((btn) => {
            const isOp = ["÷", "×", "-", "+", "="].includes(btn);
            const isUtil = ["C", "√", "←"].includes(btn);
            return (
              <button
                key={btn}
                type="button"
                onClick={() => onButtonPress(btn)}
                className={`flex min-h-[44px] items-center justify-center rounded-xl font-mono text-base font-medium transition-colors active:scale-[0.97] ${
                  btn === "="
                    ? "bg-emerald-600 text-white hover:bg-emerald-500"
                    : isOp
                      ? "bg-emerald-950/80 text-emerald-300 border border-emerald-800/50 hover:bg-emerald-900/70"
                      : isUtil
                        ? "bg-slate-800/80 text-slate-200 hover:bg-slate-700"
                        : "bg-[#172621] text-slate-100 hover:bg-[#1E322B]"
                }`}
              >
                {btn === "←" ? <Delete className="h-4 w-4" /> : btn}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
