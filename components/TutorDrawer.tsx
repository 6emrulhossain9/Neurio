'use client';

import React, { useState, useRef, useEffect } from 'react';
import Image from 'next/image';
import Markdown from 'react-markdown';
import { X, Send, RotateCcw, AlertCircle, Zap, BookOpen } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import mascotAvatar from '@/src/assets/images/risograph_pip_atelier_1796717078987.jpg';
import { HairlineSegmentedControl } from './HairlinePrimitives';

const TUTOR_MODE_OPTIONS = [
  { value: 'tutor', label: 'Full Tutor', icon: <BookOpen className="w-3.5 h-3.5" /> },
  { value: 'fast', label: 'Quick Hint', icon: <Zap className="w-3.5 h-3.5" /> },
] as const;

export interface TutorMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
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

  useEffect(() => {
    if (open) {
      inputRef.current?.focus();
    }
  }, [open]);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const sendMessage = async (textOverride?: string, isRetry = false) => {
    const content = (textOverride ?? input).trim();
    if (!content || loading) return;

    setError(null);
    setLastFailedMessage(null);

    const priorMessages = messages.filter((m) => m.id !== 'welcome');
    const historyForRequest =
      isRetry && priorMessages.length > 0 && priorMessages[priorMessages.length - 1].role === 'user'
        ? priorMessages.slice(0, -1)
        : priorMessages;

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
    setLoading(true);

    try {
      const res = await fetch('/api/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: content,
          history: historyForRequest.map((m) => ({ role: m.role, text: m.text })),
          mode,
          context: {
            lessonTitle,
            trackTitle,
            code: editorCode,
            skillGaps,
          },
        }),
      });

      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok || !data.reply) {
        setError(data.error ?? 'Could not reach Neurio Tutor right now. Please try again.');
        setLastFailedMessage(content);
        return;
      }

      msgCounterRef.current += 1;
      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${msgCounterRef.current}`,
          role: 'assistant',
          text: data.reply as string,
        },
      ]);
    } catch {
      setError('Network hiccup while reaching Neurio Tutor. Please try again.');
      setLastFailedMessage(content);
    } finally {
      setLoading(false);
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
                      <div className="tutor-markdown">
                        <Markdown>{msg.text}</Markdown>
                      </div>
                    ) : (
                      <p className="whitespace-pre-wrap">{msg.text}</p>
                    )}
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex flex-col items-start">
                  <span className="text-[11px] font-bold text-[var(--ink-muted)] mb-1">
                    Pip · Neurio Tutor
                  </span>
                  <div className="rounded-[var(--radius-md)] px-4 py-3 text-sm bg-[var(--surface-canvas)] border border-[var(--border-hairline)] text-[var(--ink-secondary)]">
                    Thinking through a clear example…
                  </div>
                </div>
              )}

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
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask about Python, math intuition, or debugging…"
                  className="flex-1 resize-none rounded-[var(--radius-md)] border border-[var(--border-hairline)] bg-[var(--surface-canvas)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={loading || !input.trim()}
                  aria-label="Send message"
                  className="riso-btn riso-btn-ink inline-flex items-center justify-center h-11 px-4 rounded-[var(--radius-md)] bg-[var(--accent-primary)] text-[var(--ink-inverse)] hover:bg-[var(--accent-hover)] disabled:opacity-45 disabled:cursor-not-allowed shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </form>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
