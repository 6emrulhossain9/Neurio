'use client';

import React from 'react';
import Image from 'next/image';
import pipAvatar from '@/src/assets/images/risograph_pip_atelier_1796717078987.jpg';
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
  Search,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { HairlineProgressRing, HairlineSpringNumber } from './HairlinePrimitives';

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
  onOpenPalette: () => void;
  onToggleMobile: (open: boolean) => void;
}

const NAV_ITEMS: {
  id: MainTab;
  label: string;
  num: string;
  Icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'dashboard', label: 'Home', num: '01', Icon: Home },
  { id: 'curriculum', label: 'Learning Map', num: '02', Icon: Compass },
  { id: 'assessments', label: 'Skill Check', num: '03', Icon: Sparkles },
  { id: 'review', label: 'Memory Deck', num: '04', Icon: Layers },
  { id: 'schedule', label: 'Study Plan', num: '05', Icon: CalendarDays },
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
  onOpenPalette,
  onToggleMobile,
}: SideNavProps) {
  const completionPct = Math.round((completedLessonsCount / Math.max(1, totalLessonsCount)) * 100);

  const renderRailContent = (isMobile: boolean) => (
    <div className="flex flex-col h-full bg-[var(--surface-rail)] border-r-[1.5px] border-[var(--border-ink)] p-4">
      {/* Stamped Risograph Brand Crest */}
      <div className="flex items-center justify-between gap-2 pb-4 border-b border-[var(--border-hairline)]">
        <button
          type="button"
          onClick={() => {
            onSelectTab('dashboard');
            if (isMobile) onToggleMobile(false);
          }}
          className="flex items-center gap-3 text-left group min-w-0"
        >
          <div className="w-11 h-11 rounded-full overflow-hidden border-[1.5px] border-[var(--border-ink)] shadow-[2px_2px_0_#161922] shrink-0 bg-[var(--surface-canvas)] transition-transform duration-150 group-hover:-rotate-6">
            <Image
              src={pipAvatar}
              alt="Neurio mascot emblem"
              width={44}
              height={44}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-[28%_68%] scale-[2.2]"
            />
          </div>
          <div className="min-w-0">
            <span className="block font-display text-2xl font-extrabold tracking-tight text-[var(--ink-primary)] leading-none">
              Neurio
            </span>
            <span className="block text-[11px] font-semibold text-[var(--ink-secondary)] mt-1 truncate">
              Interactive ML Atelier
            </span>
          </div>
        </button>

        {isMobile && (
          <button
            type="button"
            onClick={() => onToggleMobile(false)}
            aria-label="Close navigation menu"
            className="inline-flex items-center justify-center w-10 h-10 rounded-[var(--radius-md)] bg-[var(--surface-card)] border-[1.5px] border-[var(--border-ink)] text-[var(--ink-primary)] shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Mechanical Quick Jump Index Bar */}
      <button
        type="button"
        onClick={() => {
          onOpenPalette();
          if (isMobile) onToggleMobile(false);
        }}
        className="riso-btn my-4 w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-[var(--radius-md)] bg-[var(--surface-card)] border-[1.5px] border-[var(--border-ink)] shadow-[2px_2px_0_rgba(22,25,34,0.12)] text-xs font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:-translate-y-0.5 min-h-[42px]"
      >
        <span className="inline-flex items-center gap-2 whitespace-nowrap">
          <Search className="w-3.5 h-3.5 text-[var(--ink-primary)] shrink-0" />
          <span>Quick Jump…</span>
        </span>
        <kbd className="hairline-kbd shrink-0">⌘K</kbd>
      </button>

      {/* Primary Studio Navigation Rail */}
      <nav aria-label="Primary side navigation" className="space-y-1.5 flex-1">
        {NAV_ITEMS.map(({ id, label, num, Icon }) => {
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
              className={`relative w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-[var(--radius-md)] text-sm font-semibold transition-colors whitespace-nowrap min-h-[44px] ${
                active
                  ? 'text-[var(--ink-primary)]'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-card)]/60'
              }`}
            >
              {active && (
                <motion.span
                  layoutId={isMobile ? 'activeMobilePlate' : 'activeDesktopPlate'}
                  transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                  className="absolute inset-0 rounded-[var(--radius-md)] bg-[var(--surface-card)] border-[1.5px] border-[var(--border-ink)] shadow-[2.5px_2.5px_0_#161922]"
                  aria-hidden="true"
                />
              )}
              <span className="relative z-10 flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    active ? 'text-[var(--accent-primary)]' : 'text-[var(--ink-muted)]'
                  }`}
                />
                <span className="truncate">{label}</span>
              </span>
              <span className="relative z-10 flex items-center gap-2 shrink-0">
                {id === 'review' && dueReviewCount > 0 ? (
                  <span className="font-mono text-xs font-bold tabular-nums text-[var(--coral-ink)]">
                    {dueReviewCount}
                  </span>
                ) : (
                  <span className="font-mono text-[10px] font-semibold tabular-nums text-[var(--ink-muted)]">
                    {num}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Studio Journey Gauge */}
      <div className="my-4 p-3.5 rounded-[var(--radius-md)] bg-[var(--surface-card)] border-[1.5px] border-[var(--border-ink)] shadow-[2px_2px_0_rgba(22,25,34,0.1)] flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-bold text-[var(--ink-primary)]">Your Journey</p>
          <p className="text-[11px] font-medium text-[var(--ink-secondary)] mt-0.5 tabular-nums truncate">
            {completedLessonsCount === 0
              ? 'Fresh start · Lesson 01'
              : `${completedLessonsCount}/${totalLessonsCount} done · ${streakDays}d streak`}
          </p>
        </div>
        <div className="relative flex items-center justify-center shrink-0">
          <HairlineProgressRing
            percent={completionPct}
            size={44}
            strokeWidth={4}
            color="var(--sage-primary)"
            trackColor="var(--surface-subtle)"
          />
          <HairlineSpringNumber
            value={completionPct}
            suffix="%"
            data-testid="sidebar-progress-pct"
            className="absolute text-[10px] font-mono font-bold text-[var(--ink-primary)]"
          />
        </div>
      </div>

      {/* Tactile Bottom Controls: Audio Switch + Ask Neurio Tutor */}
      <div className="space-y-2.5 pt-3 border-t border-[var(--border-hairline)]">
        <button
          type="button"
          onClick={onToggleSound}
          aria-pressed={soundMuted}
          aria-label={soundMuted ? 'Unmute sound effects' : 'Mute sound effects'}
          className="riso-btn w-full flex items-center justify-between px-3.5 py-2.5 rounded-[var(--radius-md)] bg-[var(--surface-card)] border-[1.5px] border-[var(--border-ink)] text-xs font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] min-h-[42px]"
        >
          <span className="flex items-center gap-2 whitespace-nowrap">
            {soundMuted ? (
              <VolumeX className="w-4 h-4 text-[var(--ink-muted)]" />
            ) : (
              <Volume2 className="w-4 h-4 text-[var(--sage-primary)]" />
            )}
            <span>{soundMuted ? 'Sound Muted' : 'Studio Audio'}</span>
          </span>
          <span className="font-mono text-[11px] font-bold text-[var(--ink-primary)]">
            {soundMuted ? 'OFF' : 'ON'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            onOpenTutor();
            if (isMobile) onToggleMobile(false);
          }}
          className="riso-btn riso-btn-ink w-full flex items-center justify-center gap-2 px-4 py-3 rounded-[var(--radius-md)] bg-[var(--accent-primary)] text-[var(--ink-inverse)] font-display text-sm font-bold hover:bg-[var(--accent-hover)] whitespace-nowrap min-h-[46px]"
        >
          <MessageCircle className="w-4 h-4 shrink-0" />
          <span>Ask Neurio Tutor</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Persistent Desktop Left Studio Spine */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {renderRailContent(false)}
      </aside>

      {/* Compact Mobile Header (<= 10% viewport height) */}
      <header className="lg:hidden sticky top-0 z-30 h-14 px-4 bg-[var(--surface-rail)] border-b-[1.5px] border-[var(--border-ink)] flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onToggleMobile(true)}
            aria-label="Open side menu"
            className="inline-flex items-center justify-center w-10 h-10 rounded-[var(--radius-md)] bg-[var(--surface-card)] border-[1.5px] border-[var(--border-ink)] text-[var(--ink-primary)]"
          >
            <Menu className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('dashboard')}
            className="font-display text-xl font-extrabold tracking-tight text-[var(--ink-primary)] whitespace-nowrap"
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
            className="inline-flex items-center justify-center w-10 h-10 rounded-[var(--radius-md)] bg-[var(--surface-card)] border-[1.5px] border-[var(--border-ink)] text-[var(--ink-secondary)]"
          >
            {soundMuted ? (
              <VolumeX className="w-4 h-4" />
            ) : (
              <Volume2 className="w-4 h-4 text-[var(--sage-primary)]" />
            )}
          </button>
          <button
            type="button"
            onClick={onOpenTutor}
            className="riso-btn riso-btn-ink inline-flex items-center gap-1.5 h-10 px-3.5 rounded-[var(--radius-md)] bg-[var(--accent-primary)] text-[var(--ink-inverse)] font-display text-xs font-bold whitespace-nowrap"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Tutor</span>
          </button>
        </div>
      </header>

      {/* Mobile Slide-Out Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => onToggleMobile(false)}
              className="lg:hidden fixed inset-0 z-40 bg-[#161922]/35"
              aria-hidden="true"
            />
            <motion.aside
              role="dialog"
              aria-label="Neurio navigation menu"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 380, damping: 32 }}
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
