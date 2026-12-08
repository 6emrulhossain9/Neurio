'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { LESSONS, getTrackById } from '@/lib/curriculum';
import { MainTab } from './SideNav';
import {
  Search,
  Home,
  Compass,
  Sparkles,
  Layers,
  CalendarDays,
  MessageCircle,
  BookOpen,
  ArrowRight,
  CheckCircle2,
  X,
} from 'lucide-react';

interface CommandItem {
  id: string;
  label: string;
  subtitle: string;
  group: 'Navigate' | 'Lessons';
  completed?: boolean;
  icon: React.ReactNode;
  action: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  completedLessonIds: string[];
  onSelectTab: (tab: MainTab) => void;
  onOpenLesson: (lessonId: string) => void;
  onOpenTutor: () => void;
}

export function CommandPalette({
  open,
  onClose,
  completedLessonIds,
  onSelectTab,
  onOpenLesson,
  onOpenTutor,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const items: CommandItem[] = useMemo(() => {
    const navItems: CommandItem[] = [
      {
        id: 'nav-home',
        label: 'Home Welcome Hub',
        subtitle: 'Mascot, starter quest & mini ML playground',
        group: 'Navigate',
        icon: <Home className="w-4 h-4" />,
        action: () => onSelectTab('dashboard'),
      },
      {
        id: 'nav-map',
        label: 'Learning Map',
        subtitle: 'Browse all 6 worlds and 12 interactive lessons',
        group: 'Navigate',
        icon: <Compass className="w-4 h-4" />,
        action: () => onSelectTab('curriculum'),
      },
      {
        id: 'nav-skill',
        label: 'Skill Check',
        subtitle: 'Take a 3-minute diagnostic pulse',
        group: 'Navigate',
        icon: <Sparkles className="w-4 h-4" />,
        action: () => onSelectTab('assessments'),
      },
      {
        id: 'nav-review',
        label: 'Memory Deck',
        subtitle: 'Flip spaced-repetition recall cards',
        group: 'Navigate',
        icon: <Layers className="w-4 h-4" />,
        action: () => onSelectTab('review'),
      },
      {
        id: 'nav-plan',
        label: 'Study Plan',
        subtitle: 'Adjust your weekly pace and learning goal',
        group: 'Navigate',
        icon: <CalendarDays className="w-4 h-4" />,
        action: () => onSelectTab('schedule'),
      },
      {
        id: 'nav-tutor',
        label: 'Ask Neurio Tutor',
        subtitle: 'Chat with Pip about Python or ML intuition',
        group: 'Navigate',
        icon: <MessageCircle className="w-4 h-4" />,
        action: () => onOpenTutor(),
      },
    ];

    const lessonItems: CommandItem[] = LESSONS.map((lesson) => {
      const track = getTrackById(lesson.trackId);
      const completed = completedLessonIds.includes(lesson.id);
      return {
        id: `lesson-${lesson.id}`,
        label: `${lesson.order}. ${lesson.title}`,
        subtitle: `${track?.title ?? 'Lesson'} · ${lesson.durationMinutes} min · ${lesson.simulationTitle}`,
        group: 'Lessons',
        completed,
        icon: completed ? (
          <CheckCircle2 className="w-4 h-4 text-[var(--sage-primary)]" />
        ) : (
          <BookOpen className="w-4 h-4" />
        ),
        action: () => onOpenLesson(lesson.id),
      };
    });

    return [...navItems, ...lessonItems];
  }, [completedLessonIds, onOpenLesson, onOpenTutor, onSelectTab]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q)
    );
  }, [items, query]);

  const safeSelectedIndex = Math.min(selectedIndex, Math.max(0, filtered.length - 1));

  useEffect(() => {
    if (open) {
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 20);
      return () => clearTimeout(timer);
    }
  }, [open]);

  const handleClose = () => {
    setQuery('');
    setSelectedIndex(0);
    onClose();
  };

  const runSelected = (item?: CommandItem) => {
    if (!item) return;
    item.action();
    handleClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (filtered.length === 0 ? 0 : (prev + 1) % filtered.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) =>
        filtered.length === 0 ? 0 : (prev - 1 + filtered.length) % filtered.length
      );
    } else if (e.key === 'Enter') {
      e.preventDefault();
      runSelected(filtered[safeSelectedIndex]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      handleClose();
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4"
          onKeyDown={handleKeyDown}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            onClick={handleClose}
            className="fixed inset-0 bg-[#242834]/30"
            aria-hidden="true"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Quick Jump Command Palette"
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className="relative z-10 w-full max-w-xl riso-sheet overflow-hidden shadow-[6px_6px_0_#161922]"
          >
            {/* Search Input Header */}
            <div className="flex items-center gap-3 px-4 py-3.5 border-b-[1.5px] border-[var(--border-ink)] bg-[var(--surface-rail)]">
              <Search className="w-4 h-4 text-[var(--ink-muted)] shrink-0" />
              <label htmlFor="command-palette-input" className="sr-only">
                Jump to any lesson, lab, or screen
              </label>
              <input
                id="command-palette-input"
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSelectedIndex(0);
                }}
                placeholder="Jump to a lesson, interactive lab, or screen…"
                className="flex-1 bg-transparent text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close Quick Jump"
                className="inline-flex items-center justify-center w-7 h-7 rounded-[var(--radius-sm)] text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Results List */}
            <div className="max-h-[54vh] overflow-y-auto p-2 space-y-1">
              {filtered.length === 0 ? (
                <div className="px-4 py-8 text-center text-sm text-[var(--ink-secondary)]">
                  No matches for “{query}”. Try searching “regression”, “Python”, or “review”.
                </div>
              ) : (
                filtered.map((item, idx) => {
                  const isActive = idx === safeSelectedIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setSelectedIndex(idx)}
                      onClick={() => runSelected(item)}
                      className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-[var(--radius-md)] text-left transition-colors ${
                        isActive
                          ? 'bg-[var(--indigo-container)] text-[var(--indigo-ink)]'
                          : 'text-[var(--ink-primary)] hover:bg-[var(--surface-canvas)]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-8 h-8 rounded-[var(--radius-sm)] flex items-center justify-center shrink-0 ${
                            isActive
                              ? 'bg-[var(--surface-card)] text-[var(--accent-primary)]'
                              : 'bg-[var(--surface-canvas)] text-[var(--ink-secondary)]'
                          }`}
                        >
                          {item.icon}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-bold truncate">{item.label}</p>
                          <p className="text-xs text-[var(--ink-secondary)] truncate">
                            {item.subtitle}
                          </p>
                        </div>
                      </div>
                      <ArrowRight
                        className={`w-4 h-4 shrink-0 transition-transform ${
                          isActive
                            ? 'text-[var(--accent-primary)] translate-x-0.5'
                            : 'text-[var(--ink-muted)] opacity-50'
                        }`}
                      />
                    </button>
                  );
                })
              )}
            </div>

            {/* Keyboard Hint Footer */}
            <div className="px-4 py-2.5 border-t border-[var(--border-hairline)] bg-[var(--surface-canvas)] flex items-center justify-between text-[11px] text-[var(--ink-muted)]">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <kbd className="hairline-kbd">↑↓</kbd> Navigate
                </span>
                <span className="inline-flex items-center gap-1">
                  <kbd className="hairline-kbd">↵</kbd> Open
                </span>
                <span className="inline-flex items-center gap-1">
                  <kbd className="hairline-kbd">Esc</kbd> Close
                </span>
              </div>
              <span className="font-mono tabular-nums">{filtered.length} items</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
