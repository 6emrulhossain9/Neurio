'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import Image from 'next/image';
import Markdown from 'react-markdown';
import { X, Send, RotateCcw, AlertCircle, Zap, BookOpen, Square } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import mascotAvatar from '@/src/assets/images/risograph_pip_atelier_1796717078987.jpg';
import { HairlineSegmentedControl } from './HairlinePrimitives';
import {
  sanitizeMarkdownUrl,
  shouldAttachEditorCode,
  stabilizeStreamingMarkdown,
} from '@/lib/tutorMarkdown';

const TUTOR_MODE_OPTIONS = [
  { value: 'tutor', label: 'Full Tutor', icon: <BookOpen className="w-3.5 h-3.5" /> },
  { value: 'fast', label: 'Quick Hint', icon: <Zap className="w-3.5 h-3.5" /> },
] as const;

const CLIENT_TIMEOUT_MS = 28_000;
const MAX_CLIENT_HISTORY = 8;

export interface TutorMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  streaming?: boolean;
}

interface TutorDrawerProps {
  open: boolean;
  onClose: () => void;
  lessonTitle?: string;
  trackTitle?: string;
  editorCode?: string;
  skillGaps: string[];
}

const INITIAL_WELCOME: TutorMessage = {
  id: 'welcome',
  role: 'assistant',
  text: 'Hi! I am Pip, your Neurio Study Buddy. Ask me anything about Python syntax, machine learning intuition, or the code you are testing — zero jargon, friendly steps.',
};

interface SseEventPayload {
  type?: 'meta' | 'chunk' | 'done' | 'error';
  text?: string;
  error?: string;
  model?: string;
}

export function TutorDrawer({
  open,
  onClose,
  lessonTitle,
  trackTitle,
  editorCode,
  skillGaps,
}: TutorDrawerProps) {
  const [messages, setMessages] = useState<TutorMessage[]>([INITIAL_WELCOME]);
  const [input, setInput] = useState('');
  const [mode, setMode] = useState<'tutor' | 'fast'>('tutor');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFailedMessage, setLastFailedMessage] = useState<string | null>(null);

  const threadEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const msgCounterRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);
  const requestSeqRef = useRef(0);
  const inFlightRef = useRef(false);
  const lastSentCodeRef = useRef<string | null>(null);

  const cancelActiveRequest = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    inFlightRef.current = false;
    setLoading(false);
    setMessages((prev) =>
      prev
        .map((m) => (m.streaming ? { ...m, streaming: false } : m))
        .filter((m) => !(m.role === 'assistant' && m.text.trim() === '' && m.id !== 'welcome'))
    );
  }, []);

  useEffect(() => {
    if (open) {
      inputRef.current?.focus();
    } else if (inFlightRef.current) {
      cancelActiveRequest();
    }
  }, [open, cancelActiveRequest]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const sendMessage = async (textOverride?: string, isRetry = false) => {
    const content = (textOverride ?? input).trim();
    if (!content || inFlightRef.current) return;

    inFlightRef.current = true;
    requestSeqRef.current += 1;
    const seq = requestSeqRef.current;

    setError(null);
    setLastFailedMessage(null);

    const priorMessages = messages.filter(
      (m) => m.id !== 'welcome' && m.text.trim().length > 0 && !m.streaming
    );
    const historyForRequest = (
      isRetry && priorMessages.length > 0 && priorMessages[priorMessages.length - 1].role === 'user'
        ? priorMessages.slice(0, -1)
        : priorMessages
    ).slice(-MAX_CLIENT_HISTORY);

    if (!isRetry) {
      msgCounterRef.current += 1;
      const userMsg: TutorMessage = {
        id: `user-${msgCounterRef.current}`,
        role: 'user',
        text: content,
      };
      setMessages((prev) => [...prev, userMsg]);
      if (!textOverride) setInput('');
    }

    msgCounterRef.current += 1;
    const assistantMsgId = `assistant-${msgCounterRef.current}`;
    setMessages((prev) => [
      ...prev,
      {
        id: assistantMsgId,
        role: 'assistant',
        text: '',
        streaming: true,
      },
    ]);
    setLoading(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;
    let timedOut = false;
    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, CLIENT_TIMEOUT_MS);

    const includeCode = shouldAttachEditorCode(editorCode, lastSentCodeRef.current, content);
    const codeToSend = includeCode ? editorCode?.trim().slice(0, 1500) : undefined;

    let accumulated = '';
    let streamError: string | null = null;

    try {
      const res = await fetch('/api/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          message: content,
          history: historyForRequest.map((m) => ({ role: m.role, text: m.text })),
          mode,
          context: {
            lessonTitle,
            trackTitle,
            code: codeToSend,
            skillGaps,
          },
        }),
      });

      if (requestSeqRef.current !== seq) return;

      const contentType = res.headers.get('content-type') ?? '';

      if (!res.ok) {
        let serverError = 'Could not reach Neurio Tutor right now. Please try again.';
        if (contentType.includes('application/json')) {
          const errJson = (await res.json()) as { error?: string };
          if (errJson.error) serverError = errJson.error;
        }
        streamError = serverError;
      } else if (contentType.includes('text/event-stream') && res.body) {
        if (codeToSend) {
          lastSentCodeRef.current = codeToSend;
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        const processLine = (line: string) => {
          const trimmed = line.trim();
          if (!trimmed.startsWith('data:')) return;
          const jsonStr = trimmed.slice(5).trim();
          if (!jsonStr) return;

          try {
            const payload = JSON.parse(jsonStr) as SseEventPayload;
            if (payload.type === 'chunk' && typeof payload.text === 'string') {
              accumulated += payload.text;
              const snapshot = accumulated;
              setMessages((prev) =>
                prev.map((m) => (m.id === assistantMsgId ? { ...m, text: snapshot } : m))
              );
            } else if (payload.type === 'error' && payload.error) {
              streamError = payload.error;
            }
          } catch {
            // Ignore partial or malformed SSE frame
          }
        };

        while (true) {
          const { done, value } = await reader.read();
          if (requestSeqRef.current !== seq) {
            await reader.cancel().catch(() => undefined);
            return;
          }
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() ?? '';
          for (const line of lines) {
            processLine(line);
          }
        }

        if (buffer.trim()) {
          processLine(buffer);
        }
      } else {
        // Fallback for non-stream JSON response
        const data = (await res.json()) as { reply?: string; error?: string };
        if (data.reply) {
          accumulated = data.reply;
          setMessages((prev) =>
            prev.map((m) => (m.id === assistantMsgId ? { ...m, text: accumulated } : m))
          );
        } else {
          streamError = data.error ?? 'Could not reach Neurio Tutor right now. Please try again.';
        }
      }

      if (requestSeqRef.current !== seq) return;

      if (streamError) {
        setError(streamError);
        setLastFailedMessage(content);
      } else if (!accumulated.trim()) {
        setError('Neurio Tutor returned an empty response. Please try asking again.');
        setLastFailedMessage(content);
      }

      setMessages((prev) =>
        prev
          .map((m) => (m.id === assistantMsgId ? { ...m, streaming: false } : m))
          .filter((m) => !(m.id === assistantMsgId && m.text.trim() === ''))
      );
    } catch (err) {
      if (requestSeqRef.current !== seq) return;
      const isAbort = err instanceof Error && err.name === 'AbortError';
      if (isAbort && !timedOut) {
        // User intentionally stopped generation; keep partial streamed reply if any
        setMessages((prev) =>
          prev
            .map((m) => (m.id === assistantMsgId ? { ...m, streaming: false } : m))
            .filter((m) => !(m.id === assistantMsgId && m.text.trim() === ''))
        );
      } else {
        setError(
          timedOut
            ? 'Neurio Tutor took too long to respond. Try Quick Hint or ask a shorter question.'
            : 'Network hiccup while reaching Neurio Tutor. Please try again.'
        );
        setLastFailedMessage(content);
        setMessages((prev) =>
          prev
            .map((m) => (m.id === assistantMsgId ? { ...m, streaming: false } : m))
            .filter((m) => !(m.id === assistantMsgId && m.text.trim() === ''))
        );
      }
    } finally {
      window.clearTimeout(timeoutId);
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      if (requestSeqRef.current === seq) {
        inFlightRef.current = false;
        setLoading(false);
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendMessage();
    }
  };

  const quickPrompts = lessonTitle
    ? [
        `Explain "${lessonTitle}" in plain language`,
        'Give me a tiny hint on my Python code',
        'Show one fun real-world ML example for this',
      ]
    : [
        'How does gradient descent find lower error?',
        'When should I use median instead of mean?',
        'Give me a quick Python list comprehension warm-up',
      ];

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-[#242834]/25"
            aria-hidden="true"
          />

          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Neurio Study Tutor"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-md bg-[var(--surface-card)] border-l-[1.5px] border-[var(--border-ink)] shadow-[-6px_0_0_rgba(22,25,34,0.12)] flex flex-col"
          >
            {/* Header with Risograph Pip Emblem */}
            <div className="flex items-center justify-between gap-3 px-5 py-4 bg-[var(--sage-container)] border-b-[1.5px] border-[var(--border-ink)]">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-full overflow-hidden border-[1.5px] border-[var(--border-ink)] bg-[var(--surface-canvas)] shrink-0 shadow-[1.5px_1.5px_0_#161922]">
                  <Image
                    src={mascotAvatar}
                    alt="Pip the Neurio mascot"
                    width={40}
                    height={40}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-[28%_68%] scale-[2.2]"
                  />
                </div>
                <div className="min-w-0">
                  <h2 className="text-base font-display font-extrabold text-[var(--ink-primary)] truncate">
                    Neurio Tutor
                  </h2>
                  <p className="text-xs font-semibold text-[var(--sage-ink)] truncate">
                    {lessonTitle ? `Helping with: ${lessonTitle}` : 'Friendly Python & ML buddy'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    cancelActiveRequest();
                    lastSentCodeRef.current = null;
                    setMessages([INITIAL_WELCOME]);
                    setError(null);
                    setLastFailedMessage(null);
                  }}
                  aria-label="Clear chat history"
                  className="inline-flex items-center justify-center w-9 h-9 rounded-[var(--radius-md)] text-[var(--sage-ink)] hover:bg-[var(--surface-card)] transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close Neurio Tutor"
                  className="inline-flex items-center justify-center w-9 h-9 rounded-[var(--radius-md)] text-[var(--sage-ink)] hover:bg-[var(--surface-card)] transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Mode selector */}
            <div className="px-5 py-2.5 border-b border-[var(--border-hairline)] bg-[var(--surface-canvas)] flex items-center justify-between gap-3">
              <span className="text-xs font-bold text-[var(--ink-muted)]">Help style</span>
              <HairlineSegmentedControl
                options={TUTOR_MODE_OPTIONS}
                value={mode}
                onChange={setMode}
                layoutId="tutor-mode-tab"
                ariaLabel="Tutor response mode"
              />
            </div>

            {/* Scrollable message thread */}
            <div
              className="flex-1 overflow-y-auto px-5 py-4 space-y-4"
              data-testid="tutor-thread"
              aria-live="polite"
            >
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <span className="text-[11px] font-bold text-[var(--ink-muted)] mb-1">
                    {msg.role === 'user' ? 'You' : 'Pip · Neurio Tutor'}
                  </span>
                  <div
                    className={`max-w-[90%] rounded-[var(--radius-md)] px-4 py-3 text-sm leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-[var(--accent-primary)] text-[var(--ink-inverse)]'
                        : 'bg-[var(--surface-canvas)] text-[var(--ink-primary)] border border-[var(--border-hairline)]'
                    }`}
                  >
                    {msg.role === 'assistant' ? (
                      msg.text ? (
                        <div className="tutor-markdown">
                          <Markdown
                            urlTransform={sanitizeMarkdownUrl}
                            components={{
                              a: ({ href, children }) => (
                                <a
                                  href={href || '#'}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="underline text-[var(--accent-primary)] hover:opacity-80"
                                >
                                  {children}
                                </a>
                              ),
                            }}
                          >
                            {msg.streaming ? stabilizeStreamingMarkdown(msg.text) : msg.text}
                          </Markdown>
                          {msg.streaming && (
                            <span
                              aria-hidden="true"
                              className="inline-block w-1.5 h-4 align-middle ml-1 bg-[var(--accent-primary)] animate-pulse"
                            />
                          )}
                        </div>
                      ) : (
                        <span className="text-[var(--ink-secondary)]">
                          Thinking through a clear example…
                        </span>
                      )
                    ) : (
                      <p className="whitespace-pre-wrap">{msg.text}</p>
                    )}
                  </div>
                </div>
              ))}

              {error && (
                <div
                  role="alert"
                  className="flex items-start justify-between gap-2.5 rounded-[var(--radius-md)] p-3 text-xs bg-[var(--coral-container)] text-[var(--coral-ink)] border border-[var(--coral-border)]"
                >
                  <div className="flex items-start gap-2 min-w-0">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <p>{error}</p>
                  </div>
                  {lastFailedMessage && (
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => void sendMessage(lastFailedMessage, true)}
                      className="m3-btn-tactile inline-flex items-center gap-1 px-2.5 py-1 rounded-[var(--radius-sm)] bg-[var(--surface-card)] border border-[var(--coral-border)] text-[var(--coral-ink)] font-bold whitespace-nowrap shrink-0 hover:bg-[var(--surface-canvas)] disabled:opacity-50"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Retry</span>
                    </button>
                  )}
                </div>
              )}

              <div ref={threadEndRef} />
            </div>

            {/* Quick suggestions */}
            {messages.length === 1 && !loading && (
              <div className="px-5 py-3 border-t border-[var(--border-hairline)] bg-[var(--surface-canvas)]">
                <p className="text-[11px] font-bold text-[var(--ink-muted)] mb-2">
                  Try asking Pip
                </p>
                <div className="flex flex-col gap-1.5">
                  {quickPrompts.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      disabled={loading}
                      onClick={() => void sendMessage(prompt)}
                      className="text-left text-xs font-semibold px-3.5 py-2.5 rounded-[var(--radius-md)] bg-[var(--surface-card)] border border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:border-[var(--accent-border)] hover:text-[var(--ink-primary)] transition-colors disabled:opacity-50"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendMessage();
              }}
              className="p-4 border-t border-[var(--border-hairline)] bg-[var(--surface-card)]"
            >
              <label htmlFor="tutor-input" className="sr-only">
                Ask Pip, the Neurio Python and Machine Learning tutor
              </label>
              <div className="flex items-end gap-2">
                <textarea
                  id="tutor-input"
                  ref={inputRef}
                  rows={2}
                  maxLength={2000}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask about Python, math intuition, or debugging…"
                  className="flex-1 resize-none rounded-[var(--radius-md)] border border-[var(--border-hairline)] bg-[var(--surface-canvas)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
                {loading ? (
                  <button
                    type="button"
                    onClick={cancelActiveRequest}
                    aria-label="Stop tutor response"
                    data-testid="tutor-stop-btn"
                    className="riso-btn riso-btn-ink inline-flex items-center justify-center h-11 px-4 rounded-[var(--radius-md)] bg-[var(--coral-primary)] text-[var(--ink-inverse)] hover:opacity-95 shrink-0"
                  >
                    <Square className="w-4 h-4 fill-current" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={!input.trim()}
                    aria-label="Send message"
                    className="riso-btn riso-btn-ink inline-flex items-center justify-center h-11 px-4 rounded-[var(--radius-md)] bg-[var(--accent-primary)] text-[var(--ink-inverse)] hover:bg-[var(--accent-hover)] disabled:opacity-45 disabled:cursor-not-allowed shrink-0"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                )}
              </div>
            </form>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
