import {
  AlertTriangle,
  Bot,
  Camera,
  FileText,
  Paperclip,
  RotateCw,
  Send,
  Square,
  Trash2,
  User,
  X
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useFarmer } from '../context/FarmerContext';
import { useLanguage } from '../context/LanguageContext';
import { CROP_IDS, CROPS_DATA } from '../data/cropsData';
import { useWeather } from '../hooks/useWeather';
import { DEFAULT_CROP_STAGE_KEY, getStagesForCrop } from '../services/adviceEngine';
import {
  checkAssistantHealth,
  DEFAULT_ATTACHMENT_PROMPT,
  streamFarmSaathiReply
} from '../services/chatbotEngine';

const CHAT_HISTORY_KEY = 'farmsaathi_chat_history';
const MAX_ATTACHMENTS = 4;
const MAX_FILE_BYTES = 12 * 1024 * 1024;
const MAX_IMAGE_DIM = 1600;

function formatFileSize(bytes) {
  if (!bytes || bytes < 1024) return `${bytes || 0} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

async function compressImageToAttachment(file) {
  const rawDataUrl = await readFileAsDataUrl(file);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const longest = Math.max(img.width, img.height);
      const scale = longest > MAX_IMAGE_DIM ? MAX_IMAGE_DIM / longest : 1;
      const targetW = Math.max(1, Math.round(img.width * scale));
      const targetH = Math.max(1, Math.round(img.height * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        const base64 = rawDataUrl.split('base64,')[1] || '';
        resolve({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name: file.name,
          mimeType: file.type || 'image/jpeg',
          size: file.size,
          data: base64,
          previewUrl: rawDataUrl,
          isImage: true
        });
        return;
      }

      ctx.drawImage(img, 0, 0, targetW, targetH);
      const compressedUrl = canvas.toDataURL('image/jpeg', 0.8);
      const base64 = compressedUrl.split('base64,')[1] || '';
      const approxBytes = Math.round((base64.length * 3) / 4);

      resolve({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: file.name.replace(/\.[^.]+$/, '') + '.jpg',
        mimeType: 'image/jpeg',
        size: approxBytes,
        data: base64,
        previewUrl: compressedUrl,
        isImage: true
      });
    };
    img.onerror = () => {
      const base64 = rawDataUrl.split('base64,')[1] || '';
      resolve({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: file.name,
        mimeType: file.type || 'image/jpeg',
        size: file.size,
        data: base64,
        previewUrl: rawDataUrl,
        isImage: true
      });
    };
    img.src = rawDataUrl;
  });
}

async function fileToAttachment(file) {
  if (file.type.startsWith('image/')) {
    return compressImageToAttachment(file);
  }
  const dataUrl = await readFileAsDataUrl(file);
  const base64 = dataUrl.split('base64,')[1] || '';
  const inferredMime =
    file.type ||
    (file.name.toLowerCase().endsWith('.pdf')
      ? 'application/pdf'
      : file.name.toLowerCase().endsWith('.csv')
        ? 'text/csv'
        : file.name.toLowerCase().endsWith('.txt')
          ? 'text/plain'
          : 'application/octet-stream');

  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: file.name,
    mimeType: inferredMime,
    size: file.size,
    data: base64,
    previewUrl: null,
    isImage: false
  };
}

function renderInlineMarkdown(text) {
  const tokens = text.split(/(\*\*.*?\*\*|\*[^*]+\*|`[^`]+`)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith('**') && token.endsWith('**') && token.length > 4) {
      return (
        <strong key={idx} className="font-semibold">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith('*') && token.endsWith('*') && token.length > 2) {
      return (
        <em key={idx} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    }
    if (token.startsWith('`') && token.endsWith('`') && token.length > 2) {
      return (
        <code key={idx} className="px-1 py-0.5 rounded bg-black/10 dark:bg-white/10 text-xs font-mono">
          {token.slice(1, -1)}
        </code>
      );
    }
    return <span key={idx}>{token}</span>;
  });
}

function renderMarkdown(text) {
  const lines = String(text || '').split('\n');
  const elements = [];
  let bulletItems = [];
  let orderedItems = [];

  const flushBullets = (keyPrefix) => {
    if (bulletItems.length > 0) {
      elements.push(
        <ul key={`ul-${keyPrefix}`} className="list-disc pl-5 space-y-1">
          {bulletItems.map((item, i) => (
            <li key={i}>{renderInlineMarkdown(item)}</li>
          ))}
        </ul>
      );
      bulletItems = [];
    }
  };

  const flushOrdered = (keyPrefix) => {
    if (orderedItems.length > 0) {
      elements.push(
        <ol key={`ol-${keyPrefix}`} className="list-decimal pl-5 space-y-1">
          {orderedItems.map((item, i) => (
            <li key={i}>{renderInlineMarkdown(item)}</li>
          ))}
        </ol>
      );
      orderedItems = [];
    }
  };

  lines.forEach((rawLine, idx) => {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      flushBullets(idx);
      flushOrdered(idx);
      return;
    }

    const bulletMatch = trimmed.match(/^(?:[-*•])\s+(.+)$/);
    if (bulletMatch) {
      flushOrdered(idx);
      bulletItems.push(bulletMatch[1]);
      return;
    }

    const orderedMatch = trimmed.match(/^\d+[.)]\s+(.+)$/);
    if (orderedMatch) {
      flushBullets(idx);
      orderedItems.push(orderedMatch[1]);
      return;
    }

    flushBullets(idx);
    flushOrdered(idx);

    const headingMatch = trimmed.match(/^#{1,3}\s+(.+)$/);
    if (headingMatch) {
      elements.push(
        <p key={`h-${idx}`} className="font-bold text-sm sm:text-base pt-1">
          {renderInlineMarkdown(headingMatch[1])}
        </p>
      );
      return;
    }

    elements.push(
      <p key={`p-${idx}`} className="leading-relaxed">
        {renderInlineMarkdown(trimmed)}
      </p>
    );
  });

  flushBullets('end');
  flushOrdered('end');
  return elements;
}

export function AssistantPage() {
  const { language, t, dict } = useLanguage();
  const { activeProfile, isOnline } = useFarmer();
  const { weather } = useWeather();
  const [searchParams, setSearchParams] = useSearchParams();
  const cropParam = searchParams.get('crop');
  const activeCropContext = CROP_IDS.includes(cropParam) ? cropParam : null;

  const [messages, setMessages] = useState(() => {
    try {
      const saved = sessionStorage.getItem(CHAT_HISTORY_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Ignore
    }
    return [
      {
        id: 'welcome',
        role: 'assistant',
        text: t('assistant.welcomeMessage'),
        isWelcome: true
      }
    ];
  });

  const [input, setInput] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [attachError, setAttachError] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [aiConnected, setAiConnected] = useState(false);

  const bottomRef = useRef(null);
  const photoInputRef = useRef(null);
  const fileInputRef = useRef(null);
  const abortControllerRef = useRef(null);

  // Check backend GET /api/health on mount and when online state changes
  useEffect(() => {
    let mounted = true;
    if (!isOnline) {
      setAiConnected(false);
      return;
    }
    checkAssistantHealth().then((health) => {
      if (mounted) setAiConnected(Boolean(health.connected));
    });
    return () => {
      mounted = false;
    };
  }, [isOnline]);

  useEffect(() => {
    setMessages((prev) =>
      prev.map((m) => (m.isWelcome ? { ...m, text: t('assistant.welcomeMessage') } : m))
    );
  }, [language, t]);

  useEffect(() => {
    try {
      sessionStorage.setItem(CHAT_HISTORY_KEY, JSON.stringify(messages));
    } catch {
      try {
        const compact = messages.map((m) => ({
          ...m,
          attachments: m.attachments?.map((a) => ({
            id: a.id,
            name: a.name,
            mimeType: a.mimeType,
            size: a.size,
            isImage: a.isImage
          }))
        }));
        sessionStorage.setItem(CHAT_HISTORY_KEY, JSON.stringify(compact));
      } catch {
        // Ignore
      }
    }
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isStreaming]);

  const handleFilesSelected = async (fileList) => {
    if (!fileList || fileList.length === 0) return;
    setAttachError('');

    const incoming = Array.from(fileList);
    if (attachments.length + incoming.length > MAX_ATTACHMENTS) {
      setAttachError(t('assistant.attachmentLimit'));
      return;
    }

    const processed = [];
    for (const file of incoming) {
      if (file.size > MAX_FILE_BYTES) {
        setAttachError(t('assistant.attachmentTooLarge'));
        continue;
      }
      try {
        const item = await fileToAttachment(file);
        processed.push(item);
      } catch {
        setAttachError(t('common.error'));
      }
    }

    if (processed.length > 0) {
      setAttachments((prev) => [...prev, ...processed].slice(0, MAX_ATTACHMENTS));
    }
  };

  const removeAttachment = (id) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
    setAttachError('');
  };

  const stopStreaming = () => {
    abortControllerRef.current?.abort();
  };

  const executeReply = async ({
    effectiveText,
    pendingAttachments,
    historySnapshot,
    botMessageId,
    retryPayload
  }) => {
    const controller = new AbortController();
    abortControllerRef.current = controller;
    setIsStreaming(true);

    const activeCropForStage = activeCropContext || activeProfile?.crops?.[0] || 'rice';
    const defaultStageKey = DEFAULT_CROP_STAGE_KEY[activeCropForStage];
    const activeStageObj = getStagesForCrop(activeCropForStage).find((s) => s.key === defaultStageKey);
    const activeCropStage = activeStageObj?.label?.[language] || activeStageObj?.label?.en || null;

    const curWeather = weather?.current;
    const weatherContext = curWeather
      ? {
          temperature: curWeather.temperature,
          humidity: curWeather.humidity,
          rainProbability: curWeather.rainProbability,
          condition: t(`weather.conditions.${curWeather.conditionKey}`)
        }
      : null;

    const hasImageAttachment = pendingAttachments.some((a) => a.isImage);

    const result = await streamFarmSaathiReply({
      message: effectiveText,
      history: historySnapshot,
      language,
      contextCropId: activeCropContext,
      farmerContext: activeProfile,
      weatherContext,
      activeCropStage,
      attachments: pendingAttachments,
      signal: controller.signal,
      onToken: (partialText) => {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === botMessageId
              ? { ...m, text: partialText, isStreaming: true }
              : m
          )
        );
      }
    });

    if (result.source === 'gemini' && !result.aborted) {
      setAiConnected(true);
    } else if (result.fallbackReason) {
      setAiConnected(false);
    }

    setMessages((prev) =>
      prev.map((m) =>
        m.id === botMessageId
          ? {
              ...m,
              text: result.text || m.text || '...',
              source: result.source,
              fallbackReason: result.fallbackReason || null,
              errorCode: result.errorCode || null,
              errorMessage: result.errorMessage || null,
              hasImageAttachment,
              retryPayload: result.fallbackReason ? retryPayload : null,
              isStreaming: false
            }
          : m
      )
    );
    setIsStreaming(false);
    abortControllerRef.current = null;
  };

  const sendMessage = async (rawText) => {
    if (isStreaming) return;
    const isQuickPrompt = typeof rawText === 'string';
    const trimmed = (isQuickPrompt ? rawText : input).trim();
    const pendingAttachments = isQuickPrompt ? [] : attachments;

    if (!trimmed && pendingAttachments.length === 0) return;

    const effectiveText = trimmed || DEFAULT_ATTACHMENT_PROMPT;
    const bubbleText = trimmed || t('assistant.defaultAttachmentPrompt');
    const historySnapshot = messages
      .filter((m) => !m.isWelcome && m.text)
      .slice(-10)
      .map((m) => ({ role: m.role, text: m.text }));

    const userMsg = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: bubbleText,
      attachments: pendingAttachments.map((a) => ({
        id: a.id,
        name: a.name,
        mimeType: a.mimeType,
        size: a.size,
        previewUrl: a.previewUrl,
        isImage: a.isImage
      }))
    };

    const botMessageId = `bot-${Date.now() + 1}`;
    const placeholderBotMsg = {
      id: botMessageId,
      role: 'assistant',
      text: '',
      isStreaming: true
    };

    setMessages((prev) => [...prev, userMsg, placeholderBotMsg]);
    if (!isQuickPrompt) {
      setInput('');
      setAttachments([]);
      setAttachError('');
    }

    await executeReply({
      effectiveText,
      pendingAttachments,
      historySnapshot,
      botMessageId,
      retryPayload: {
        effectiveText,
        pendingAttachments,
        historySnapshot
      }
    });
  };

  const handleRetry = async (msg) => {
    if (isStreaming || !msg.retryPayload) return;
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msg.id
          ? { ...m, text: '', fallbackReason: null, errorCode: null, errorMessage: null, isStreaming: true }
          : m
      )
    );
    await executeReply({
      effectiveText: msg.retryPayload.effectiveText,
      pendingAttachments: msg.retryPayload.pendingAttachments,
      historySnapshot: msg.retryPayload.historySnapshot,
      botMessageId: msg.id,
      retryPayload: msg.retryPayload
    });
  };

  const handleClear = () => {
    if (isStreaming) stopStreaming();
    const reset = [
      {
        id: 'welcome',
        role: 'assistant',
        text: t('assistant.welcomeMessage'),
        isWelcome: true
      }
    ];
    setMessages(reset);
    setAttachments([]);
    setAttachError('');
    try {
      sessionStorage.removeItem(CHAT_HISTORY_KEY);
    } catch {
      // Ignore
    }
  };

  const suggestions = dict.assistant?.suggestions || [];

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-3 min-h-[calc(100dvh-11.5rem)] lg:min-h-0">
      {/* Compact Header with Status Pill */}
      <div className="flex flex-wrap items-center justify-between gap-2 animate-fade-in-up">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold text-[#1F2937] dark:text-white flex items-center gap-2">
              <Bot className="w-6 h-6 text-[#166534] dark:text-green-400 shrink-0" aria-hidden="true" />
              <span className="truncate">{t('assistant.title')}</span>
            </h1>

            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                aiConnected
                  ? 'bg-green-100 text-[#166534] border-green-300 dark:bg-green-950/60 dark:text-green-300 dark:border-green-800'
                  : 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  aiConnected ? 'bg-[#22C55E]' : 'bg-amber-500'
                }`}
              />
              {aiConnected ? t('assistant.statusConnected') : t('assistant.statusOffline')}
            </span>
          </div>

          <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-300 truncate">
            {t('assistant.subtitle')}
          </p>
        </div>

        <button
          type="button"
          onClick={handleClear}
          className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] rounded-xl text-xs sm:text-sm font-medium border border-gray-200 dark:border-[#26382D] bg-white dark:bg-[#17221B] hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/40 dark:hover:text-red-300 transition-colors press-feedback"
        >
          <Trash2 className="w-4 h-4" aria-hidden="true" />
          <span>{t('assistant.clearChat')}</span>
        </button>
      </div>

      {/* Optional Topic Focus Selector */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
        <span className="text-xs font-medium text-gray-500 dark:text-gray-400 shrink-0">
          {t('assistant.cropContextBadge')}:
        </span>
        {CROP_IDS.map((id) => {
          const crop = CROPS_DATA[id];
          const active = activeCropContext === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setSearchParams(active ? {} : { crop: id })}
              aria-pressed={active}
              className={`px-3 py-1.5 min-h-[38px] rounded-full text-xs font-semibold border whitespace-nowrap shrink-0 transition-colors press-feedback ${
                active
                  ? 'border-[#166534] bg-[#166534] text-white dark:border-[#22C55E] dark:bg-[#22C55E] dark:text-[#0E1511]'
                  : 'border-gray-200 dark:border-[#26382D] bg-white dark:bg-[#17221B] text-gray-700 dark:text-gray-300'
              }`}
            >
              {crop.emoji} {crop.shortName[language] || crop.shortName.en}
            </button>
          );
        })}
      </div>

      {/* Responsive Chat Window */}
      <div className="rounded-2xl border border-gray-200 dark:border-[#26382D] bg-white dark:bg-[#17221B] flex flex-col flex-1 h-[calc(100dvh-18rem)] min-h-[360px] lg:h-[510px] overflow-hidden">
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-4 space-y-4">
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            const showWaitingDots = !isUser && msg.isStreaming && !msg.text;

            return (
              <div
                key={msg.id}
                className={`flex items-start gap-2.5 animate-fade-in ${isUser ? 'flex-row-reverse' : ''}`}
              >
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                    isUser
                      ? 'bg-[#166534] text-white dark:bg-[#22C55E] dark:text-[#0E1511]'
                      : 'bg-green-100 text-[#166534] dark:bg-green-900/50 dark:text-green-300'
                  }`}
                >
                  {isUser ? (
                    <User className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Bot className="w-4 h-4" aria-hidden="true" />
                  )}
                </div>

                <div
                  className={`max-w-[85%] sm:max-w-[80%] rounded-2xl px-3.5 py-2.5 sm:px-4 sm:py-3 text-sm leading-relaxed space-y-2 ${
                    isUser
                      ? 'bg-[#166534] text-white dark:bg-[#22C55E] dark:text-[#0E1511]'
                      : 'bg-[#F8FAF7] dark:bg-[#111914] border border-gray-200 dark:border-[#26382D] text-[#1F2937] dark:text-gray-100'
                  }`}
                >
                  {/* Uploaded Thumbnails & File Chips inside User Bubble */}
                  {msg.attachments && msg.attachments.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {msg.attachments.map((att) =>
                        att.isImage && att.previewUrl ? (
                          <img
                            key={att.id}
                            src={att.previewUrl}
                            alt={att.name}
                            className="w-28 h-28 sm:w-36 sm:h-36 rounded-xl object-cover border border-white/25"
                          />
                        ) : (
                          <div
                            key={att.id}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium ${
                              isUser
                                ? 'bg-white/15 text-white dark:bg-black/15 dark:text-[#0E1511]'
                                : 'bg-gray-100 dark:bg-[#1E2B22]'
                            }`}
                          >
                            <FileText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span className="truncate max-w-[140px]">{att.name}</span>
                            {att.size > 0 && (
                              <span className="opacity-80 text-[10px]">
                                ({formatFileSize(att.size)})
                              </span>
                            )}
                          </div>
                        )
                      )}
                    </div>
                  )}

                  {/* Typing dots or rendered markdown */}
                  {showWaitingDots ? (
                    <div className="flex items-center gap-2 py-1 text-xs text-gray-500 dark:text-gray-400">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E] animate-bounce-dot" />
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-[#22C55E] animate-bounce-dot"
                        style={{ animationDelay: '0.2s' }}
                      />
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-[#22C55E] animate-bounce-dot"
                        style={{ animationDelay: '0.4s' }}
                      />
                      <span>{t('assistant.typing')}</span>
                    </div>
                  ) : (
                    <div className="space-y-1.5">{renderMarkdown(msg.text)}</div>
                  )}

                  {/* Friendly structured error notice with Retry button */}
                  {!isUser && msg.fallbackReason && (
                    <div className="mt-2 p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900 dark:text-amber-200">
                      <div className="space-y-0.5 min-w-0 flex-1">
                        <span className="inline-flex items-start gap-1.5 font-medium">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                          <span>
                            {msg.fallbackReason === 'missing_key'
                              ? t('assistant.missingKeyError')
                              : msg.fallbackReason === 'invalid_key'
                                ? t('assistant.invalidKeyError')
                                : msg.fallbackReason === 'model_not_found'
                                  ? t('assistant.modelNotFoundError')
                                  : msg.fallbackReason === 'quota'
                                    ? t('assistant.quotaError')
                                    : msg.fallbackReason === 'timeout'
                                      ? t('assistant.timeoutError')
                                      : msg.fallbackReason === 'offline'
                                        ? t('assistant.offlineError')
                                        : msg.fallbackReason === 'payload_too_large'
                                          ? t('assistant.payloadTooLargeError')
                                          : t('assistant.networkError')}
                          </span>
                        </span>
                        {(msg.errorCode || msg.errorMessage) && (
                          <p className="text-[11px] opacity-80 pl-5 break-words">
                            {msg.errorCode ? `[${msg.errorCode}] ` : ''}
                            {msg.errorMessage}
                          </p>
                        )}
                      </div>
                      {msg.retryPayload && (
                        <button
                          type="button"
                          onClick={() => handleRetry(msg)}
                          disabled={isStreaming}
                          className="inline-flex items-center gap-1 px-2.5 py-1 min-h-[32px] rounded-lg bg-[#166534] text-white dark:bg-[#22C55E] dark:text-[#0E1511] font-semibold text-xs press-feedback shrink-0"
                        >
                          <RotateCw className="w-3 h-3" aria-hidden="true" />
                          <span>{t('assistant.retry')}</span>
                        </button>
                      )}
                    </div>
                  )}

                  {/* Image Diagnosis Disclaimer */}
                  {!isUser && !msg.isStreaming && msg.hasImageAttachment && (
                    <p className="text-[11px] italic text-gray-500 dark:text-gray-400">
                      {t('assistant.imageDisclaimer')}
                    </p>
                  )}

                  {/* Source Badge (Gemini AI vs Offline mode) */}
                  {!isUser && !msg.isStreaming && msg.source && (
                    <div className="mt-2 pt-1.5 border-t border-gray-200/70 dark:border-[#26382D] flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          msg.source === 'gemini'
                            ? 'bg-green-100 text-[#166534] dark:bg-green-900/40 dark:text-green-300'
                            : 'bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            msg.source === 'gemini' ? 'bg-[#22C55E]' : 'bg-amber-500'
                          }`}
                        />
                        {msg.source === 'gemini'
                          ? t('assistant.sourceGemini')
                          : t('assistant.sourceLocal')}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          <div ref={bottomRef} />
        </div>

        {/* Sticky Bottom Composer */}
        <div className="sticky bottom-0 bg-white dark:bg-[#17221B] border-t border-gray-200 dark:border-[#26382D] p-2.5 sm:p-3 space-y-2">
          {attachError && (
            <p role="alert" className="text-xs text-red-600 dark:text-red-400 px-1">
              {attachError}
            </p>
          )}

          {/* Removable Preview Chips */}
          {attachments.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {attachments.map((att) => (
                <div
                  key={att.id}
                  className="inline-flex items-center gap-2 p-1.5 pr-2 rounded-xl border border-gray-200 dark:border-[#26382D] bg-[#F8FAF7] dark:bg-[#111914] shrink-0"
                >
                  {att.isImage && att.previewUrl ? (
                    <img
                      src={att.previewUrl}
                      alt={att.name}
                      className="w-10 h-10 rounded-lg object-cover shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-lg bg-green-100 dark:bg-green-900/40 text-[#166534] dark:text-green-300 flex items-center justify-center shrink-0">
                      <FileText className="w-5 h-5" aria-hidden="true" />
                    </div>
                  )}
                  <div className="min-w-0 max-w-[130px]">
                    <p className="text-xs font-medium text-[#1F2937] dark:text-gray-100 truncate">
                      {att.name}
                    </p>
                    <span className="inline-block text-[10px] font-medium text-gray-500 dark:text-gray-400">
                      {formatFileSize(att.size)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeAttachment(att.id)}
                    aria-label={t('assistant.removeAttachment')}
                    title={t('assistant.removeAttachment')}
                    className="inline-flex items-center justify-center w-8 h-8 rounded-lg hover:bg-red-100 dark:hover:bg-red-950/60 text-gray-500 hover:text-red-600 dark:text-gray-400 dark:hover:text-red-300 transition-colors"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Hidden File Inputs */}
          <input
            ref={photoInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              handleFilesSelected(e.target.files);
              e.target.value = '';
            }}
          />
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.txt,.csv,.doc,.docx,image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              handleFilesSelected(e.target.files);
              e.target.value = '';
            }}
          />

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="flex items-center gap-1.5 sm:gap-2"
          >
            <button
              type="button"
              onClick={() => photoInputRef.current?.click()}
              disabled={isStreaming}
              aria-label={t('assistant.uploadPhoto')}
              title={t('assistant.uploadPhoto')}
              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl border border-gray-200 dark:border-[#26382D] bg-[#F8FAF7] dark:bg-[#0E1511] text-[#166534] dark:text-green-400 hover:bg-green-50 dark:hover:bg-[#1E2B22] transition-colors press-feedback shrink-0 disabled:opacity-50"
            >
              <Camera className="w-5 h-5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isStreaming}
              aria-label={t('assistant.uploadFile')}
              title={t('assistant.uploadFile')}
              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl border border-gray-200 dark:border-[#26382D] bg-[#F8FAF7] dark:bg-[#0E1511] text-[#166534] dark:text-green-400 hover:bg-green-50 dark:hover:bg-[#1E2B22] transition-colors press-feedback shrink-0 disabled:opacity-50"
            >
              <Paperclip className="w-5 h-5" aria-hidden="true" />
            </button>

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t('assistant.placeholder')}
              aria-label={t('assistant.placeholder')}
              className="flex-1 min-w-0 min-h-[44px] rounded-xl border border-gray-300 dark:border-[#26382D] bg-[#F8FAF7] dark:bg-[#0E1511] px-3 sm:px-4 py-2 text-sm sm:text-base"
            />

            {isStreaming ? (
              <button
                type="button"
                onClick={stopStreaming}
                aria-label={t('assistant.stop')}
                className="inline-flex items-center justify-center gap-1.5 min-w-[44px] min-h-[44px] px-3.5 sm:px-4 rounded-xl font-semibold text-sm bg-red-600 hover:bg-red-700 text-white transition-colors press-feedback shrink-0"
              >
                <Square className="w-4 h-4 fill-current" aria-hidden="true" />
                <span className="hidden sm:inline">{t('assistant.stop')}</span>
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim() && attachments.length === 0}
                className="inline-flex items-center justify-center gap-1.5 min-w-[44px] min-h-[44px] px-3.5 sm:px-4 rounded-xl font-semibold text-sm bg-[#166534] hover:bg-[#14532d] text-white dark:bg-[#22C55E] dark:hover:bg-green-400 dark:text-[#0E1511] disabled:opacity-50 transition-colors press-feedback shrink-0"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                <span className="hidden sm:inline">{t('assistant.send')}</span>
              </button>
            )}
          </form>
        </div>
      </div>

      {/* Quick-Prompt Chips (Auto-send on tap) */}
      <section className="space-y-2 pb-1">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
          {t('assistant.suggestedTitle')}
        </h2>
        <div className="flex sm:flex-wrap gap-2 overflow-x-auto no-scrollbar pb-1">
          {suggestions.map((q) => (
            <button
              key={q}
              type="button"
              disabled={isStreaming}
              onClick={() => sendMessage(q)}
              className="text-left px-3.5 py-2 min-h-[44px] rounded-xl text-xs sm:text-sm border border-gray-200 dark:border-[#26382D] bg-white dark:bg-[#17221B] hover:border-[#166534] dark:hover:border-green-400 transition-colors press-feedback whitespace-nowrap sm:whitespace-normal shrink-0 disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
