import { AssessmentQuestion, SkillReport, TrackId } from './types';
import { LESSONS, TRACKS } from './curriculum';

export const ASSESSMENT_QUESTIONS: AssessmentQuestion[] = [
  {
    id: 'aq-py-1',
    trackId: 'python-basics',
    difficulty: 'Beginner',
    question: 'What does `nums[-2:]` return when `nums = [5, 10, 15, 20]`?',
    codeSnippet: 'nums = [5, 10, 15, 20]\nresult = nums[-2:]',
    options: ['[5, 10]', '[15, 20]', '[10, 15]', '[20, 15]'],
    correctIndex: 1,
    explanation:
      'Negative index `-2` starts two items from the end, and omitting the stop index runs through the end of the list: `[15, 20]`.',
  },
  {
    id: 'aq-py-2',
    trackId: 'python-basics',
    difficulty: 'Beginner',
    question: 'Which expression safely builds a list of even numbers doubled without modifying `items`?',
    options: [
      'items.sort() * 2',
      '[x for x in items if x * 2]',
      '[x * 2 for x in items if x % 2 == 0]',
      'sum(items) / 2',
    ],
    correctIndex: 2,
    explanation:
      'A list comprehension filters by `x % 2 == 0` and doubles each match in a fresh list.',
  },
  {
    id: 'aq-data-1',
    trackId: 'data-handling',
    difficulty: 'Beginner',
    question: 'Why does feature scaling improve gradient descent speed?',
    options: [
      'Features on similar scales keep loss contours balanced so gradient steps point cleanly toward the minimum',
      'Scaling increases the number of rows in the dataset',
      'Scaling converts strings into Python dictionaries',
      'Gradient descent refuses to run on numbers above 10',
    ],
    correctIndex: 0,
    explanation:
      'Unscaled features stretch the loss surface into narrow valleys, forcing tiny step sizes and zig-zagging updates.',
  },
  {
    id: 'aq-data-2',
    trackId: 'data-handling',
    difficulty: 'Intermediate',
    question: 'Your `income` column has 4% missing entries and several billionaire outliers. Which imputation value is most robust?',
    options: [
      'Replace missing entries with the full-dataset maximum',
      'Replace missing entries with 0',
      'Compute the mean across train and test sets together',
      'Replace missing entries with the training-set median',
    ],
    correctIndex: 3,
    explanation:
      'The training-set median resists skewed outliers and prevents test-set leakage.',
  },
  {
    id: 'aq-stats-1',
    trackId: 'statistics',
    difficulty: 'Intermediate',
    question: 'A dataset has mean 50 and standard deviation 10. What is the Z-score of `x = 65`?',
    codeSnippet: 'z = (65 - 50) / 10',
    options: ['+15.0', '+0.65', '+1.5', '-1.5'],
    correctIndex: 2,
    explanation:
      '`(65 - 50) / 10 = +1.5`, meaning 65 lies 1.5 standard deviations above the mean.',
  },
  {
    id: 'aq-stats-2',
    trackId: 'statistics',
    difficulty: 'Intermediate',
    question: 'What is the dot product of `[2, 3, -1]` and `[4, 1, 5]`?',
    options: ['16', '6', '11', '-6'],
    correctIndex: 1,
    explanation:
      '`2*4 + 3*1 + (-1)*5 = 8 + 3 - 5 = 6`.',
  },
  {
    id: 'aq-ml-1',
    trackId: 'machine-learning',
    difficulty: 'Intermediate',
    question: 'During gradient descent, you observe loss jumping from 12.4 → 31.8 → 145.2 → NaN. What should you try first?',
    options: [
      'Increase the learning rate by 5x',
      'Remove the bias parameter `b`',
      'Duplicate every training row',
      'Decrease the learning rate (for example, divide by 10)',
    ],
    correctIndex: 3,
    explanation:
      'Diverging loss is the textbook symptom of an oversized learning rate overshooting the minimum.',
  },
  {
    id: 'aq-ml-2',
    trackId: 'machine-learning',
    difficulty: 'Intermediate',
    question: 'If actual targets are `[10, 14]` and predictions are `[12, 10]`, what is the Mean Squared Error?',
    options: ['10.0', '3.0', '20.0', '6.0'],
    correctIndex: 0,
    explanation:
      'Residuals are `-2` and `+4`. Squared errors are `4` and `16`; their average is `(4 + 16) / 2 = 10.0`.',
  },
  {
    id: 'aq-dl-1',
    trackId: 'deep-learning',
    difficulty: 'Advanced',
    question: 'What is the main advantage of ReLU over Sigmoid in deep hidden layers?',
    options: [
      'ReLU always outputs probabilities between 0 and 1',
      'ReLU keeps a constant gradient of 1 for positive inputs, preventing vanishing gradients',
      'ReLU eliminates the need for weights',
      'ReLU works only on single-layer perceptrons',
    ],
    correctIndex: 1,
    explanation:
      'Sigmoid derivatives shrink near zero at large magnitudes; ReLU preserves clean gradient flow through deep stacks.',
  },
  {
    id: 'aq-dl-2',
    trackId: 'deep-learning',
    difficulty: 'Advanced',
    question: 'Training accuracy is 98% while validation accuracy stalls at 71%. Which intervention directly targets this gap?',
    options: [
      'Train for 500 more epochs with zero regularization',
      'Evaluate directly on the training set instead',
      'Add regularization, gather more diverse training examples, or reduce model capacity',
      'Remove all validation data',
    ],
    correctIndex: 2,
    explanation:
      'Reducing variance via regularization, simpler architecture, or more data addresses overfitting.',
  },
  {
    id: 'aq-proj-1',
    trackId: 'projects',
    difficulty: 'Advanced',
    question: 'A spam filter flags 40 messages: 32 are real spam and 8 are legitimate emails. What is its precision?',
    options: ['80% (32 / 40)', '20% (8 / 40)', '75% (32 / 48)', '100%'],
    correctIndex: 0,
    explanation:
      'Precision equals `TP / (TP + FP) = 32 / (32 + 8) = 0.80`.',
  },
  {
    id: 'aq-proj-2',
    trackId: 'projects',
    difficulty: 'Advanced',
    question: 'Before deploying a house-price predictor, what is the single best sanity check for real model value?',
    options: [
      'Check that training loss reached 0.0000',
      'Confirm the code has fewer than 20 lines',
      'Ensure every feature weight is positive',
      'Verify held-out test RMSE beats a simple mean-price baseline by a meaningful margin',
    ],
    correctIndex: 3,
    explanation:
      'Outperforming a naive baseline on unseen test data confirms genuine predictive lift.',
  },
];

export function evaluateAssessment(
  answers: Record<string, number>,
  previousScores: Record<TrackId, number>,
  completedLessonIds: string[]
): SkillReport {
  const domainScores: Record<TrackId, number> = { ...previousScores };

  for (const track of TRACKS) {
    const trackQuestions = ASSESSMENT_QUESTIONS.filter(
      (q) => q.trackId === track.id && answers[q.id] !== undefined
    );
    if (trackQuestions.length > 0) {
      const correct = trackQuestions.filter((q) => answers[q.id] === q.correctIndex).length;
      const pct = Math.round((correct / trackQuestions.length) * 100);
      domainScores[track.id] = pct;
    }
  }

  const orderedTracks = TRACKS.map((t) => t.id);
  const strengths = orderedTracks.filter((id) => domainScores[id] >= 75);
  const gaps = orderedTracks
    .filter((id) => domainScores[id] < 60)
    .sort((a, b) => domainScores[a] - domainScores[b]);

  const overallScore = Math.round(
    orderedTracks.reduce((sum, id) => sum + domainScores[id], 0) / orderedTracks.length
  );

  // Choose next recommended lesson: prefer incomplete lesson in weakest gap track,
  // otherwise first incomplete lesson overall, otherwise first lesson in lowest-scoring track.
  const lowestTrack = [...orderedTracks].sort((a, b) => domainScores[a] - domainScores[b])[0];
  const gapTrack = gaps[0] ?? lowestTrack;

  const incompleteInGap = LESSONS.find(
    (l) => l.trackId === gapTrack && !completedLessonIds.includes(l.id)
  );
  const firstIncomplete = LESSONS.find((l) => !completedLessonIds.includes(l.id));
  const fallbackInGap = LESSONS.find((l) => l.trackId === gapTrack) ?? LESSONS[0];

  const recommended = incompleteInGap ?? firstIncomplete ?? fallbackInGap;
  const trackObj = TRACKS.find((t) => t.id === recommended.trackId);

  const recommendedAction =
    gaps.length > 0
      ? `Focus on ${trackObj?.title ?? 'your weakest domain'} (${domainScores[recommended.trackId]}% mastery) starting with "${recommended.title}".`
      : `Solid mastery across core tracks. Continue progressing with "${recommended.title}".`;

  return {
    domainScores,
    strengths,
    gaps,
    recommendedLessonId: recommended.id,
    recommendedAction,
    overallScore,
  };
}
