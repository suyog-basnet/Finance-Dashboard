import { useRef, useEffect, useState, ClipboardEvent, KeyboardEvent } from "react";

interface OtpInputProps {
  onComplete: (code: string) => void;
  disabled?: boolean;
  resetKey?: number; // change this to force-clear the input (e.g. after a failed attempt)
}

export function OtpInput({ onComplete, disabled, resetKey }: OtpInputProps) {
  const [digits, setDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    setDigits(["", "", "", "", "", ""]);
    inputRefs.current[0]?.focus();
  }, [resetKey]);

  const handleChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const next = [...digits];
    next[index] = value.slice(-1);
    setDigits(next);

    if (value && index < 5) inputRefs.current[index + 1]?.focus();
    if (next.every((d) => d.length === 1)) onComplete(next.join(""));
  };

  const handleKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    const next = pasted.split("");
    while (next.length < 6) next.push("");
    setDigits(next);
    if (pasted.length === 6) onComplete(pasted);
  };

  return (
    <div className="flex justify-between gap-2" onPaste={handlePaste}>
      {digits.map((digit, i) => (
        <input
          key={i}
          ref={(el) => {
            inputRefs.current[i] = el;
          }}
          type="text"
          inputMode="numeric"
          maxLength={1}
          value={digit}
          disabled={disabled}
          onChange={(e) => handleChange(i, e.target.value)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          aria-label={`Digit ${i + 1} of 6`}
          className="h-12 w-12 rounded-md border border-border bg-background text-center text-lg font-semibold outline-none focus:ring-2 focus:ring-primary disabled:opacity-60"
        />
      ))}
    </div>
  );
}
