'use client';

import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { LearningState, ReviewQuality } from '@/lib/types';
import { getDueCards, getTodayIso, previewIntervals } from '@/lib/spacedRepetition';
import { getTrackById } from '@/lib/curriculum';
import { TRACK_THEMES } from '@/lib/trackTheme';
import { playSoundCue } from '@/lib/sound';
import {
  HairlineSpringNumber,
  HairlineCheckDraw,
} from './HairlinePrimitives';
import { Eye, CheckCircle2, ArrowRight, Sparkles, RotateCw } from 'lucide-react';
import { InlineCodeText } from './InlineCodeText';

interface ReviewViewProps {
  state: LearningState;
  onRateCard: (cardId: string, quality: ReviewQuality) => void;
  onOpenLesson: (lessonId: string) => void;
}

export function ReviewView({ state, onRateCard, onOpenLesson }: ReviewViewProps) {
  const todayIso = getTodayIso();
  const dueCards = getDueCards(state.reviewCards, todayIso, state.skillScores);
  const [practiceAllMode, setPracticeAllMode] = useState(false);
  const [practiceIdx, setPracticeIdx] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [reviewedCount, setReviewedCount] = useState(0);

  const hasAnyCards = state.reviewCards.length > 0;
  const activeCard =
    practiceAllMode && hasAnyCards
      ? state.reviewCards[practiceIdx % state.reviewCards.length]
      : dueCards[0];
  const activeCardId = activeCard?.id ?? null;

  const handleFlip = () => {
    if (!activeCardId) return;
    playSoundCue('flip', state.soundMuted);
    setRevealed((prev) => !prev);
  };

  const handleRate = (quality: ReviewQuality) => {
    if (!activeCardId) return;
    onRateCard(activeCardId, quality);
    setRevealed(false);
    setReviewedCount((c) => c + 1);
    if (practiceAllMode && state.reviewCards.length > 0) {
      setPracticeIdx((i) => (i + 1) % state.reviewCards.length);
    }
  };

  // Keyboard flow: Space to flip, 1-4 to rate when revealed
  useEffect(() => {
    if (!activeCardId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable ||
          document.querySelector('[role="dialog"]'))
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        playSoundCue('flip', state.soundMuted);
        setRevealed((prev) => !prev);
      } else if (revealed) {
        let quality: ReviewQuality | null = null;
        if (e.key === '1') quality = 1;
        else if (e.key === '2') quality = 2;
        else if (e.key === '3') quality = 3;
        else if (e.key === '4') quality = 4;
        if (quality !== null) {
          e.preventDefault();
          onRateCard(activeCardId, quality);
          setRevealed(false);
          setReviewedCount((c) => c + 1);
          if (practiceAllMode && state.reviewCards.length > 0) {
            setPracticeIdx((i) => (i + 1) % state.reviewCards.length);
          }
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeCardId, revealed, state.soundMuted, onRateCard, practiceAllMode, state.reviewCards.length]);

  const intervals = activeCard ? previewIntervals(activeCard, todayIso) : null;
  const activeTheme = activeCard ? TRACK_THEMES[activeCard.trackId] : null;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b-[1.5px] border-[var(--border-ink)]">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-[var(--ink-secondary)]">
            <span className="font-mono font-bold text-[var(--sand-ink)]">Spaced Repetition</span>
            <span aria-hidden="true"> · </span>
            <span>SM-2 Recall Index Deck</span>
          </p>
          <h1 className="text-3xl sm:text-4xl font-display font-extrabold tracking-tight text-[var(--ink-primary)]">
            Memory Deck
          </h1>
          <p className="text-[15px] text-[var(--ink-secondary)] max-w-[62ch]">
            Flip index cards in 2 minutes a day so Python and ML concepts stick effortlessly. Press{' '}
            <kbd className="hairline-kbd">Space</kbd> to flip and{' '}
            <kbd className="hairline-kbd">1</kbd>–<kbd className="hairline-kbd">4</kbd> to rate.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-mono font-bold tabular-nums shrink-0">
          <span data-testid="review-due-count" className="text-[var(--coral-ink)]">
            Due today: <HairlineSpringNumber value={dueCards.length} />
          </span>
          <span aria-hidden="true" className="text-[var(--ink-muted)]">/</span>
          <span className="text-[var(--sage-ink)]">
            Reviewed now: <HairlineSpringNumber value={reviewedCount} />
          </span>
        </div>
      </div>

      {!activeCard ? (
        <div className="max-w-2xl riso-sheet p-8 bg-[var(--sage-container)] space-y-4">
          <div className="flex items-center gap-2.5 text-[var(--sage-ink)]">
            <span className="text-[var(--sage-primary)]">
              <HairlineCheckDraw className="w-6 h-6" />
            </span>
            <h2 className="text-2xl font-display font-extrabold text-[var(--ink-primary)]">
              Deck clear for today!
            </h2>
          </div>
          <p className="text-sm text-[var(--ink-secondary)] max-w-[58ch]">
            Every due card is scheduled right when your brain will need a quick nudge. Want an extra studio round right now?
          </p>
          {hasAnyCards && (
            <button
              type="button"
              onClick={() => {
                setPracticeAllMode(true);
                setPracticeIdx(0);
                setRevealed(false);
              }}
              className="riso-btn riso-btn-ink px-5 py-2.5 text-sm font-display font-bold rounded-[var(--radius-md)] bg-[var(--accent-primary)] text-[var(--ink-inverse)] hover:bg-[var(--accent-hover)] min-h-[44px]"
            >
              Practice Full Deck ({state.reviewCards.length} cards)
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Physical Stacked Risograph Index Card Stage */}
          <div className="lg:col-span-8 relative pb-3 pr-2">
            {/* Subtle physical deck stack layers underneath */}
            <div
              aria-hidden="true"
              className="absolute inset-x-3 top-3 bottom-0 rounded-[var(--radius-lg)] bg-[var(--surface-rail)] border-[1.5px] border-[var(--border-ink)] translate-x-1.5"
            />
            <div
              aria-hidden="true"
              className="absolute inset-x-1.5 top-1.5 bottom-1.5 rounded-[var(--radius-lg)] bg-[var(--sand-container)]/60 border-[1.5px] border-[var(--border-ink)] translate-x-0.5"
            />

            <AnimatePresence mode="wait">
              <motion.section
                key={activeCard.id}
                initial={{ opacity: 0, y: 10, scale: 0.99 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.99 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                aria-label="Active review flashcard"
                className="relative z-10 perspective-1000"
              >
                <motion.div
                  animate={{ rotateX: revealed ? 360 : 0 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 24 }}
                  className="riso-sheet overflow-hidden"
                >
                  <div
                    className="px-6 py-4 border-b-[1.5px] border-[var(--border-ink)] flex flex-wrap items-center justify-between gap-3"
                    style={{ backgroundColor: activeTheme?.surfaceBg }}
                  >
                    <div className="flex flex-wrap items-center gap-2 text-xs font-bold tabular-nums">
                      <span style={{ color: activeTheme?.inkColor }}>
                        {getTrackById(activeCard.trackId)?.title}
                      </span>
                      <span aria-hidden="true" className="text-[var(--ink-muted)]">·</span>
                      <span className="text-[var(--ink-secondary)]">
                        {activeCard.repetitions === 0
                          ? 'Fresh card'
                          : `${activeCard.repetitions} review${activeCard.repetitions === 1 ? '' : 's'}`}
                      </span>
                      <span aria-hidden="true" className="text-[var(--ink-muted)]">·</span>
                      <span className="font-mono text-[var(--ink-secondary)]">
                        Ease {activeCard.easeFactor.toFixed(2)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleFlip}
                        aria-label={revealed ? 'Flip back to prompt' : 'Flip card to reveal answer'}
                        className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-[var(--radius-sm)] bg-[var(--surface-card)] border border-[var(--border-ink)] text-[var(--ink-primary)] hover:bg-[var(--surface-canvas)]"
                      >
                        <RotateCw className="w-3.5 h-3.5" />
                        <span>{revealed ? 'Hide' : 'Flip'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenLesson(activeCard.lessonId)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[var(--accent-primary)] hover:underline whitespace-nowrap"
                      >
                        <span>Open lesson</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="p-6 sm:p-8 space-y-6 bg-[var(--surface-card)]">
                    <div className="space-y-4">
                      <p className="font-mono text-xs font-bold text-[var(--ink-muted)]">
                        Recall Prompt
                      </p>
                      <h2
                        data-testid="review-card-prompt"
                        className="text-2xl sm:text-[1.65rem] font-display font-extrabold text-[var(--ink-primary)] leading-snug"
                      >
                        <InlineCodeText text={activeCard.prompt} />
                      </h2>

                      {activeCard.codeSnippet && (
                        <pre className="rounded-[var(--radius-md)] bg-[var(--surface-code)] text-[var(--ink-inverse)] border-[1.5px] border-[var(--border-ink)] p-4 text-xs font-mono overflow-x-auto leading-relaxed">
                          <code>{activeCard.codeSnippet}</code>
                        </pre>
                      )}
                    </div>

                    {!revealed ? (
                      <div className="pt-2">
                        <button
                          type="button"
                          onClick={handleFlip}
                          className="riso-btn riso-btn-ink inline-flex items-center gap-2.5 px-6 py-3 text-sm font-display font-bold rounded-[var(--radius-md)] bg-[var(--accent-primary)] text-[var(--ink-inverse)] hover:bg-[var(--accent-hover)] min-h-[48px]"
                        >
                          <Eye className="w-4 h-4" />
                          <span>Flip to Reveal Answer</span>
                          <kbd className="ml-1 px-1.5 py-0.5 text-[10px] font-mono rounded bg-white/20 text-white">
                            Space
                          </kbd>
                        </button>
                      </div>
                    ) : (
                      <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                        className="space-y-6 pt-5 border-t-[1.5px] border-[var(--border-ink)]"
                      >
                        <div className="p-5 rounded-[var(--radius-md)] riso-dot-grid border-[1.5px] border-[var(--border-ink)] space-y-2">
                          <p className="text-xs font-mono font-bold text-[var(--sage-ink)] flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Verified Answer</span>
                          </p>
                          <p className="text-[15px] leading-relaxed text-[var(--ink-primary)] max-w-[65ch]">
                            <InlineCodeText text={activeCard.answer} />
                          </p>
                        </div>

                        {intervals && (
                          <div className="space-y-2.5">
                            <p className="text-xs font-bold text-[var(--ink-muted)]">
                              How did that feel? (Press 1–4 or tap)
                            </p>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                              {(
                                [
                                  {
                                    q: 1 as ReviewQuality,
                                    keyNum: '1',
                                    label: 'Again',
                                    sub: intervals[1],
                                    styleClass:
                                      'bg-[var(--coral-container)] text-[var(--coral-ink)]',
                                  },
                                  {
                                    q: 2 as ReviewQuality,
                                    keyNum: '2',
                                    label: 'Hard',
                                    sub: intervals[2],
                                    styleClass:
                                      'bg-[var(--sand-container)] text-[var(--sand-ink)]',
                                  },
                                  {
                                    q: 3 as ReviewQuality,
                                    keyNum: '3',
                                    label: 'Good',
                                    sub: intervals[3],
                                    styleClass:
                                      'bg-[var(--indigo-container)] text-[var(--indigo-ink)]',
                                  },
                                  {
                                    q: 4 as ReviewQuality,
                                    keyNum: '4',
                                    label: 'Easy',
                                    sub: intervals[4],
                                    styleClass:
                                      'bg-[var(--sage-container)] text-[var(--sage-ink)]',
                                  },
                                ] as const
                              ).map((btn) => (
                                <button
                                  key={btn.q}
                                  type="button"
                                  onClick={() => handleRate(btn.q)}
                                  className={`riso-btn riso-btn-ink relative px-3 py-3 rounded-[var(--radius-md)] text-center min-h-[62px] ${btn.styleClass}`}
                                >
                                  <kbd className="hairline-kbd absolute top-1.5 right-1.5">
                                    {btn.keyNum}
                                  </kbd>
                                  <span className="block text-sm font-display font-extrabold text-[var(--ink-primary)]">
                                    {btn.label}
                                  </span>
                                  <span className="block text-[11px] font-mono font-bold opacity-85 mt-0.5 tabular-nums">
                                    {btn.sub}
                                  </span>
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </motion.div>
                    )}
                  </div>
                </motion.div>
              </motion.section>
            </AnimatePresence>
          </div>

          {/* Clean Deck Register Sidebar (Zero Raw Backticks) */}
          <aside className="lg:col-span-4 riso-sheet p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border-hairline)]">
              <h3 className="text-base font-display font-extrabold text-[var(--ink-primary)]">
                Deck Register
              </h3>
              <span className="text-xs font-mono font-bold text-[var(--ink-muted)] tabular-nums">
                {state.reviewCards.length} cards
              </span>
            </div>
            <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
              Cards from your newest or trickiest worlds automatically float to the top of your queue.
            </p>
            <ul className="divide-y divide-[var(--border-hairline)] max-h-[380px] overflow-y-auto pr-1 pb-2">
              {state.reviewCards.map((c) => {
                const isDue = c.dueDateIso <= todayIso;
                return (
                  <li
                    key={c.id}
                    className="py-2.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="text-[var(--ink-primary)] font-semibold truncate">
                      {getTrackById(c.trackId)?.shortTitle}: {c.prompt.replace(/`/g, '')}
                    </span>
                    <span
                      className={`font-mono tabular-nums shrink-0 font-bold ${
                        isDue ? 'text-[var(--coral-ink)]' : 'text-[var(--sage-ink)]'
                      }`}
                    >
                      {isDue ? (
                        'Due'
                      ) : (
                        <span className="inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{c.dueDateIso.slice(5)}</span>
                        </span>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          </aside>
        </div>
      )}
    </div>
  );
}
