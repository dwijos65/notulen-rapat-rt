import { useEffect, useRef, useState } from 'react';

interface RupiahInputProps {
  value: number;
  onChange: (next: number) => void;
  disabled?: boolean;
  allowNegative?: boolean;
  variant?: 'primary' | 'compact';
  tone?: 'neutral' | 'income' | 'expense';
  ariaLabel?: string;
}

const MAX_ABS = 1_000_000_000_000;

export function formatRibuan(value: number, allowNegative = false): string {
  const safe = Number.isFinite(value) ? Math.round(value) : 0;
  const clamped = allowNegative
    ? Math.max(-MAX_ABS, Math.min(MAX_ABS, safe))
    : Math.max(0, Math.min(MAX_ABS, safe));
  const absStr = String(Math.abs(clamped)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return allowNegative && clamped < 0 ? `-${absStr}` : absStr;
}

function countDigitsBefore(str: string, pos: number): number {
  let count = 0;
  for (let i = 0; i < Math.min(pos, str.length); i++) {
    if (str[i] >= '0' && str[i] <= '9') count++;
  }
  return count;
}

function positionAfterDigitCount(formatted: string, targetDigits: number, hasMinus: boolean): number {
  if (targetDigits <= 0) {
    return hasMinus && formatted.startsWith('-') ? 1 : 0;
  }
  let seen = 0;
  for (let i = 0; i < formatted.length; i++) {
    if (formatted[i] >= '0' && formatted[i] <= '9') {
      seen++;
      if (seen === targetDigits) return i + 1;
    }
  }
  return formatted.length;
}

export function RupiahInput({
  value,
  onChange,
  disabled = false,
  allowNegative = false,
  variant = 'primary',
  tone = 'neutral',
  ariaLabel
}: RupiahInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);
  const [rawFocused, setRawFocused] = useState('');

  useEffect(() => {
    if (!focused) return;
    if (value === 0) {
      if (rawFocused !== '-' && rawFocused !== '') {
        setRawFocused('');
      }
      return;
    }
    const formatted = formatRibuan(value, allowNegative);
    if (formatted !== rawFocused) {
      setRawFocused(formatted);
    }
  }, [value, focused, allowNegative, rawFocused]);

  function commitDigits(
    digitsStr: string,
    isNeg: boolean,
    digitsBeforeCursor: number
  ) {
    if (digitsStr.length === 0) {
      const nextRaw = isNeg ? '-' : '';
      setRawFocused(nextRaw);
      onChange(0);
      requestAnimationFrame(() => {
        const el = inputRef.current;
        if (el) {
          const pos = isNeg ? 1 : 0;
          el.setSelectionRange(pos, pos);
        }
      });
      return;
    }

    const parsed = Number(digitsStr);
    const bounded = Number.isFinite(parsed) ? Math.min(MAX_ABS, parsed) : 0;
    const signed = isNeg ? -bounded : bounded;
    const formatted = bounded === 0 && isNeg ? '-0' : formatRibuan(signed, allowNegative);

    setRawFocused(formatted);
    onChange(signed);

    requestAnimationFrame(() => {
      const el = inputRef.current;
      if (el) {
        const nextPos = positionAfterDigitCount(
          formatted,
          digitsBeforeCursor,
          formatted.startsWith('-')
        );
        el.setSelectionRange(nextPos, nextPos);
      }
    });
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value;
    const cursorPos = e.target.selectionStart ?? raw.length;
    const isNeg = allowNegative && raw.trimStart().startsWith('-');
    const digits = raw.replace(/\D/g, '');
    const digitsBefore = countDigitsBefore(raw, cursorPos);
    commitDigits(digits, isNeg, digitsBefore);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    const el = e.currentTarget;
    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? 0;
    if (start !== end) return;

    const currentText = el.value;
    if (e.key === 'Backspace' && start > 0 && currentText[start - 1] === '.') {
      e.preventDefault();
      const digitsBeforeDot = countDigitsBefore(currentText, start - 1);
      if (digitsBeforeDot <= 0) return;
      const allDigits = currentText.replace(/\D/g, '');
      const nextDigits =
        allDigits.slice(0, digitsBeforeDot - 1) + allDigits.slice(digitsBeforeDot);
      const isNeg = allowNegative && currentText.startsWith('-');
      commitDigits(nextDigits, isNeg, digitsBeforeDot - 1);
    } else if (
      e.key === 'Delete' &&
      start < currentText.length &&
      currentText[start] === '.'
    ) {
      e.preventDefault();
      const digitsBeforeDot = countDigitsBefore(currentText, start);
      const allDigits = currentText.replace(/\D/g, '');
      if (digitsBeforeDot >= allDigits.length) return;
      const nextDigits =
        allDigits.slice(0, digitsBeforeDot) + allDigits.slice(digitsBeforeDot + 1);
      const isNeg = allowNegative && currentText.startsWith('-');
      commitDigits(nextDigits, isNeg, digitsBeforeDot);
    }
  }

  const displayValue = focused
    ? rawFocused
    : formatRibuan(value, allowNegative);

  const toneClasses =
    tone === 'income'
      ? 'text-[#166534] border-[#166534]/30 focus:border-[#166534] focus:ring-[#166534]/15'
      : tone === 'expense'
      ? 'text-[#B91C1C] border-[#B91C1C]/30 focus:border-[#B91C1C] focus:ring-[#B91C1C]/15'
      : 'text-[#1A211C] border-[#E2DDD2] focus:border-[#166534] focus:ring-[#166534]/15';

  const sizeClasses =
    variant === 'primary'
      ? focused
        ? 'min-h-[54px] px-3.5 py-2.5 text-2xl sm:text-3xl font-bold tracking-wide'
        : 'min-h-[54px] px-3.5 py-2.5 text-lg sm:text-xl font-bold tracking-wide'
      : focused
      ? 'min-h-[44px] px-3 py-2 text-lg sm:text-xl font-bold tracking-wide'
      : 'min-h-[44px] px-3 py-2 text-sm sm:text-base font-semibold';

  return (
    <input
      ref={inputRef}
      type="text"
      inputMode={allowNegative ? 'text' : 'numeric'}
      autoComplete="off"
      spellCheck={false}
      disabled={disabled}
      aria-label={ariaLabel}
      placeholder="0"
      value={displayValue}
      onFocus={() => {
        setFocused(true);
        setRawFocused(value === 0 ? '' : formatRibuan(value, allowNegative));
      }}
      onBlur={() => {
        setFocused(false);
        setRawFocused('');
      }}
      onChange={handleChange}
      onKeyDown={handleKeyDown}
      className={`w-full bg-white font-mono tabular-nums border rounded-lg transition-all focus:outline-none focus:ring-2 disabled:bg-[#FAF9F5] disabled:text-[#556157] ${toneClasses} ${sizeClasses}`}
    />
  );
}
