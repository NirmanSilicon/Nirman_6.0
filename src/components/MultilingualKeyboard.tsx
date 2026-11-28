import { ArrowUp, CornerDownLeft, Delete } from 'lucide-react';
import {
  getKeyboardRows,
  QUICK_MATRAS,
  type KeyboardLayoutMode,
  type VirtualKeyDef,
} from '../utils/indicInput.ts';

export interface KeyboardLabels {
  shift: string;
  space: string;
  backspace: string;
  enter: string;
  matrasLabel: string;
  phoneticHint: string;
  inscriptHint: string;
}

interface MultilingualKeyboardProps {
  keyboardLang: 'hi' | 'or';
  layoutMode: KeyboardLayoutMode;
  activePhysicalCode: string | null;
  shiftActive: boolean;
  onToggleShift: () => void;
  onPressKey: (def: VirtualKeyDef) => void;
  onInsertRawChar: (char: string) => void;
  onBackspace: () => void;
  onSpace: () => void;
  onEnter: () => void;
  labels: KeyboardLabels;
}

export function MultilingualKeyboard({
  keyboardLang,
  layoutMode,
  activePhysicalCode,
  shiftActive,
  onToggleShift,
  onPressKey,
  onInsertRawChar,
  onBackspace,
  onSpace,
  onEnter,
  labels,
}: MultilingualKeyboardProps) {
  const rows = getKeyboardRows(keyboardLang, layoutMode);
  const matras = QUICK_MATRAS[keyboardLang];

  return (
    <div
      className="mt-3 rounded-xl border border-[#CBD8EC] bg-white p-2.5 sm:p-3 select-none"
      role="region"
      aria-label={keyboardLang === 'hi' ? 'Hindi Keyboard' : 'Odia Keyboard'}
    >
      {/* Quick Matras & Signs strip in Phonetic mode */}
      {layoutMode === 'phonetic' && (
        <div className="mb-2.5 pb-2 border-b border-slate-100 flex items-center gap-1.5 overflow-x-auto">
          <span className="text-[11px] font-medium text-slate-500 whitespace-nowrap shrink-0 pr-1">
            {labels.matrasLabel}:
          </span>
          {matras.map((sign) => (
            <button
              key={sign}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => onInsertRawChar(sign)}
              className="min-w-[30px] h-8 px-2 rounded-md border border-slate-200 bg-[#F8FAFC] hover:bg-[#EEF3FA] hover:border-[#B6C8E4] active:scale-95 text-sm font-semibold text-[#0F2547] transition-all duration-100 cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-[#1E40AF]"
            >
              {sign}
            </button>
          ))}
        </div>
      )}

      {/* Keyboard Rows */}
      <div className="space-y-1.5">
        {rows.map((row, rowIndex) => (
          <div
            key={`row-${rowIndex}`}
            className="flex items-center justify-center gap-1"
          >
            {row.map((keyDef) => {
              const isPressed = activePhysicalCode === keyDef.code;
              const primaryChar = shiftActive ? keyDef.shift : keyDef.normal;
              const latinLegend = shiftActive ? keyDef.latinShift : keyDef.latin;

              return (
                <button
                  key={keyDef.code}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => onPressKey(keyDef)}
                  aria-label={`${latinLegend} -> ${primaryChar}`}
                  className={`relative flex-1 min-w-[26px] max-w-[52px] h-10 sm:h-11 rounded-md border flex flex-col items-center justify-center transition-all duration-100 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1E40AF] ${
                    isPressed
                      ? 'bg-[#0F2547] border-[#0F2547] text-white scale-[0.96]'
                      : 'bg-[#F8FAFC] border-slate-200 text-[#0F2547] hover:bg-[#EEF4FC] hover:border-[#B8CBE6] active:scale-[0.97]'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 right-1 font-mono text-[9px] leading-none uppercase ${
                      isPressed ? 'text-slate-300' : 'text-slate-400'
                    }`}
                  >
                    {latinLegend}
                  </span>
                  <span className="text-sm sm:text-[15px] font-semibold leading-none mt-1.5">
                    {primaryChar}
                  </span>
                </button>
              );
            })}
          </div>
        ))}

        {/* Bottom Action Row: Shift, Space, Backspace, Enter */}
        <div className="flex items-center justify-center gap-1.5 pt-1">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={onToggleShift}
            aria-pressed={shiftActive}
            className={`h-10 px-3 sm:px-4 rounded-md border text-xs font-semibold inline-flex items-center gap-1.5 transition-all duration-100 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1E40AF] ${
              shiftActive
                ? 'bg-[#0F2547] border-[#0F2547] text-white'
                : 'bg-[#F8FAFC] border-slate-200 text-[#0F2547] hover:bg-[#EEF4FC]'
            }`}
          >
            <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{labels.shift}</span>
          </button>

          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={onSpace}
            className={`flex-1 max-w-[260px] h-10 rounded-md border text-xs font-semibold transition-all duration-100 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1E40AF] ${
              activePhysicalCode === 'Space'
                ? 'bg-[#0F2547] border-[#0F2547] text-white scale-[0.98]'
                : 'bg-[#F8FAFC] border-slate-200 text-slate-600 hover:bg-[#EEF4FC] hover:text-[#0F2547]'
            }`}
          >
            {labels.space}
          </button>

          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={onBackspace}
            aria-label={labels.backspace}
            className={`h-10 px-3 sm:px-3.5 rounded-md border text-xs font-semibold inline-flex items-center gap-1.5 transition-all duration-100 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1E40AF] ${
              activePhysicalCode === 'Backspace'
                ? 'bg-[#0F2547] border-[#0F2547] text-white scale-[0.97]'
                : 'bg-[#F8FAFC] border-slate-200 text-[#0F2547] hover:bg-[#EEF4FC]'
            }`}
          >
            <Delete className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{labels.backspace}</span>
          </button>

          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={onEnter}
            aria-label={labels.enter}
            className={`h-10 px-3 sm:px-3.5 rounded-md border text-xs font-semibold inline-flex items-center gap-1.5 transition-all duration-100 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1E40AF] ${
              activePhysicalCode === 'Enter'
                ? 'bg-[#0F2547] border-[#0F2547] text-white scale-[0.97]'
                : 'bg-[#F8FAFC] border-slate-200 text-[#0F2547] hover:bg-[#EEF4FC]'
            }`}
          >
            <CornerDownLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{labels.enter}</span>
          </button>
        </div>
      </div>

      {/* Subtle single-line guidance footer */}
      <p className="mt-2.5 text-[11px] text-slate-500 leading-snug">
        {layoutMode === 'phonetic' ? labels.phoneticHint : labels.inscriptHint}
      </p>
    </div>
  );
}
