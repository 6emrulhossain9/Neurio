import {
  LearnerGoal,
  LearningState,
  ReviewCard,
  TrackId,
} from './types';

const VALID_TRACK_IDS: TrackId[] = [
  'python-basics',
  'data-handling',
  'statistics',
  'machine-learning',
  'deep-learning',
  'projects',
];

const VALID_GOALS = new Set<LearnerGoal>([
  'foundations',
  'data-science',
  'ml-engineer',
  'deep-learning',
]);
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, value));
}

function sanitizeStringArray(value: unknown, maxLen = 200): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of value) {
    if (typeof item === 'string') {
      const cleaned = item.trim().slice(0, 120);
      if (cleaned && !seen.has(cleaned)) {
        seen.add(cleaned);
        out.push(cleaned);
        if (out.length >= maxLen) break;
      }
    }
  }
  return out;
}

function sanitizeReviewCards(rawCards: unknown, fallbackCards: ReviewCard[]): ReviewCard[] {
  if (!Array.isArray(rawCards) || rawCards.length === 0) return fallbackCards;

  const byId = new Map<string, ReviewCard>();
  for (const raw of rawCards) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
    const item = raw as Record<string, unknown>;
    if (typeof item.id !== 'string' || !item.id.trim()) continue;
    byId.set(item.id, item as unknown as ReviewCard);
  }

  return fallbackCards.map((base) => {
    const saved = byId.get(base.id);
    if (!saved) return base;
    const dueDateIso =
      typeof saved.dueDateIso === 'string' && ISO_DATE_RE.test(saved.dueDateIso)
        ? saved.dueDateIso
        : base.dueDateIso;
    return {
      ...base,
      intervalDays: Math.round(clampNumber(saved.intervalDays, 0, 3650, base.intervalDays)),
      repetitions: Math.round(clampNumber(saved.repetitions, 0, 1000, base.repetitions)),
      easeFactor: clampNumber(saved.easeFactor, 1.3, 4.0, base.easeFactor),
      lapses: Math.round(clampNumber(saved.lapses, 0, 1000, base.lapses)),
      dueDateIso,
    };
  });
}

export function sanitizePersistedState(
  raw: unknown,
  fallback: LearningState
): LearningState {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return fallback;
  }

  const obj = raw as Record<string, unknown>;

  const skillScores = { ...fallback.skillScores };
  if (obj.skillScores && typeof obj.skillScores === 'object' && !Array.isArray(obj.skillScores)) {
    const rawScores = obj.skillScores as Record<string, unknown>;
    for (const trackId of VALID_TRACK_IDS) {
      skillScores[trackId] = Math.round(
        clampNumber(rawScores[trackId], 0, 100, fallback.skillScores[trackId])
      );
    }
  }

  const rawPrefs =
    obj.preferences && typeof obj.preferences === 'object' && !Array.isArray(obj.preferences)
      ? (obj.preferences as Record<string, unknown>)
      : {};

  const goal =
    typeof rawPrefs.goal === 'string' && VALID_GOALS.has(rawPrefs.goal as LearnerGoal)
      ? (rawPrefs.goal as LearnerGoal)
      : fallback.preferences.goal;

  const preferences = {
    goal,
    minutesPerDay: Math.round(
      clampNumber(rawPrefs.minutesPerDay, 10, 180, fallback.preferences.minutesPerDay)
    ),
    studyDaysPerWeek: Math.round(
      clampNumber(rawPrefs.studyDaysPerWeek, 1, 7, fallback.preferences.studyDaysPerWeek)
    ),
    targetWeeks: Math.round(
      clampNumber(rawPrefs.targetWeeks, 1, 52, fallback.preferences.targetWeeks)
    ),
  };

  const lastAssessmentDate =
    typeof obj.lastAssessmentDate === 'string' && ISO_DATE_RE.test(obj.lastAssessmentDate)
      ? obj.lastAssessmentDate
      : null;

  return {
    completedLessonIds: sanitizeStringArray(obj.completedLessonIds),
    passedExerciseIds: sanitizeStringArray(obj.passedExerciseIds),
    passedQuizIds: sanitizeStringArray(obj.passedQuizIds),
    completedTaskIds: sanitizeStringArray(obj.completedTaskIds),
    skillScores,
    reviewCards: sanitizeReviewCards(obj.reviewCards, fallback.reviewCards),
    preferences,
    streakDays: Math.round(clampNumber(obj.streakDays, 0, 3650, fallback.streakDays)),
    minutesStudied: Math.round(clampNumber(obj.minutesStudied, 0, 100_000, fallback.minutesStudied)),
    lastAssessmentDate,
    soundMuted: typeof obj.soundMuted === 'boolean' ? obj.soundMuted : fallback.soundMuted,
    hasSelectedGoal:
      typeof obj.hasSelectedGoal === 'boolean'
        ? obj.hasSelectedGoal
        : fallback.hasSelectedGoal,
    starterPlaygroundTried:
      typeof obj.starterPlaygroundTried === 'boolean'
        ? obj.starterPlaygroundTried
        : fallback.starterPlaygroundTried,
  };
}
