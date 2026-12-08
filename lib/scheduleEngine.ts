import {
  LearnerGoal,
  LearningState,
  Milestone,
  ScheduledTask,
  StudyPreferences,
  TrackId,
} from './types';
import { LESSONS, TRACKS } from './curriculum';
import { getDueCards } from './spacedRepetition';

const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const GOAL_METADATA: Record<
  LearnerGoal,
  { label: string; summary: string; priorityTracks: TrackId[] }
> = {
  foundations: {
    label: 'Python Explorer',
    summary: 'Start from scratch with friendly Python basics, data arrays, and intuition.',
    priorityTracks: ['python-basics', 'data-handling', 'statistics', 'machine-learning'],
  },
  'data-science': {
    label: 'Data Storyteller',
    summary: 'Play with tables, clean messy data, spot patterns, and predict trends.',
    priorityTracks: ['data-handling', 'statistics', 'machine-learning', 'projects'],
  },
  'ml-engineer': {
    label: 'ML Builder',
    summary: 'Fit models, watch gradient descent learn live, and ship smart predictors.',
    priorityTracks: ['machine-learning', 'statistics', 'projects', 'deep-learning'],
  },
  'deep-learning': {
    label: 'Deep Learning Maker',
    summary: 'Explore neurons, nonlinear curves, and hands-on real-world AI projects.',
    priorityTracks: ['deep-learning', 'machine-learning', 'projects', 'statistics'],
  },
};

export function generateStudySchedule(
  preferences: StudyPreferences,
  completedLessonIds: string[],
  skillScores: Record<TrackId, number>,
  dueReviewCount: number
): ScheduledTask[] {
  const goalInfo = GOAL_METADATA[preferences.goal];
  const studyDays = Math.min(7, Math.max(2, preferences.studyDaysPerWeek));
  const dailyBudget = Math.min(120, Math.max(15, preferences.minutesPerDay));

  // Spread study days evenly across Mon-Sun
  const selectedDayIndices: number[] = [];
  for (let i = 0; i < studyDays; i += 1) {
    const idx = Math.floor((i * 7) / studyDays);
    if (!selectedDayIndices.includes(idx)) {
      selectedDayIndices.push(idx);
    }
  }

  // Detect whether learner has any assessed scores yet
  const hasAnyScore = Object.values(skillScores).some((v) => v > 0);

  // Rank candidate lessons: prioritize goal tracks first when fresh, or low-scoring gaps once assessed
  const incompleteLessons = LESSONS.filter((l) => !completedLessonIds.includes(l.id));
  const candidateLessons = (incompleteLessons.length > 0 ? incompleteLessons : LESSONS)
    .slice()
    .sort((a, b) => {
      if (hasAnyScore) {
        const scoreA = skillScores[a.trackId] ?? 50;
        const scoreB = skillScores[b.trackId] ?? 50;
        const aGap = scoreA > 0 && scoreA < 60 ? 0 : 1;
        const bGap = scoreB > 0 && scoreB < 60 ? 0 : 1;
        if (aGap !== bGap) return aGap - bGap;
      }

      const aGoalIdx = goalInfo.priorityTracks.indexOf(a.trackId);
      const bGoalIdx = goalInfo.priorityTracks.indexOf(b.trackId);
      const rankA = aGoalIdx === -1 ? 99 : aGoalIdx;
      const rankB = bGoalIdx === -1 ? 99 : bGoalIdx;
      if (rankA !== rankB) return rankA - rankB;

      return a.order - b.order;
    });

  const tasks: ScheduledTask[] = [];
  let lessonCursor = 0;

  selectedDayIndices.forEach((dayIndex, slotIdx) => {
    const dayLabel = DAY_NAMES[dayIndex];
    let remainingMinutes = dailyBudget;

    // Schedule spaced repetition review on days when cards are due (slot 0, 2, 4...)
    if (dueReviewCount > 0 && slotIdx % 2 === 0 && remainingMinutes >= 10) {
      const reviewMins = Math.min(10, Math.max(5, dueReviewCount * 2));
      const weakestTrack = TRACKS.slice().sort(
        (a, b) => (skillScores[a.id] ?? 0) - (skillScores[b.id] ?? 0)
      )[0];

      tasks.push({
        id: `sched-review-${dayIndex}`,
        dayIndex,
        dayLabel,
        title: `Memory Deck review (${dueReviewCount} ready)`,
        taskType: 'Review',
        trackId: weakestTrack.id,
        durationMinutes: reviewMins,
        reason: 'Quick playful recall so formulas stick effortlessly.',
      });
      remainingMinutes -= reviewMins;
    }

    // Schedule 1 or 2 lessons depending on daily time budget
    while (remainingMinutes >= 12 && lessonCursor < candidateLessons.length) {
      const lesson = candidateLessons[lessonCursor];
      const trackScore = skillScores[lesson.trackId] ?? 0;
      const duration = Math.min(lesson.durationMinutes, remainingMinutes);
      const isProject = lesson.trackId === 'projects';

      tasks.push({
        id: `sched-lesson-${dayIndex}-${lesson.id}`,
        dayIndex,
        dayLabel,
        title: lesson.title,
        taskType: isProject ? 'Project' : 'Lesson',
        trackId: lesson.trackId,
        lessonId: lesson.id,
        durationMinutes: duration,
        reason:
          hasAnyScore && trackScore > 0 && trackScore < 60
            ? `Boosts ${TRACKS.find((t) => t.id === lesson.trackId)?.shortTitle} (${trackScore}% mastery).`
            : `Core step on your ${goalInfo.label} path.`,
      });

      remainingMinutes -= duration;
      lessonCursor += 1;

      // Avoid cramming more than 2 lessons into a single day
      const dayLessons = tasks.filter(
        (t) => t.dayIndex === dayIndex && (t.taskType === 'Lesson' || t.taskType === 'Project')
      );
      if (dayLessons.length >= 2) break;
    }

    // Add a weekly skill checkpoint on the final study day of the week
    if (slotIdx === selectedDayIndices.length - 1 && remainingMinutes >= 8) {
      const weakestTrack = TRACKS.slice().sort(
        (a, b) => (skillScores[a.id] ?? 50) - (skillScores[b.id] ?? 50)
      )[0];
      tasks.push({
        id: `sched-assess-${dayIndex}`,
        dayIndex,
        dayLabel,
        title: 'Weekly Adaptive Skill Check',
        taskType: 'Assessment',
        trackId: weakestTrack.id,
        durationMinutes: 10,
        reason: 'Recalibrates skill gaps and updates next week’s plan.',
      });
    }
  });

  return tasks;
}

export function computeMilestones(state: LearningState, todayIso: string): Milestone[] {
  const completedCount = state.completedLessonIds.length;
  const exercisesCount = state.passedExerciseIds.length;
  const masteredTracks = TRACKS.filter((t) => (state.skillScores[t.id] ?? 0) >= 75).length;
  const dueCount = getDueCards(state.reviewCards, todayIso, state.skillScores).length;

  return [
    {
      id: 'ms-first-code',
      title: 'First Verified Script',
      description: 'Pass your first interactive Python coding exercise.',
      unlocked: exercisesCount >= 1,
      progressLabel: `${Math.min(exercisesCount, 1)}/1 exercise`,
    },
    {
      id: 'ms-foundation',
      title: 'Foundations Builder',
      description: 'Complete 4 lessons across Python, Data, or Statistics.',
      unlocked: completedCount >= 4,
      progressLabel: `${Math.min(completedCount, 4)}/4 lessons`,
    },
    {
      id: 'ms-streak',
      title: 'Consistent Learner',
      description: 'Maintain a 5-day active study streak.',
      unlocked: state.streakDays >= 5,
      progressLabel: `${Math.min(state.streakDays, 5)}/5 days`,
    },
    {
      id: 'ms-mastery',
      title: 'Multi-Domain Fluency',
      description: 'Reach 75%+ mastery across at least 3 curriculum tracks.',
      unlocked: masteredTracks >= 3,
      progressLabel: `${Math.min(masteredTracks, 3)}/3 tracks`,
    },
    {
      id: 'ms-review-zero',
      title: 'Clear Review Queue',
      description: 'Complete all due spaced-repetition cards for today.',
      unlocked: dueCount === 0,
      progressLabel: dueCount === 0 ? 'Queue clear' : `${dueCount} due today`,
    },
  ];
}
