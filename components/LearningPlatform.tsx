'use client';

import React, { useState, useMemo } from 'react';
import { useLearningState } from '@/hooks/useLearningState';
import { LearningState } from '@/lib/types';
import { getLessonById, getTrackById, LESSONS, TRACKS } from '@/lib/curriculum';
import { getDueCards, getTodayIso } from '@/lib/spacedRepetition';
import { generateStudySchedule, GOAL_METADATA } from '@/lib/scheduleEngine';
import { SideNav, MainTab } from './SideNav';
import { DashboardView } from './DashboardView';
import { CurriculumView } from './CurriculumView';
import { LessonView } from './LessonView';
import { AssessmentView } from './AssessmentView';
import { ReviewView } from './ReviewView';
import { ScheduleView } from './ScheduleView';
import { TutorDrawer } from './TutorDrawer';
import { AnimatePresence, motion } from 'motion/react';

function getNextRecommendation(state: LearningState): { lessonId: string; reason: string } {
  const goalMeta = GOAL_METADATA[state.preferences.goal];
  for (const trackId of goalMeta.priorityTracks) {
    const trackScore = state.skillScores[trackId] ?? 0;
    const track = getTrackById(trackId);
    const incompleteInTrack = LESSONS.find(
      (l) => l.trackId === trackId && !state.completedLessonIds.includes(l.id)
    );
    if (incompleteInTrack && trackScore < 75) {
      return {
        lessonId: incompleteInTrack.id,
        reason:
          trackScore === 0
            ? `Recommended starting point for your ${goalMeta.label} journey.`
            : `Next up on your ${goalMeta.label} path (${track?.title ?? 'track'} at ${trackScore}% mastery).`,
      };
    }
  }

  const nextIncomplete = LESSONS.find((l) => !state.completedLessonIds.includes(l.id));
  if (nextIncomplete) {
    return {
      lessonId: nextIncomplete.id,
      reason: 'Next playful step along your Learning Map.',
    };
  }

  return {
    lessonId: LESSONS[LESSONS.length - 1].id,
    reason: 'Every lesson complete! Revisit interactive labs or polish your Memory Deck anytime.',
  };
}

export function LearningPlatform() {
  const {
    state,
    toggleSoundMuted,
    selectGoal,
    markStarterPlaygroundTried,
    markExercisePassed,
    markQuizPassed,
    rateReviewCard,
    submitAssessment,
    updatePreferences,
    toggleScheduledTask,
    resetProgress,
  } = useLearningState();

  const [activeTab, setActiveTab] = useState<MainTab>('dashboard');
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);
  const [tutorOpen, setTutorOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [editorCode, setEditorCode] = useState<string>('');

  const todayIso = getTodayIso();
  const dueCards = useMemo(
    () => getDueCards(state.reviewCards, todayIso, state.skillScores),
    [state.reviewCards, todayIso, state.skillScores]
  );

  const schedule = useMemo(
    () =>
      generateStudySchedule(
        state.preferences,
        state.completedLessonIds,
        state.skillScores,
        dueCards.length
      ),
    [state.preferences, state.completedLessonIds, state.skillScores, dueCards.length]
  );

  const recommendation = getNextRecommendation(state);

  const activeLesson = activeLessonId ? getLessonById(activeLessonId) : undefined;
  const activeTrack = activeLesson ? getTrackById(activeLesson.trackId) : undefined;

  const skillGapLabels = useMemo(
    () =>
      TRACKS.filter((t) => {
        const s = state.skillScores[t.id] ?? 0;
        return s > 0 && s < 60;
      }).map((t) => `${t.title} (${state.skillScores[t.id]}%)`),
    [state.skillScores]
  );

  const handleOpenLesson = (lessonId: string) => {
    setActiveLessonId(lessonId);
    setActiveTab('curriculum');
    setMobileMenuOpen(false);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleNavClick = (tab: MainTab) => {
    setActiveLessonId(null);
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[var(--surface-canvas)] text-[var(--ink-primary)]">
      {/* Persistent Left Side Menu Bar (desktop rail + mobile slide-over drawer) */}
      <SideNav
        activeTab={activeTab}
        dueReviewCount={dueCards.length}
        completedLessonsCount={state.completedLessonIds.length}
        totalLessonsCount={LESSONS.length}
        streakDays={state.streakDays}
        soundMuted={state.soundMuted}
        mobileOpen={mobileMenuOpen}
        onSelectTab={handleNavClick}
        onToggleSound={toggleSoundMuted}
        onOpenTutor={() => setTutorOpen(true)}
        onToggleMobile={setMobileMenuOpen}
      />

      {/* Main Content Canvas */}
      <main className="flex-1 min-w-0 px-4 sm:px-8 lg:px-10 py-6 sm:py-8">
        <div className="max-w-[1100px] mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeLesson ? `lesson-${activeLesson.id}` : activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
              {activeLesson ? (
                <LessonView
                  key={activeLesson.id}
                  lesson={activeLesson}
                  completedLessonIds={state.completedLessonIds}
                  passedExerciseIds={state.passedExerciseIds}
                  passedQuizIds={state.passedQuizIds}
                  onBackToCurriculum={() => setActiveLessonId(null)}
                  onSelectLesson={handleOpenLesson}
                  onExercisePass={markExercisePassed}
                  onQuizPass={markQuizPassed}
                  onCodeChange={setEditorCode}
                  onAskTutor={() => setTutorOpen(true)}
                />
              ) : activeTab === 'dashboard' ? (
                <DashboardView
                  state={state}
                  schedule={schedule}
                  recommendedLessonId={recommendation.lessonId}
                  recommendedReason={recommendation.reason}
                  onSelectGoal={selectGoal}
                  onMarkPlaygroundTried={markStarterPlaygroundTried}
                  onOpenLesson={handleOpenLesson}
                  onNavigateTab={(tab) => handleNavClick(tab)}
                  onToggleTask={toggleScheduledTask}
                />
              ) : activeTab === 'curriculum' ? (
                <CurriculumView state={state} onOpenLesson={handleOpenLesson} />
              ) : activeTab === 'assessments' ? (
                <AssessmentView
                  state={state}
                  onSubmitAssessment={submitAssessment}
                  onOpenLesson={handleOpenLesson}
                  onNavigateReview={() => handleNavClick('review')}
                />
              ) : activeTab === 'review' ? (
                <ReviewView
                  state={state}
                  onRateCard={rateReviewCard}
                  onOpenLesson={handleOpenLesson}
                />
              ) : (
                <ScheduleView
                  state={state}
                  schedule={schedule}
                  onUpdatePreferences={updatePreferences}
                  onToggleTask={toggleScheduledTask}
                  onOpenLesson={handleOpenLesson}
                  onNavigateTab={(tab) => handleNavClick(tab)}
                  onResetProgress={resetProgress}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* Context-Aware Multi-Turn Neurio Gemini Tutor Drawer */}
      <TutorDrawer
        open={tutorOpen}
        onClose={() => setTutorOpen(false)}
        lessonTitle={activeLesson?.title}
        trackTitle={activeTrack?.title}
        editorCode={activeLesson ? editorCode : undefined}
        skillGaps={skillGapLabels}
      />
    </div>
  );
}
