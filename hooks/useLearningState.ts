'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  LearnerGoal,
  LearningState,
  ReviewQuality,
  StudyPreferences,
  TrackId,
} from '@/lib/types';
import {
  calculateNextReview,
  createInitialReviewCards,
  getTodayIso,
} from '@/lib/spacedRepetition';
import { evaluateAssessment } from '@/lib/assessmentEngine';
import { getLessonById } from '@/lib/curriculum';
import { playSoundCue } from '@/lib/sound';

const STORAGE_KEY = 'neurio_learning_state_v2';

export function createFreshState(): LearningState {
  const today = getTodayIso();
  return {
    completedLessonIds: [],
    passedExerciseIds: [],
    passedQuizIds: [],
    completedTaskIds: [],
    skillScores: {
      'python-basics': 0,
      'data-handling': 0,
      statistics: 0,
      'machine-learning': 0,
      'deep-learning': 0,
      projects: 0,
    },
    reviewCards: createInitialReviewCards(today),
    preferences: {
      goal: 'foundations',
      minutesPerDay: 20,
      studyDaysPerWeek: 4,
      targetWeeks: 6,
    },
    streakDays: 0,
    minutesStudied: 0,
    lastAssessmentDate: null,
    soundMuted: false,
    hasSelectedGoal: false,
    starterPlaygroundTried: false,
  };
}

export function useLearningState() {
  const [state, setState] = useState<LearningState>(() => createFreshState());
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<LearningState>;
          setState((prev) => ({
            ...prev,
            ...parsed,
            skillScores: { ...prev.skillScores, ...(parsed.skillScores ?? {}) },
            preferences: { ...prev.preferences, ...(parsed.preferences ?? {}) },
            reviewCards:
              Array.isArray(parsed.reviewCards) && parsed.reviewCards.length > 0
                ? parsed.reviewCards
                : prev.reviewCards,
          }));
        }
      } catch {
        // Ignore malformed storage and keep fresh defaults
      }
      setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state, hydrated]);

  const toggleSoundMuted = useCallback(() => {
    setState((prev) => {
      const nextMuted = !prev.soundMuted;
      if (!nextMuted) {
        playSoundCue('step', false);
      }
      return { ...prev, soundMuted: nextMuted };
    });
  }, []);

  const selectGoal = useCallback((goal: LearnerGoal) => {
    setState((prev) => {
      playSoundCue('pass', prev.soundMuted);
      return {
        ...prev,
        hasSelectedGoal: true,
        preferences: { ...prev.preferences, goal },
      };
    });
  }, []);

  const markStarterPlaygroundTried = useCallback(() => {
    setState((prev) => {
      if (prev.starterPlaygroundTried) return prev;
      playSoundCue('complete', prev.soundMuted);
      return {
        ...prev,
        starterPlaygroundTried: true,
        minutesStudied: prev.minutesStudied + 2,
        streakDays: Math.max(prev.streakDays, 1),
      };
    });
  }, []);

  const markExercisePassed = useCallback((lessonId: string) => {
    setState((prev) => {
      const lesson = getLessonById(lessonId);
      const alreadyPassed = prev.passedExerciseIds.includes(lessonId);
      const passedExerciseIds = alreadyPassed
        ? prev.passedExerciseIds
        : [...prev.passedExerciseIds, lessonId];
      const completedLessonIds = prev.completedLessonIds.includes(lessonId)
        ? prev.completedLessonIds
        : [...prev.completedLessonIds, lessonId];

      const nextScores = { ...prev.skillScores };
      if (lesson && !alreadyPassed) {
        nextScores[lesson.trackId] = Math.min(100, (nextScores[lesson.trackId] ?? 0) + 35);
      }

      playSoundCue(alreadyPassed ? 'pass' : 'complete', prev.soundMuted);

      return {
        ...prev,
        passedExerciseIds,
        completedLessonIds,
        skillScores: nextScores,
        minutesStudied: alreadyPassed
          ? prev.minutesStudied
          : prev.minutesStudied + (lesson?.durationMinutes ?? 15),
        streakDays: Math.max(prev.streakDays, 1),
      };
    });
  }, []);

  const markQuizPassed = useCallback((lessonId: string, scoreRatio: number) => {
    setState((prev) => {
      const lesson = getLessonById(lessonId);
      const already = prev.passedQuizIds.includes(lessonId);
      const passedQuizIds = already ? prev.passedQuizIds : [...prev.passedQuizIds, lessonId];
      const nextScores = { ...prev.skillScores };
      if (lesson && scoreRatio >= 0.5 && !already) {
        nextScores[lesson.trackId] = Math.min(
          100,
          (nextScores[lesson.trackId] ?? 0) + Math.round(scoreRatio * 20)
        );
      }
      playSoundCue(scoreRatio >= 0.5 ? 'pass' : 'step', prev.soundMuted);
      return {
        ...prev,
        passedQuizIds,
        skillScores: nextScores,
        streakDays: Math.max(prev.streakDays, 1),
      };
    });
  }, []);

  const rateReviewCard = useCallback((cardId: string, quality: ReviewQuality) => {
    const today = getTodayIso();
    setState((prev) => {
      const updatedCards = prev.reviewCards.map((card) =>
        card.id === cardId ? calculateNextReview(card, quality, today) : card
      );
      const targetCard = prev.reviewCards.find((c) => c.id === cardId);
      const nextScores = { ...prev.skillScores };
      if (targetCard && quality >= 3) {
        nextScores[targetCard.trackId] = Math.min(
          100,
          (nextScores[targetCard.trackId] ?? 0) + 6
        );
      }
      playSoundCue(quality === 1 ? 'error' : 'pass', prev.soundMuted);
      return {
        ...prev,
        reviewCards: updatedCards,
        skillScores: nextScores,
        minutesStudied: prev.minutesStudied + 2,
        streakDays: Math.max(prev.streakDays, 1),
      };
    });
  }, []);

  const submitAssessment = useCallback(
    (answers: Record<string, number>) => {
      const generatedReport = evaluateAssessment(
        answers,
        state.skillScores,
        state.completedLessonIds
      );
      playSoundCue('complete', state.soundMuted);
      setState((prev) => {
        const syncedReport = evaluateAssessment(
          answers,
          prev.skillScores,
          prev.completedLessonIds
        );
        return {
          ...prev,
          skillScores: syncedReport.domainScores,
          lastAssessmentDate: getTodayIso(),
          minutesStudied: prev.minutesStudied + 5,
          streakDays: Math.max(prev.streakDays, 1),
        };
      });
      return generatedReport;
    },
    [state.skillScores, state.completedLessonIds, state.soundMuted]
  );

  const updatePreferences = useCallback((partial: Partial<StudyPreferences>) => {
    setState((prev) => {
      playSoundCue('step', prev.soundMuted);
      return {
        ...prev,
        hasSelectedGoal: partial.goal ? true : prev.hasSelectedGoal,
        preferences: { ...prev.preferences, ...partial },
      };
    });
  }, []);

  const toggleScheduledTask = useCallback((taskId: string, durationMinutes: number) => {
    setState((prev) => {
      const exists = prev.completedTaskIds.includes(taskId);
      const completedTaskIds = exists
        ? prev.completedTaskIds.filter((id) => id !== taskId)
        : [...prev.completedTaskIds, taskId];
      playSoundCue(exists ? 'step' : 'pass', prev.soundMuted);
      return {
        ...prev,
        completedTaskIds,
        minutesStudied: Math.max(
          0,
          prev.minutesStudied + (exists ? -durationMinutes : durationMinutes)
        ),
        streakDays: exists ? prev.streakDays : Math.max(prev.streakDays, 1),
      };
    });
  }, []);

  const resetProgress = useCallback(() => {
    const fresh = createFreshState();
    setState(fresh);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    playSoundCue('step', false);
  }, []);

  const updateSkillScore = useCallback((trackId: TrackId, score: number) => {
    setState((prev) => ({
      ...prev,
      skillScores: { ...prev.skillScores, [trackId]: score },
    }));
  }, []);

  return {
    state,
    hydrated,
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
    updateSkillScore,
  };
}
