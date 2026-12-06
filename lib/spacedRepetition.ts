import { ReviewCard, ReviewQuality, TrackId } from './types';

function addDaysIso(baseIso: string, days: number): string {
  const [y, m, d] = baseIso.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function getTodayIso(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function calculateNextReview(
  card: ReviewCard,
  quality: ReviewQuality,
  todayIso: string
): ReviewCard {
  // SM-2 adaptation mapped to 4 buttons: 1=Again, 2=Hard, 3=Good, 4=Easy
  const qMap: Record<ReviewQuality, number> = {
    1: 1,
    2: 3,
    3: 4,
    4: 5,
  };
  const q = qMap[quality];

  let ease = card.easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  if (ease < 1.3) ease = 1.3;
  ease = Math.round(ease * 100) / 100;

  let repetitions = card.repetitions;
  let intervalDays = card.intervalDays;
  let lapses = card.lapses;

  if (quality === 1) {
    repetitions = 0;
    intervalDays = 0; // Due again today
    lapses += 1;
  } else {
    repetitions += 1;
    if (repetitions === 1) {
      intervalDays = quality === 2 ? 1 : quality === 3 ? 1 : 3;
    } else if (repetitions === 2) {
      intervalDays = quality === 2 ? 3 : quality === 3 ? 6 : 9;
    } else {
      const multiplier = quality === 2 ? 0.8 : quality === 4 ? 1.3 : 1.0;
      intervalDays = Math.max(1, Math.round(card.intervalDays * ease * multiplier));
    }
  }

  return {
    ...card,
    easeFactor: ease,
    repetitions,
    intervalDays,
    lapses,
    dueDateIso: addDaysIso(todayIso, intervalDays),
  };
}

export function previewIntervals(card: ReviewCard, todayIso: string): Record<ReviewQuality, string> {
  const formatInterval = (days: number): string => {
    if (days <= 0) return 'Today';
    if (days === 1) return '1 day';
    return `${days} days`;
  };

  return {
    1: 'Again today',
    2: formatInterval(calculateNextReview(card, 2, todayIso).intervalDays),
    3: formatInterval(calculateNextReview(card, 3, todayIso).intervalDays),
    4: formatInterval(calculateNextReview(card, 4, todayIso).intervalDays),
  };
}

export function getDueCards(
  cards: ReviewCard[],
  todayIso: string,
  skillScores?: Record<TrackId, number>
): ReviewCard[] {
  return cards
    .filter((c) => c.dueDateIso <= todayIso)
    .sort((a, b) => {
      // Prioritize lower skill domain scores first, then earlier due dates
      const scoreA = skillScores ? (skillScores[a.trackId] ?? 50) : 50;
      const scoreB = skillScores ? (skillScores[b.trackId] ?? 50) : 50;
      if (scoreA !== scoreB) return scoreA - scoreB;
      return a.dueDateIso.localeCompare(b.dueDateIso);
    });
}

export function createInitialReviewCards(todayIso: string): ReviewCard[] {
  const yesterday = addDaysIso(todayIso, -1);
  const tomorrow = addDaysIso(todayIso, 1);
  const inThreeDays = addDaysIso(todayIso, 3);

  return [
    {
      id: 'rc-py-slice',
      trackId: 'python-basics',
      lessonId: 'py-variables-lists',
      prompt: 'Why is Python slicing `data[start:stop]` half-open (excluding `stop`)?',
      codeSnippet: 'train = rows[:80]\ntest = rows[80:]',
      answer:
        'Excluding the stop index lets adjacent splits like `rows[:80]` and `rows[80:]` meet cleanly with zero overlap and makes slice length equal to `stop - start`.',
      intervalDays: 1,
      easeFactor: 2.5,
      repetitions: 1,
      lapses: 0,
      dueDateIso: todayIso,
    },
    {
      id: 'rc-py-comp',
      trackId: 'python-basics',
      lessonId: 'py-functions-comprehensions',
      prompt: 'Rewrite a filtered loop that squares positive numbers as a single list comprehension.',
      codeSnippet: 'nums = [-2, 0, 3, 5]',
      answer:
        '`[x * x for x in nums if x > 0]` filters out non-positive entries before squaring, returning `[9, 25]` in one readable expression.',
      intervalDays: 2,
      easeFactor: 2.5,
      repetitions: 1,
      lapses: 0,
      dueDateIso: tomorrow,
    },
    {
      id: 'rc-data-norm',
      trackId: 'data-handling',
      lessonId: 'data-numpy-arrays',
      prompt: 'What edge case must you handle in min-max scaling `(x - lo) / (hi - lo)`?',
      codeSnippet: 'span = max(xs) - min(xs)',
      answer:
        'When every element in the column is identical, `max - min == 0`, causing division by zero. Guard with `if span == 0: return [0.0 for _ in xs]`.',
      intervalDays: 1,
      easeFactor: 2.4,
      repetitions: 1,
      lapses: 0,
      dueDateIso: todayIso,
    },
    {
      id: 'rc-data-leak',
      trackId: 'data-handling',
      lessonId: 'data-cleaning-imputation',
      prompt: 'Why must imputation values (mean or median) be computed only on the training split?',
      answer:
        'Computing fill statistics across the combined dataset leaks test-set distribution information into training, creating artificially optimistic evaluation metrics.',
      intervalDays: 0,
      easeFactor: 2.5,
      repetitions: 0,
      lapses: 0,
      dueDateIso: yesterday,
    },
    {
      id: 'rc-stats-zscore',
      trackId: 'statistics',
      lessonId: 'stats-spread-zscore',
      prompt: 'What does a Z-score of -1.5 tell you about a single measurement?',
      codeSnippet: 'z = (x - mean) / std_dev',
      answer:
        'The measurement sits 1.5 standard deviations below the mean. Z-scores put features with different units onto one shared scale.',
      intervalDays: 0,
      easeFactor: 2.5,
      repetitions: 0,
      lapses: 0,
      dueDateIso: todayIso,
    },
    {
      id: 'rc-stats-dot',
      trackId: 'statistics',
      lessonId: 'stats-correlation-signal',
      prompt: 'How does the dot product connect linear algebra to a machine learning prediction?',
      codeSnippet: 'score = sum(f * w for f, w in zip(features, weights)) + bias',
      answer:
        'A linear model multiplies each input feature by its learned weight and sums the results—a dot product—then adds the bias offset.',
      intervalDays: 3,
      easeFactor: 2.5,
      repetitions: 2,
      lapses: 0,
      dueDateIso: inThreeDays,
    },
    {
      id: 'rc-ml-mse',
      trackId: 'machine-learning',
      lessonId: 'ml-linear-regression',
      prompt: 'Why does Mean Squared Error penalize outliers much harder than Mean Absolute Error?',
      codeSnippet: 'mse = sum((a - p) ** 2 for a, p in zip(y, y_hat)) / len(y)',
      answer:
        'Squaring each residual means doubling an error quadruples its penalty. A single huge miss dominates MSE.',
      intervalDays: 0,
      easeFactor: 2.35,
      repetitions: 0,
      lapses: 0,
      dueDateIso: yesterday,
    },
    {
      id: 'rc-ml-lr',
      trackId: 'machine-learning',
      lessonId: 'ml-gradient-descent',
      prompt: 'What symptom indicates your gradient descent learning rate is set too high?',
      codeSnippet: 'w = w - learning_rate * gradient',
      answer:
        'Instead of falling smoothly, the loss oscillates sharply or climbs higher on each step as updates overshoot the valley floor.',
      intervalDays: 0,
      easeFactor: 2.5,
      repetitions: 0,
      lapses: 0,
      dueDateIso: todayIso,
    },
    {
      id: 'rc-dl-relu',
      trackId: 'deep-learning',
      lessonId: 'dl-activations',
      prompt: 'Why do hidden neural network layers need a nonlinear activation like ReLU?',
      codeSnippet: 'relu = lambda x: x if x > 0 else 0.0',
      answer:
        'Stacking purely linear layers collapses into a single linear equation. Nonlinear activations allow the network to bend and model curves.',
      intervalDays: 0,
      easeFactor: 2.5,
      repetitions: 0,
      lapses: 0,
      dueDateIso: todayIso,
    },
    {
      id: 'rc-dl-overfit',
      trackId: 'deep-learning',
      lessonId: 'dl-decision-boundaries',
      prompt: 'How do training and validation curves reveal overfitting?',
      answer:
        'Training loss continues to decrease while validation loss stops improving and begins rising—the model is memorizing training noise.',
      intervalDays: 2,
      easeFactor: 2.5,
      repetitions: 1,
      lapses: 0,
      dueDateIso: tomorrow,
    },
    {
      id: 'rc-proj-baseline',
      trackId: 'projects',
      lessonId: 'proj-house-price-pipeline',
      prompt: 'Why build a simple mean-prediction baseline before tuning a regression model?',
      answer:
        'A simple baseline sets a concrete floor so you can verify that your features and model genuinely reduce prediction error.',
      intervalDays: 3,
      easeFactor: 2.5,
      repetitions: 1,
      lapses: 0,
      dueDateIso: inThreeDays,
    },
    {
      id: 'rc-proj-precision',
      trackId: 'projects',
      lessonId: 'proj-churn-classifier',
      prompt: 'Why is raw accuracy misleading when only 3% of accounts churn?',
      codeSnippet: 'precision = tp / (tp + fp)',
      answer:
        'Predicting "no churn" for every account scores 97% accuracy while catching zero churning customers. Precision and recall measure actual detection quality.',
      intervalDays: 0,
      easeFactor: 2.5,
      repetitions: 0,
      lapses: 0,
      dueDateIso: todayIso,
    },
  ];
}
