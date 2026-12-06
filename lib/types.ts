export type TrackId =
  | 'python-basics'
  | 'data-handling'
  | 'statistics'
  | 'machine-learning'
  | 'deep-learning'
  | 'projects';

export type SimulationKind =
  | 'python-loop-trace'
  | 'numpy-vectorize'
  | 'distribution-explorer'
  | 'linear-regression'
  | 'gradient-descent'
  | 'neural-activation'
  | 'decision-boundary';

export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type LearnerGoal =
  | 'foundations'
  | 'data-science'
  | 'ml-engineer'
  | 'deep-learning';

export interface ConceptBlock {
  heading: string;
  body: string;
  codeExample?: string;
  takeaway: string;
}

export interface ExerciseTestCase {
  id: string;
  label: string;
  args: unknown[];
  expected: unknown;
  tolerance?: number;
}

export interface CodingExercise {
  prompt: string;
  functionName: string;
  starterCode: string;
  solutionCode: string;
  hint: string;
  tests: ExerciseTestCase[];
}

export interface KnowledgeQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface Lesson {
  id: string;
  trackId: TrackId;
  order: number;
  title: string;
  summary: string;
  durationMinutes: number;
  difficulty: DifficultyLevel;
  simulationKind: SimulationKind;
  simulationTitle: string;
  simulationCaption: string;
  concepts: ConceptBlock[];
  exercise: CodingExercise;
  knowledgeCheck: KnowledgeQuestion[];
}

export interface Track {
  id: TrackId;
  order: number;
  title: string;
  shortTitle: string;
  difficulty: DifficultyLevel;
  description: string;
}

export type ReviewQuality = 1 | 2 | 3 | 4; // 1=Again, 2=Hard, 3=Good, 4=Easy

export interface ReviewCard {
  id: string;
  trackId: TrackId;
  lessonId: string;
  prompt: string;
  codeSnippet?: string;
  answer: string;
  intervalDays: number;
  easeFactor: number;
  repetitions: number;
  lapses: number;
  dueDateIso: string; // YYYY-MM-DD
}

export interface AssessmentQuestion {
  id: string;
  trackId: TrackId;
  difficulty: DifficultyLevel;
  question: string;
  codeSnippet?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface SkillReport {
  domainScores: Record<TrackId, number>;
  strengths: TrackId[];
  gaps: TrackId[];
  recommendedLessonId: string;
  recommendedAction: string;
  overallScore: number;
}

export interface StudyPreferences {
  goal: LearnerGoal;
  minutesPerDay: number;
  studyDaysPerWeek: number;
  targetWeeks: number;
}

export interface ScheduledTask {
  id: string;
  dayIndex: number; // 0-6
  dayLabel: string;
  title: string;
  taskType: 'Lesson' | 'Review' | 'Assessment' | 'Project';
  trackId: TrackId;
  lessonId?: string;
  durationMinutes: number;
  reason: string;
}

export interface Milestone {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  progressLabel: string;
}

export interface LearningState {
  completedLessonIds: string[];
  passedExerciseIds: string[];
  passedQuizIds: string[];
  completedTaskIds: string[];
  skillScores: Record<TrackId, number>;
  reviewCards: ReviewCard[];
  preferences: StudyPreferences;
  streakDays: number;
  minutesStudied: number;
  lastAssessmentDate: string | null;
  soundMuted: boolean;
  hasSelectedGoal: boolean;
  starterPlaygroundTried: boolean;
}
