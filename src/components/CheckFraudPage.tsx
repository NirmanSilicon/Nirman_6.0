import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import {
  AlertTriangle,
  Check,
  Clock,
  Copy,
  Keyboard,
  Loader2,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { SAMPLE_CASES, type TranslationContent } from '../i18n/translations.ts';
import type { ChannelType, FraudCheckResult, Language } from '../types/fraud.ts';
import {
  getInscriptCharForKey,
  transliterateWord,
  type KeyboardLanguage,
  type KeyboardLayoutMode,
  type VirtualKeyDef,
} from '../utils/indicInput.ts';
import {
  addRecentCheck,
  clearRecentChecks,
  loadRecentChecks,
  MAX_RECENT_CHECKS,
  removeRecentCheck,
} from '../utils/recentChecksStorage.ts';
import { LanguageBar } from './LanguageBar.tsx';
import { MultilingualKeyboard } from './MultilingualKeyboard.tsx';
import { RiskScoreGauge } from './RiskScoreGauge.tsx';
import { SolutionVideoCard } from './SolutionVideoCard.tsx';

interface CheckFraudPageProps {
  t: TranslationContent;
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  initialChannel?: ChannelType;
}

interface ActivePhoneticWord {
  start: number;
  end: number;
  latin: string;
}

const CHANNELS: ChannelType[] = ['auto', 'sms', 'upi', 'link'];

export function CheckFraudPage({
  t,
  language,
  onChangeLanguage,
  initialChannel = 'auto',
}: CheckFraudPageProps) {
  const [selectedChannel, setSelectedChannel] = useState<ChannelType>(initialChannel);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<FraudCheckResult | null>(null);
  const [history, setHistory] = useState<FraudCheckResult[]>(() => loadRecentChecks());
  const [copied, setCopied] = useState(false);

  // Multilingual keyboard state
  const [keyboardLang, setKeyboardLang] = useState<KeyboardLanguage>(language);
  const [layoutMode, setLayoutMode] = useState<KeyboardLayoutMode>('phonetic');
  const [showKeyboard, setShowKeyboard] = useState<boolean>(language !== 'en');
  const [virtualShift, setVirtualShift] = useState(false);
  const [physicalShift, setPhysicalShift] = useState(false);
  const [activePhysicalCode, setActivePhysicalCode] = useState<string | null>(null);
  const [activeWord, setActiveWord] = useState<ActivePhoneticWord | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const verdictRef = useRef<HTMLElement | null>(null);
  const inputTextRef = useRef(inputText);
  const activeWordRef = useRef<ActivePhoneticWord | null>(activeWord);
  const keyHighlightTimerRef = useRef<number | null>(null);

  inputTextRef.current = inputText;
  activeWordRef.current = activeWord;

  const shiftActive = physicalShift || virtualShift;

  // Sync typing keyboard language when the user switches the top-level page language
  useEffect(() => {
    setKeyboardLang(language);
    setActiveWord(null);
    activeWordRef.current = null;
    if (language !== 'en') {
      setShowKeyboard(true);
    }
  }, [language]);

  useEffect(() => {
    return () => {
      if (keyHighlightTimerRef.current !== null) {
        window.clearTimeout(keyHighlightTimerRef.current);
      }
    };
  }, []);

  const phoneticSuggestions = useMemo(() => {
    if (!activeWord || keyboardLang === 'en' || layoutMode !== 'phonetic') {
      return [];
    }
    return transliterateWord(activeWord.latin, keyboardLang).candidates;
  }, [activeWord, keyboardLang, layoutMode]);

  function updateTextAndCaret(nextText: string, nextCaret: number, nextWord: ActivePhoneticWord | null) {
    inputTextRef.current = nextText;
    activeWordRef.current = nextWord;
    setInputText(nextText);
    setActiveWord(nextWord);
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (el) {
        el.focus();
        el.setSelectionRange(nextCaret, nextCaret);
      }
    });
  }

  function flashPhysicalKey(code: string) {
    setActivePhysicalCode(code);
    if (keyHighlightTimerRef.current !== null) {
      window.clearTimeout(keyHighlightTimerRef.current);
    }
    keyHighlightTimerRef.current = window.setTimeout(() => {
      setActivePhysicalCode(null);
    }, 200);
  }

  function insertTextAtCursor(textToInsert: string) {
    const el = textareaRef.current;
    const current = inputTextRef.current;
    const selStart = el?.selectionStart ?? current.length;
    const selEnd = el?.selectionEnd ?? current.length;
    const nextText = current.slice(0, selStart) + textToInsert + current.slice(selEnd);
    const nextCaret = selStart + textToInsert.length;
    updateTextAndCaret(nextText, nextCaret, null);
  }

  function applyPhoneticChar(ch: string, lang: 'hi' | 'or') {
    const el = textareaRef.current;
    const current = inputTextRef.current;
    const selStart = el?.selectionStart ?? current.length;
    const selEnd = el?.selectionEnd ?? current.length;
    const word = activeWordRef.current;

    if (word && selStart === selEnd && selStart === word.end) {
      const nextLatin = word.latin + ch;
      const converted = transliterateWord(nextLatin, lang).primary;
      const nextText = current.slice(0, word.start) + converted + current.slice(word.end);
      const nextEnd = word.start + converted.length;
      updateTextAndCaret(nextText, nextEnd, {
        start: word.start,
        end: nextEnd,
        latin: nextLatin,
      });
      return;
    }

    const converted = transliterateWord(ch, lang).primary;
    const nextText = current.slice(0, selStart) + converted + current.slice(selEnd);
    const nextEnd = selStart + converted.length;
    updateTextAndCaret(nextText, nextEnd, {
      start: selStart,
      end: nextEnd,
      latin: ch,
    });
  }

  function handlePhoneticBackspace(lang: 'hi' | 'or'): boolean {
    const el = textareaRef.current;
    const current = inputTextRef.current;
    const selStart = el?.selectionStart ?? current.length;
    const selEnd = el?.selectionEnd ?? current.length;
    const word = activeWordRef.current;

    if (!word || selStart !== selEnd || selStart !== word.end) {
      return false;
    }

    const nextLatin = word.latin.slice(0, -1);
    if (!nextLatin) {
      const nextText = current.slice(0, word.start) + current.slice(word.end);
      updateTextAndCaret(nextText, word.start, null);
      return true;
    }

    const converted = transliterateWord(nextLatin, lang).primary;
    const nextText = current.slice(0, word.start) + converted + current.slice(word.end);
    const nextEnd = word.start + converted.length;
    updateTextAndCaret(nextText, nextEnd, {
      start: word.start,
      end: nextEnd,
      latin: nextLatin,
    });
    return true;
  }

  function handleSelectCandidate(candidate: string) {
    const word = activeWordRef.current;
    if (!word) return;
    const current = inputTextRef.current;
    const nextText = current.slice(0, word.start) + candidate + current.slice(word.end);
    const nextCaret = word.start + candidate.length;
    updateTextAndCaret(nextText, nextCaret, null);
  }

  function handleTextareaKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Shift') {
      setPhysicalShift(true);
      return;
    }

    if (keyboardLang === 'en') {
      return;
    }

    flashPhysicalKey(e.code);

    // Allow browser shortcuts (Copy, Paste, Select All, Undo, etc.)
    if (e.ctrlKey || e.metaKey || e.altKey) {
      setActiveWord(null);
      activeWordRef.current = null;
      return;
    }

    // Mode 1: Direct Key Map (InScript)
    if (layoutMode === 'inscript') {
      const mapped = getInscriptCharForKey(
        keyboardLang,
        e.code,
        e.shiftKey || virtualShift
      );
      if (mapped) {
        e.preventDefault();
        insertTextAtCursor(mapped);
      }
      return;
    }

    // Mode 2: Live Phonetic Transliteration
    if (e.key === 'Escape' && activeWordRef.current) {
      e.preventDefault();
      const word = activeWordRef.current;
      const current = inputTextRef.current;
      const nextText = current.slice(0, word.start) + word.latin + current.slice(word.end);
      updateTextAndCaret(nextText, word.start + word.latin.length, null);
      return;
    }

    if (e.key === 'Backspace') {
      if (handlePhoneticBackspace(keyboardLang)) {
        e.preventDefault();
      }
      return;
    }

    // Keep URLs and UPI IDs in Latin when user types @, :, /, or domain dots right after Latin prefixes
    if (
      activeWordRef.current &&
      (e.key === '@' ||
        e.key === '/' ||
        ((e.key === ':' || e.key === '.') &&
          /^(https?|www)$/i.test(activeWordRef.current.latin)))
    ) {
      e.preventDefault();
      const word = activeWordRef.current;
      const current = inputTextRef.current;
      const nextLatin = word.latin + e.key;
      const nextText = current.slice(0, word.start) + nextLatin + current.slice(word.end);
      const nextEnd = word.start + nextLatin.length;
      updateTextAndCaret(nextText, nextEnd, {
        start: word.start,
        end: nextEnd,
        latin: nextLatin,
      });
      return;
    }

    // Intercept single ASCII letters & phonetic diacritic markers (~, ^)
    if (e.key.length === 1 && /^[a-zA-Z~^]$/.test(e.key)) {
      e.preventDefault();
      const ch =
        virtualShift && !e.shiftKey && /^[a-z]$/.test(e.key)
          ? e.key.toUpperCase()
          : e.key;
      applyPhoneticChar(ch, keyboardLang);
      return;
    }

    // Any space, enter, digit, arrow, or punctuation commits the active phonetic word
    if (activeWordRef.current) {
      setActiveWord(null);
      activeWordRef.current = null;
    }
  }

  function handleTextareaKeyUp(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Shift') {
      setPhysicalShift(false);
    }
    if (activePhysicalCode === e.code) {
      setActivePhysicalCode(null);
    }
  }

  function handleVirtualKeyPress(def: VirtualKeyDef) {
    if (keyboardLang === 'en') return;
    flashPhysicalKey(def.code);

    if (layoutMode === 'inscript') {
      insertTextAtCursor(shiftActive ? def.shift : def.normal);
      return;
    }

    // Phonetic mode on-screen keys
    if (def.code.startsWith('Digit')) {
      insertTextAtCursor(shiftActive ? def.shift : def.normal);
      return;
    }

    const latinChar = shiftActive ? def.latinShift : def.latin;
    applyPhoneticChar(latinChar, keyboardLang);
  }

  function handleVirtualBackspace() {
    flashPhysicalKey('Backspace');
    if (keyboardLang !== 'en' && layoutMode === 'phonetic') {
      if (handlePhoneticBackspace(keyboardLang)) {
        return;
      }
    }

    const el = textareaRef.current;
    const current = inputTextRef.current;
    const selStart = el?.selectionStart ?? current.length;
    const selEnd = el?.selectionEnd ?? current.length;

    if (selStart !== selEnd) {
      const nextText = current.slice(0, selStart) + current.slice(selEnd);
      updateTextAndCaret(nextText, selStart, null);
    } else if (selStart > 0) {
      const nextText = current.slice(0, selStart - 1) + current.slice(selEnd);
      updateTextAndCaret(nextText, selStart - 1, null);
    }
  }

  function handleVirtualSpace() {
    flashPhysicalKey('Space');
    insertTextAtCursor(' ');
  }

  function handleVirtualEnter() {
    flashPhysicalKey('Enter');
    insertTextAtCursor('\n');
  }

  function handleSelectKeyboardLang(nextLang: KeyboardLanguage) {
    setKeyboardLang(nextLang);
    setActiveWord(null);
    activeWordRef.current = null;
    setVirtualShift(false);
    if (nextLang !== 'en') {
      setShowKeyboard(true);
    }
    requestAnimationFrame(() => textareaRef.current?.focus());
  }

  async function runFraudCheck(overrideText?: string, overrideChannel?: ChannelType) {
    setActiveWord(null);
    activeWordRef.current = null;

    const textToVerify = (overrideText ?? inputText).trim();
    const channelToUse = overrideChannel ?? selectedChannel;

    if (textToVerify.length < 3) {
      setErrorMsg(
        language === 'hi'
          ? 'कृपया कम से कम 3 अक्षरों का SMS, UPI आईडी या लिंक दर्ज करें।'
          : language === 'or'
            ? 'ଦୟାକରି ଅତି କମରେ 3 ଅକ୍ଷରର SMS, UPI ଆଇଡି କିମ୍ବା ଲିଙ୍କ୍ ଦିଅନ୍ତୁ।'
            : 'Please paste an SMS message, UPI ID, or link (at least 3 characters).'
      );
      return;
    }

    if (textToVerify.length > 5000) {
      setErrorMsg(
        language === 'hi'
          ? 'इनपुट बहुत लंबा है। कृपया सामग्री को 5000 अक्षरों तक सीमित रखें।'
          : language === 'or'
            ? 'ଇନପୁଟ୍ ବହୁତ ଲମ୍ବା ଅଟେ। ଦୟାକରି ବିଷୟବସ୍ତୁକୁ 5000 ଅକ୍ଷର ମଧ୍ୟରେ ରଖନ୍ତୁ।'
            : 'Input is too long. Please limit content to 5000 characters.'
      );
      return;
    }

    setErrorMsg(null);
    setIsLoading(true);
    setCopied(false);

    try {
      const response = await fetch('/api/check-fraud', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          input: textToVerify,
          channel: channelToUse,
          language,
        }),
      });

      const rawBody = await response.text();
      let data: Partial<FraudCheckResult> & { error?: string } = {};
      try {
        data = rawBody ? JSON.parse(rawBody) : {};
      } catch {
        throw new Error(
          response.ok
            ? 'Received an unexpected response format from the verification service.'
            : `Verification request failed (HTTP ${response.status}). Please try again.`
        );
      }

      if (!response.ok) {
        throw new Error(data.error || `Verification failed (HTTP ${response.status}).`);
      }

      const checked = data as FraudCheckResult;
      setResult(checked);
      setHistory((prev) => addRecentCheck(prev, checked));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to complete verification.';
      setErrorMsg(msg);
    } finally {
      setIsLoading(false);
    }
  }

  function handleRevisitCheck(item: FraudCheckResult) {
    setActiveWord(null);
    activeWordRef.current = null;
    setErrorMsg(null);
    setCopied(false);
    setResult(item);
    setInputText(item.input);
    inputTextRef.current = item.input;
    const channelMap: Record<FraudCheckResult['detectedChannel'], ChannelType> = {
      SMS: 'sms',
      UPI: 'upi',
      LINK: 'link',
    };
    setSelectedChannel(channelMap[item.detectedChannel] ?? 'auto');
    requestAnimationFrame(() => {
      const el = verdictRef.current;
      if (el) {
        const rect = el.getBoundingClientRect();
        if (rect.top < 72 || rect.top > window.innerHeight * 0.6) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    });
  }

  function handleRemoveCheck(id: string) {
    setHistory((prev) => removeRecentCheck(prev, id));
  }

  function handleClearHistory() {
    clearRecentChecks();
    setHistory([]);
  }

  function formatCheckedTime(iso: string): string {
    const parsed = new Date(iso);
    if (Number.isNaN(parsed.getTime())) return '';
    const locale = language === 'hi' ? 'hi-IN' : language === 'or' ? 'or-IN' : 'en-IN';
    const now = new Date();
    const sameDay =
      parsed.getFullYear() === now.getFullYear() &&
      parsed.getMonth() === now.getMonth() &&
      parsed.getDate() === now.getDate();

    try {
      return new Intl.DateTimeFormat(locale, {
        ...(sameDay ? {} : { month: 'short', day: 'numeric' }),
        hour: 'numeric',
        minute: '2-digit',
      }).format(parsed);
    } catch {
      return parsed.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
  }

  function handleSelectSample(value: string, channel: Exclude<ChannelType, 'auto'>) {
    setActiveWord(null);
    activeWordRef.current = null;
    setInputText(value);
    inputTextRef.current = value;
    setSelectedChannel(channel);
    setErrorMsg(null);
    void runFraudCheck(value, channel);
  }

  function handleClear() {
    setActiveWord(null);
    activeWordRef.current = null;
    setInputText('');
    inputTextRef.current = '';
    setResult(null);
    setErrorMsg(null);
    setCopied(false);
  }

  async function handleCopyReport() {
    if (!result) return;
    const report = [
      `SATARK SETU Verdict: ${result.verdict}`,
      `Risk Score: ${result.riskScore}/100`,
      `Channel: ${result.detectedChannel}`,
      `Summary: ${result.summary}`,
      `Recommended Action: ${result.recommendedAction}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(report);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  const isFraud = result?.verdict === 'FRAUD';
  const kb = t.checker.keyboard;

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 sm:pt-10 pb-16">
      {/* Page Header & Language Switcher */}
      <div className="mb-8 pb-6 border-b border-slate-200/80 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0F2547] mb-2">
            {t.checker.title}
          </h1>
          <p className="text-base text-slate-600 max-w-2xl leading-relaxed">
            {t.checker.subtitle}
          </p>
        </div>

        <LanguageBar
          language={language}
          onChangeLanguage={onChangeLanguage}
          label={t.languageLabel}
        />
      </div>

      {/* Main Two-Column Verification Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Input + Multilingual Keyboard + Quick Samples */}
        <section className="lg:col-span-6 bg-[#F3F7FD] border border-[#D7E3F4] rounded-2xl p-5 sm:p-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runFraudCheck();
            }}
          >
            <div className="mb-4">
              <label className="block text-xs font-semibold text-[#0F2547] mb-2">
                {t.checker.channelLabel}
              </label>
              <div
                role="group"
                aria-label={t.checker.channelLabel}
                className="flex flex-wrap items-center gap-1.5 p-1 bg-white border border-slate-200 rounded-lg"
              >
                {CHANNELS.map((ch) => {
                  const active = selectedChannel === ch;
                  return (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => setSelectedChannel(ch)}
                      aria-pressed={active}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E40AF] ${
                        active
                          ? 'bg-[#0F2547] text-white'
                          : 'text-slate-600 hover:text-[#0F2547] hover:bg-slate-100'
                      }`}
                    >
                      {t.checker.channels[ch]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Multilingual Keyboard Script & Mode Bar */}
            <div className="mb-4">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F2547]">
                  <Keyboard className="w-3.5 h-3.5 text-[#1E40AF]" aria-hidden="true" />
                  <span>{kb.label}</span>
                </span>

                {keyboardLang !== 'en' && (
                  <div className="flex items-center gap-2">
                    <div
                      role="group"
                      aria-label="Keyboard input method"
                      className="inline-flex items-center gap-0.5 p-0.5 bg-white border border-slate-200 rounded-md"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setLayoutMode('phonetic');
                          setActiveWord(null);
                          activeWordRef.current = null;
                        }}
                        aria-pressed={layoutMode === 'phonetic'}
                        className={`px-2 py-1 text-[11px] font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          layoutMode === 'phonetic'
                            ? 'bg-[#0F2547] text-white'
                            : 'text-slate-600 hover:text-[#0F2547]'
                        }`}
                      >
                        {kb.phoneticMode}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setLayoutMode('inscript');
                          setActiveWord(null);
                          activeWordRef.current = null;
                        }}
                        aria-pressed={layoutMode === 'inscript'}
                        className={`px-2 py-1 text-[11px] font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          layoutMode === 'inscript'
                            ? 'bg-[#0F2547] text-white'
                            : 'text-slate-600 hover:text-[#0F2547]'
                        }`}
                      >
                        {kb.inscriptMode}
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowKeyboard((prev) => !prev)}
                      aria-expanded={showKeyboard}
                      className="px-2.5 py-1 text-[11px] font-semibold text-[#1E40AF] bg-white border border-[#C7D8F2] rounded-md hover:bg-[#EEF4FC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {showKeyboard ? kb.hideKeys : kb.showKeys}
                    </button>
                  </div>
                )}
              </div>

              <div
                role="group"
                aria-label={kb.label}
                className="flex flex-wrap items-center gap-1.5 p-1 bg-white border border-slate-200 rounded-lg"
              >
                {(
                  [
                    { id: 'en', label: kb.english },
                    { id: 'hi', label: kb.hindi },
                    { id: 'or', label: kb.odia },
                  ] as const
                ).map((item) => {
                  const active = keyboardLang === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectKeyboardLang(item.id)}
                      aria-pressed={active}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E40AF] ${
                        active
                          ? 'bg-[#0F2547] text-white'
                          : 'text-slate-600 hover:text-[#0F2547] hover:bg-slate-100'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mb-4">
              <div className="flex items-center justify-between gap-2 mb-2">
                <label
                  htmlFor="fraud-input-box"
                  className="text-sm font-semibold text-[#0F2547]"
                >
                  {t.checker.inputLabel}
                </label>
                <span className="text-xs text-slate-500 font-mono tabular-nums">
                  {inputText.length} / 5000 {t.checker.charCount}
                </span>
              </div>

              <textarea
                ref={textareaRef}
                id="fraud-input-box"
                lang={keyboardLang}
                rows={5}
                value={inputText}
                onChange={(e) => {
                  const val = e.target.value;
                  inputTextRef.current = val;
                  setInputText(val);
                  if (activeWordRef.current) {
                    setActiveWord(null);
                    activeWordRef.current = null;
                  }
                }}
                onKeyDown={handleTextareaKeyDown}
                onKeyUp={handleTextareaKeyUp}
                onClick={() => {
                  if (activeWordRef.current) {
                    setActiveWord(null);
                    activeWordRef.current = null;
                  }
                }}
                onBlur={() => {
                  setPhysicalShift(false);
                  setActivePhysicalCode(null);
                }}
                placeholder={t.checker.placeholder}
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm sm:text-[15px] text-slate-900 placeholder:text-slate-400 focus:border-[#0F2547] focus:outline-none focus:ring-2 focus:ring-[#0F2547]/15 leading-relaxed"
              />

              {/* Live Phonetic Candidate Suggestions Bar */}
              {activeWord && phoneticSuggestions.length > 0 && (
                <div className="mt-2 px-3 py-2 rounded-lg bg-white border border-[#C7D8F2] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-medium text-slate-500 mr-1">
                      {kb.typingLabel}{' '}
                      <span className="font-mono text-[#0F2547]">{activeWord.latin}</span>:
                    </span>
                    {phoneticSuggestions.map((word, idx) => (
                      <button
                        key={`${word}-${idx}`}
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => handleSelectCandidate(word)}
                        className={`px-2.5 py-1 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          idx === 0
                            ? 'bg-[#0F2547] text-white border-[#0F2547]'
                            : 'bg-[#F8FAFC] text-[#0F2547] border-slate-200 hover:bg-[#EEF4FC]'
                        }`}
                      >
                        {word}
                      </button>
                    ))}
                  </div>
                  <span className="text-[11px] text-slate-500 whitespace-nowrap">
                    {kb.escHint}
                  </span>
                </div>
              )}

              {/* Interactive Synchronized Hindi / Odia Keyboard */}
              {keyboardLang !== 'en' && showKeyboard && (
                <MultilingualKeyboard
                  keyboardLang={keyboardLang}
                  layoutMode={layoutMode}
                  activePhysicalCode={activePhysicalCode}
                  shiftActive={shiftActive}
                  onToggleShift={() => setVirtualShift((prev) => !prev)}
                  onPressKey={handleVirtualKeyPress}
                  onInsertRawChar={insertTextAtCursor}
                  onBackspace={handleVirtualBackspace}
                  onSpace={handleVirtualSpace}
                  onEnter={handleVirtualEnter}
                  labels={{
                    shift: kb.shift,
                    space: kb.space,
                    backspace: kb.backspace,
                    enter: kb.enter,
                    matrasLabel: kb.matrasLabel,
                    phoneticHint:
                      keyboardLang === 'hi' ? kb.phoneticHintHi : kb.phoneticHintOr,
                    inscriptHint:
                      keyboardLang === 'hi' ? kb.inscriptHintHi : kb.inscriptHintOr,
                  }}
                />
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={isLoading}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0F2547] rounded-lg hover:bg-[#1A3A6E] disabled:opacity-60 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E40AF]"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>{t.checker.analyzingBtn}</span>
                  </>
                ) : (
                  <span>{t.checker.analyzeBtn}</span>
                )}
              </button>

              <button
                type="button"
                onClick={handleClear}
                disabled={isLoading && !inputText}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E40AF]"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.checker.clearBtn}</span>
              </button>
            </div>
          </form>

          {/* Realistic Sample Cases */}
          <div className="mt-6 pt-5 border-t border-[#D7E3F4]">
            <p className="text-xs font-semibold text-slate-600 mb-3">
              {t.checker.samplesTitle}
            </p>
            <div className="flex flex-wrap gap-2">
              {SAMPLE_CASES.map((sample) => {
                const isSampleFraud = sample.expectedType === 'FRAUD';
                return (
                  <button
                    key={sample.id}
                    type="button"
                    disabled={isLoading}
                    onClick={() => handleSelectSample(sample.value, sample.channel)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E40AF] ${
                      isSampleFraud
                        ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B] hover:bg-[#FEE2E2]'
                        : 'bg-[#ECFDF5] border-[#BBF7D0] text-[#166534] hover:bg-[#DCFCE7]'
                    }`}
                  >
                    {t.checker.samples[sample.labelKey]}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Right Column: Verdict Output + Solution Video */}
        <section ref={verdictRef} aria-live="polite" className="lg:col-span-6 space-y-6 scroll-mt-24">
          {errorMsg && (
            <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-2xl p-6 mb-6">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-[#B91C1C] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h2 className="font-display text-base font-bold text-[#991B1B]">
                    {t.checker.errorTitle}
                  </h2>
                  <p className="text-sm text-[#7F1D1D] mt-1 leading-relaxed">{errorMsg}</p>
                  <button
                    type="button"
                    onClick={() => void runFraudCheck()}
                    className="mt-3 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#B91C1C] rounded-lg hover:bg-[#991B1B] transition-colors cursor-pointer"
                  >
                    {t.checker.retryBtn}
                  </button>
                </div>
              </div>
            </div>
          )}

          {isLoading ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 space-y-5">
              <div className="flex items-center justify-between">
                <div className="h-7 w-40 rounded bg-slate-200 animate-pulse" />
                <div className="h-8 w-20 rounded bg-slate-200 animate-pulse" />
              </div>
              <div className="h-3 w-full rounded bg-slate-200 animate-pulse" />
              <div className="space-y-2 pt-2">
                <div className="h-4 w-5/6 rounded bg-slate-100 animate-pulse" />
                <div className="h-4 w-4/6 rounded bg-slate-100 animate-pulse" />
              </div>
              <p className="text-sm text-slate-600 pt-2">{t.checker.loadingText}</p>
            </div>
          ) : result ? (
            <article
              className={`rounded-2xl border p-6 sm:p-7 transition-colors duration-150 ${
                isFraud
                  ? 'bg-[#FEF2F2] border-[#FCA5A5]'
                  : 'bg-[#ECFDF5] border-[#86EFAC]'
              }`}
            >
              {/* Verdict Header + Risk Score */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-900/10">
                <div className="inline-flex items-center gap-2.5">
                  {isFraud ? (
                    <ShieldAlert className="w-7 h-7 text-[#B91C1C] shrink-0" aria-hidden="true" />
                  ) : (
                    <ShieldCheck className="w-7 h-7 text-[#15803D] shrink-0" aria-hidden="true" />
                  )}
                  <span
                    className={`font-display text-2xl sm:text-3xl font-bold tracking-tight ${
                      isFraud ? 'text-[#B91C1C]' : 'text-[#15803D]'
                    }`}
                  >
                    {isFraud ? t.checker.verdictFraud : t.checker.verdictSafe}
                  </span>
                </div>

                <p className="text-xs font-medium text-slate-600 font-mono">
                  {t.checker.detectedChannelLabel}: {result.detectedChannel}
                </p>
              </div>

              {/* D3.js Risk Score Gauge Chart */}
              <RiskScoreGauge
                key={result.id}
                score={result.riskScore}
                labels={{
                  riskScoreLabel: t.checker.riskScoreLabel,
                  lowRisk: t.checker.gauge.lowRisk,
                  moderateRisk: t.checker.gauge.moderateRisk,
                  highRisk: t.checker.gauge.highRisk,
                }}
              />

              {/* Summary & Headline */}
              <div className="space-y-2 pt-4 pb-5">
                <h2 className="font-display text-lg font-bold text-[#0F2547]">
                  {result.headline}
                </h2>
                <p className="text-sm sm:text-[15px] text-slate-800 leading-relaxed">
                  {result.summary}
                </p>
              </div>

              {/* Key Findings */}
              {result.signals.length > 0 && (
                <div className="py-4 border-t border-slate-900/10">
                  <h3 className="text-xs font-semibold text-slate-700 mb-2.5">
                    {t.checker.findingsTitle}
                  </h3>
                  <ul className="space-y-2 text-sm text-slate-800">
                    {result.signals.map((sig, idx) => (
                      <li key={`${sig}-${idx}`} className="flex items-start gap-2.5 leading-relaxed">
                        <span className="font-mono text-xs font-semibold text-slate-600 tabular-nums pt-0.5">
                          0{idx + 1}.
                        </span>
                        <span>{sig}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Recommended Action + Emergency Note */}
              <div className="pt-4 border-t border-slate-900/10 space-y-3">
                <div>
                  <h3 className="text-xs font-semibold text-slate-700 mb-1">
                    {t.checker.actionTitle}
                  </h3>
                  <p className="text-sm font-medium text-[#0F2547] leading-relaxed">
                    {result.recommendedAction}
                  </p>
                </div>

                {isFraud && (
                  <p className="text-xs font-semibold text-[#991B1B] pt-2 border-t border-[#FCA5A5]/60 leading-relaxed">
                    {t.checker.emergencyBanner}
                  </p>
                )}

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => void handleCopyReport()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#0F2547] bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
                        <span>{t.checker.copiedBtn}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.checker.copyBtn}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </article>
          ) : (
            <div className="bg-[#FFF9F1] border border-[#F5E0C3] rounded-2xl p-6 sm:p-7">
              <h2 className="font-display text-xl font-bold text-[#0F2547] mb-2">
                {t.checker.emptyTitle}
              </h2>
              <p className="text-sm sm:text-[15px] text-slate-700 leading-relaxed mb-5">
                {t.checker.emptyDescription}
              </p>

              <div className="space-y-3 pt-4 border-t border-[#E8CFAF]">
                <div className="flex items-start gap-2.5 text-sm text-[#166534]">
                  <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{t.checker.emptyGuide[0]}</span>
                </div>
                <div className="flex items-start gap-2.5 text-sm text-[#991B1B]">
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{t.checker.emptyGuide[1]}</span>
                </div>
              </div>
            </div>
          )}

          <SolutionVideoCard t={t} />
        </section>
      </div>

      {/* Locally Persisted Recent Checks (Last 5) */}
      <section className="mt-12">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-baseline gap-2.5">
            <h2 className="font-display text-lg font-bold text-[#0F2547]">
              {t.checker.historyTitle}
            </h2>
            <span className="text-xs font-medium text-slate-500 tabular-nums">
              {t.checker.historyActions.savedLocally} · {history.length}/{MAX_RECENT_CHECKS}
            </span>
          </div>

          {history.length > 0 && (
            <button
              type="button"
              onClick={handleClearHistory}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-600 bg-white border border-slate-200 rounded-lg hover:text-[#B91C1C] hover:border-[#FECACA] hover:bg-[#FEF2F2] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E40AF]"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.checker.historyActions.clearAll}</span>
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl px-5 py-6 text-sm text-slate-500 flex items-center gap-3">
            <Clock className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
            <span>{t.checker.historyEmpty}</span>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-3 px-4">{t.checker.historyColumns.content}</th>
                  <th className="py-3 px-4 whitespace-nowrap">{t.checker.historyColumns.channel}</th>
                  <th className="py-3 px-4 whitespace-nowrap">{t.checker.historyColumns.verdict}</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">
                    {t.checker.historyColumns.score}
                  </th>
                  <th className="py-3 px-4 whitespace-nowrap hidden sm:table-cell">
                    {t.checker.historyColumns.time}
                  </th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">
                    {t.checker.historyColumns.action}
                  </th>
                </tr>
              </thead>
              <tbody>
                {history.map((item) => {
                  const rowFraud = item.verdict === 'FRAUD';
                  const isActiveRow = result?.id === item.id;
                  const timeLabel = formatCheckedTime(item.checkedAt);

                  return (
                    <tr
                      key={item.id}
                      onClick={() => handleRevisitCheck(item)}
                      className={`border-b border-slate-100 last:border-b-0 transition-colors cursor-pointer ${
                        isActiveRow ? 'bg-[#EEF4FC]' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-3 px-4 max-w-xs sm:max-w-md">
                        <p className="truncate text-slate-800 font-medium">{item.input}</p>
                        <p className="truncate text-xs text-slate-500 mt-0.5">{item.headline}</p>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-xs font-mono text-slate-600">
                        {item.detectedChannel}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 font-semibold ${
                            rowFraud ? 'text-[#B91C1C]' : 'text-[#15803D]'
                          }`}
                        >
                          {rowFraud ? (
                            <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                          ) : (
                            <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                          )}
                          <span>{item.verdict}</span>
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-[#0F2547] whitespace-nowrap">
                        {item.riskScore}/100
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-xs font-mono text-slate-500 tabular-nums hidden sm:table-cell">
                        {timeLabel}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRevisitCheck(item);
                            }}
                            className={`px-2.5 py-1 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1E40AF] ${
                              isActiveRow
                                ? 'bg-[#0F2547] text-white border-[#0F2547]'
                                : 'bg-white text-[#1E40AF] border-[#C7D8F2] hover:bg-[#EEF4FC]'
                            }`}
                          >
                            {isActiveRow
                              ? t.checker.historyActions.viewing
                              : t.checker.historyActions.view}
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemoveCheck(item.id);
                            }}
                            aria-label={t.checker.historyActions.remove}
                            title={t.checker.historyActions.remove}
                            className="p-1.5 text-slate-400 hover:text-[#B91C1C] rounded-md hover:bg-[#FEF2F2] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1E40AF]"
                          >
                            <X className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
