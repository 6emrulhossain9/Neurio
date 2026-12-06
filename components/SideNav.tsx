'use client';

import React from 'react';
import Image from 'next/image';
import mascotAvatar from '@/src/assets/images/neurio_mascot_avatar_1796538886874.jpg';
import {
  Home,
  Compass,
  Sparkles,
  Layers,
  CalendarDays,
  Volume2,
  VolumeX,
  MessageCircle,
  Menu,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

export type MainTab = 'dashboard' | 'curriculum' | 'assessments' | 'review' | 'schedule';

interface SideNavProps {
  activeTab: MainTab;
  dueReviewCount: number;
  completedLessonsCount: number;
  totalLessonsCount: number;
  streakDays: number;
  soundMuted: boolean;
  mobileOpen: boolean;
  onSelectTab: (tab: MainTab) => void;
  onToggleSound: () => void;
  onOpenTutor: () => void;
  onToggleMobile: (open: boolean) => void;
}

const NAV_ITEMS: {
  id: MainTab;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'dashboard', label: 'Home', Icon: Home },
  { id: 'curriculum', label: 'Learning Map', Icon: Compass },
  { id: 'assessments', label: 'Skill Check', Icon: Sparkles },
  { id: 'review', label: 'Memory Deck', Icon: Layers },
  { id: 'schedule', label: 'Study Plan', Icon: CalendarDays },
];

export function SideNav({
  activeTab,
  dueReviewCount,
  completedLessonsCount,
  totalLessonsCount,
  streakDays,
  soundMuted,
  mobileOpen,
  onSelectTab,
  onToggleSound,
  onOpenTutor,
  onToggleMobile,
}: SideNavProps) {
  const completionPct = Math.round((completedLessonsCount / Math.max(1, totalLessonsCount)) * 100);

  const renderRailContent = (isMobile: boolean) => (
    <div className="flex flex-col h-full bg-[var(--surface-rail)] border-r border-[var(--border-hairline)] p-4">
      {/* Brand Crest */}
      <div className="flex items-center justify-between gap-2 px-2 pt-1 pb-5">
        <button
          type="button"
          onClick={() => {
            onSelectTab('dashboard');
            if (isMobile) onToggleMobile(false);
          }}
          className="flex items-center gap-3 text-left group"
        >
          <div className="w-11 h-11 rounded-full overflow-hidden border-2 border-[var(--surface-card)] shadow-[var(--shadow-subtle)] shrink-0 bg-[var(--surface-rail)] transition-transform duration-200 group-hover:scale-105">
            <Image
              src={mascotAvatar}
              alt="Neurio mascot"
              width={44}
              height={44}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <span className="block font-display text-2xl font-bold tracking-tight text-[var(--ink-primary)] leading-none">
              Neurio
            </span>
            <span className="block text-[11px] font-semibold text-[var(--sage-ink)] mt-0.5">
              Playful ML Studio
            </span>
          </div>
        </button>

        {isMobile && (
          <button
            type="button"
            onClick={() => onToggleMobile(false)}
            aria-label="Close navigation menu"
            className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[var(--surface-card)] border border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Primary Side Navigation Links with Material 3 Tonal Indicator */}
      <nav aria-label="Primary side navigation" className="space-y-1.5 flex-1">
        {NAV_ITEMS.map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                onSelectTab(id);
                if (isMobile) onToggleMobile(false);
              }}
              aria-current={active ? 'page' : undefined}
              className={`relative w-full flex items-center justify-between gap-3 px-4 py-3 rounded-2xl text-sm font-semibold transition-colors whitespace-nowrap ${
                active
                  ? 'text-[var(--indigo-ink)]'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-card)]/70'
              }`}
            >
              {active && (
                <motion.span
                  layoutId={isMobile ? 'activeMobilePill' : 'activeDesktopPill'}
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  className="absolute inset-0 rounded-2xl bg-[var(--indigo-container)] border border-[var(--accent-border)]"
                  aria-hidden="true"
                />
              )}
              <span className="relative z-10 flex items-center gap-3">
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
              </span>
              {id === 'review' && dueReviewCount > 0 && (
                <span className="relative z-10 font-mono text-xs font-semibold tabular-nums text-[var(--coral-ink)]">
                  {dueReviewCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Compact Journey Progress Meter */}
      <div className="my-4 p-3.5 rounded-2xl bg-[var(--surface-card)] border border-[var(--border-hairline)] shadow-[var(--shadow-subtle)] space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-[var(--ink-primary)]">Your Journey</span>
          <span
            data-testid="sidebar-progress-pct"
            className="font-mono font-semibold tabular-nums text-[var(--sage-ink)]"
          >
            {completionPct}%
          </span>
        </div>
        <div className="h-2 w-full rounded-full bg-[var(--surface-subtle)] overflow-hidden">
          <motion.div
            initial={false}
            animate={{ width: `${completionPct}%` }}
            transition={{ type: 'spring', stiffness: 220, damping: 24 }}
            className="h-full rounded-full bg-[var(--sage-primary)]"
          />
        </div>
        <p className="text-[11px] text-[var(--ink-muted)] tabular-nums">
          {completedLessonsCount === 0
            ? 'Fresh start · Ready for Lesson 1'
            : `${completedLessonsCount}/${totalLessonsCount} lessons · ${streakDays}d streak`}
        </p>
      </div>

      {/* Bottom Utility Dock: Sound Toggle + Ask Neurio Tutor FAB */}
      <div className="space-y-2.5 pt-2 border-t border-[var(--border-hairline)]">
        <button
          type="button"
          onClick={onToggleSound}
          aria-pressed={soundMuted}
          aria-label={soundMuted ? 'Unmute sound effects' : 'Mute sound effects'}
          className="m3-btn-tactile w-full flex items-center justify-between px-4 py-2.5 rounded-xl bg-[var(--surface-card)] border border-[var(--border-hairline)] text-xs font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
        >
          <span className="flex items-center gap-2.5">
            {soundMuted ? (
              <VolumeX className="w-4 h-4 text-[var(--ink-muted)]" />
            ) : (
              <Volume2 className="w-4 h-4 text-[var(--sage-primary)]" />
            )}
            <span>{soundMuted ? 'Sound Muted' : 'Sound Effects On'}</span>
          </span>
          <span className="text-[11px] font-mono text-[var(--ink-muted)]">
            {soundMuted ? 'OFF' : 'ON'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            onOpenTutor();
            if (isMobile) onToggleMobile(false);
          }}
          className="m3-btn-tactile w-full flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-[var(--accent-primary)] text-[var(--ink-inverse)] font-display text-sm font-semibold shadow-[var(--shadow-subtle)] hover:bg-[var(--accent-hover)] whitespace-nowrap"
        >
          <MessageCircle className="w-4 h-4" />
          <span>Ask Neurio Tutor</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Persistent Desktop Left Side Menu Bar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {renderRailContent(false)}
      </aside>

      {/* Compact Mobile Header Trigger (visible < lg) */}
      <header className="lg:hidden sticky top-0 z-30 h-14 px-4 bg-[var(--surface-rail)] border-b border-[var(--border-hairline)] flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onToggleMobile(true)}
            aria-label="Open side menu"
            className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[var(--surface-card)] border border-[var(--border-hairline)] text-[var(--ink-primary)]"
          >
            <Menu className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('dashboard')}
            className="font-display text-xl font-bold text-[var(--ink-primary)] whitespace-nowrap"
          >
            Neurio
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleSound}
            aria-pressed={soundMuted}
            aria-label={soundMuted ? 'Unmute sound effects' : 'Mute sound effects'}
            className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[var(--surface-card)] border border-[var(--border-hairline)] text-[var(--ink-secondary)]"
          >
            {soundMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-[var(--sage-primary)]" />}
          </button>
          <button
            type="button"
            onClick={onOpenTutor}
            className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl bg-[var(--accent-primary)] text-[var(--ink-inverse)] font-display text-xs font-semibold whitespace-nowrap"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Tutor</span>
          </button>
        </div>
      </header>

      {/* Mobile Slide-Out Side Menu Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => onToggleMobile(false)}
              className="lg:hidden fixed inset-0 z-40 bg-[#242834]/30"
              aria-hidden="true"
            />
            <motion.aside
              role="dialog"
              aria-label="Neurio navigation menu"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 32 }}
              className="lg:hidden fixed left-0 top-0 bottom-0 z-50 w-72 max-w-[85vw]"
            >
              {renderRailContent(true)}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
