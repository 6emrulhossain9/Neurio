import test from 'node:test';
import assert from 'node:assert/strict';
import { LESSONS } from './curriculum';
import { evaluatePythonExercise } from './pythonEvaluator';
import {
  calculateNextReview,
  createInitialReviewCards,
  getDueCards,
} from './spacedRepetition';
import { ASSESSMENT_QUESTIONS, evaluateAssessment } from './assessmentEngine';
import { generateStudySchedule } from './scheduleEngine';
import { TrackId } from './types';

test('every lesson solution passes all unit tests and starter code fails cleanly', () => {
  for (const lesson of LESSONS) {
    const starterEval = evaluatePythonExercise(lesson.exercise.starterCode, lesson.exercise);
    assert.equal(
      starterEval.passedAll,
      false,
      `Starter code for ${lesson.id} should not already pass all tests`
    );

    const solutionEval = evaluatePythonExercise(lesson.exercise.solutionCode, lesson.exercise);
    assert.equal(
      solutionEval.passedAll,
      true,
      `Solution for ${lesson.id} failed: ${solutionEval.feedback}`
    );
    assert.equal(solutionEval.results.length, lesson.exercise.tests.length);
  }
});

test('python evaluator returns helpful diagnostics for syntax errors and blocked keywords', () => {
  const lesson = LESSONS[0];
  const badSyntax = evaluatePythonExercise('def wrong_name(x):\n    return x', lesson.exercise);
  assert.equal(badSyntax.passedAll, false);
  assert.ok(badSyntax.syntaxError?.includes(lesson.exercise.functionName));

  const blocked = evaluatePythonExercise(
    'def average_top_two(nums):\n    window.alert(1)\n    return 0',
    lesson.exercise
  );
  assert.equal(blocked.passedAll, false);
  assert.ok(
    Boolean(blocked.syntaxError) || blocked.results.some((r) => Boolean(r.error)),
    'Host global access must be rejected by the Python AST sandbox'
  );
});

test('SM-2 spaced repetition adjusts intervals, lapses, and ease factor floor', () => {
  const today = '2026-12-05';
  const cards = createInitialReviewCards(today);
  const sample = { ...cards[0], repetitions: 2, intervalDays: 6, easeFactor: 1.4, lapses: 0 };

  const failed = calculateNextReview(sample, 1, today);
  assert.equal(failed.repetitions, 0);
  assert.equal(failed.intervalDays, 0);
  assert.equal(failed.lapses, 1);
  assert.equal(failed.dueDateIso, today);
  assert.ok(failed.easeFactor >= 1.3, 'Ease factor must never drop below 1.3');

  const easy = calculateNextReview(
    { ...cards[0], repetitions: 0, intervalDays: 0, easeFactor: 2.5, lapses: 0 },
    4,
    today
  );
  assert.equal(easy.repetitions, 1);
  assert.equal(easy.intervalDays, 3);
  assert.equal(easy.dueDateIso, '2026-12-08');

  const scores: Record<TrackId, number> = {
    'python-basics': 90,
    'data-handling': 80,
    statistics: 40,
    'machine-learning': 35,
    'deep-learning': 70,
    projects: 75,
  };
  const due = getDueCards(cards, today, scores);
  assert.ok(due.length > 0);
  assert.equal(due[0].trackId, 'machine-learning', 'Weakest track cards should be prioritized first');
});

test('skill assessment computes strengths, gaps, and adaptive lesson recommendation', () => {
  const answers: Record<string, number> = {};
  for (const q of ASSESSMENT_QUESTIONS) {
    if (q.trackId === 'machine-learning') {
      answers[q.id] = (q.correctIndex + 1) % q.options.length;
    } else {
      answers[q.id] = q.correctIndex;
    }
  }

  const prevScores: Record<TrackId, number> = {
    'python-basics': 50,
    'data-handling': 50,
    statistics: 50,
    'machine-learning': 50,
    'deep-learning': 50,
    projects: 50,
  };

  const report = evaluateAssessment(answers, prevScores, ['py-variables-lists']);
  assert.equal(report.domainScores['python-basics'], 100);
  assert.equal(report.domainScores['machine-learning'], 0);
  assert.ok(report.strengths.includes('python-basics'));
  assert.ok(report.gaps.includes('machine-learning'));
  assert.equal(report.recommendedLessonId, 'ml-linear-regression');
});

test('study schedule generator adapts to daily minutes, study days, and skill gaps', () => {
  const skillScores: Record<TrackId, number> = {
    'python-basics': 85,
    'data-handling': 78,
    statistics: 45,
    'machine-learning': 52,
    'deep-learning': 40,
    projects: 50,
  };

  const lightPlan = generateStudySchedule(
    { goal: 'foundations', minutesPerDay: 20, studyDaysPerWeek: 3, targetWeeks: 6 },
    ['py-variables-lists'],
    skillScores,
    4
  );

  const intensivePlan = generateStudySchedule(
    { goal: 'ml-engineer', minutesPerDay: 60, studyDaysPerWeek: 5, targetWeeks: 4 },
    ['py-variables-lists'],
    skillScores,
    4
  );

  const lightDays = new Set(lightPlan.map((t) => t.dayIndex)).size;
  const intensiveDays = new Set(intensivePlan.map((t) => t.dayIndex)).size;

  assert.equal(lightDays, 3);
  assert.equal(intensiveDays, 5);
  assert.ok(intensivePlan.length > lightPlan.length, 'Intensive plan should schedule more tasks');
  assert.ok(
    intensivePlan.some((t) => t.taskType === 'Review'),
    'Schedule should include spaced repetition review when cards are due'
  );
  assert.ok(
    intensivePlan.some((t) => t.taskType === 'Assessment'),
    'Schedule should include a weekly skill check'
  );
});

test('fresh zero-progress learner receives a clean goal-aligned starter schedule', () => {
  const zeroScores: Record<TrackId, number> = {
    'python-basics': 0,
    'data-handling': 0,
    statistics: 0,
    'machine-learning': 0,
    'deep-learning': 0,
    projects: 0,
  };

  const starterPlan = generateStudySchedule(
    { goal: 'foundations', minutesPerDay: 25, studyDaysPerWeek: 4, targetWeeks: 6 },
    [],
    zeroScores,
    4
  );

  assert.ok(starterPlan.length >= 4, 'Starter plan should populate study days');
  const firstLesson = starterPlan.find((t) => t.taskType === 'Lesson');
  assert.ok(firstLesson, 'Starter plan should begin with a Lesson');
  assert.equal(
    firstLesson.lessonId,
    'py-variables-lists',
    'Python Explorer starter plan should start at Lesson 1'
  );
  assert.ok(
    !firstLesson.reason.includes('gap'),
    'Zero-start rationale should feel welcoming rather than flagging a gap'
  );
});

test('python evaluator supports slicing, floor division, reverse sorting, compound ops, and 2-space indentation', () => {
  const lesson1 = LESSONS[0];
  const sliceSolution = `def average_top_two(nums):
  top = sorted(nums)[-2:]
  total = 0
  for x in top:
    total += x
  return total / 2`;
  const sliceEval = evaluatePythonExercise(sliceSolution, lesson1.exercise);
  assert.equal(sliceEval.passedAll, true, `Slice solution failed: ${sliceEval.feedback}`);

  const reverseSortSolution = `def average_top_two(nums):
    top = sorted(nums, reverse=True)[:2]
    return sum(top) / 2`;
  const revEval = evaluatePythonExercise(reverseSortSolution, lesson1.exercise);
  assert.equal(revEval.passedAll, true, `Reverse sort failed: ${revEval.feedback}`);

  const floorExercise = {
    prompt: 'Return middle index using floor division',
    functionName: 'mid_index',
    starterCode: 'def mid_index(nums):\n    return 0',
    solutionCode: 'def mid_index(nums):\n    return len(nums) // 2',
    hint: 'Use //',
    tests: [
      { id: 't1', label: 'len 5', args: [[1, 2, 3, 4, 5]], expected: 2 },
      { id: 't2', label: 'len 4', args: [[1, 2, 3, 4]], expected: 2 },
    ],
  };
  const floorEval = evaluatePythonExercise(floorExercise.solutionCode, floorExercise);
  assert.equal(floorEval.passedAll, true, `Floor division failed: ${floorEval.feedback}`);

  const revListExercise = {
    prompt: 'Reverse list using [::-1]',
    functionName: 'rev_list',
    starterCode: 'def rev_list(nums):\n    return nums',
    solutionCode: 'def rev_list(nums):\n    return nums[::-1]',
    hint: 'Use [::-1]',
    tests: [{ id: 't1', label: 'reverse', args: [[1, 2, 3]], expected: [3, 2, 1] }],
  };
  const revListEval = evaluatePythonExercise(revListExercise.solutionCode, revListExercise);
  assert.equal(revListEval.passedAll, true, `Reverse slice failed: ${revListEval.feedback}`);
});

test('fresh Memory Deck cards start cleanly with zero prior repetitions', () => {
  const cards = createInitialReviewCards('2026-12-06');
  assert.ok(cards.length >= 10);
  for (const card of cards) {
    assert.equal(card.repetitions, 0, `Card ${card.id} should start with 0 repetitions`);
    assert.equal(card.lapses, 0, `Card ${card.id} should start with 0 lapses`);
  }
});
