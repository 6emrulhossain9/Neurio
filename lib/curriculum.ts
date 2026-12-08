import { Lesson, Track } from './types';

export const TRACKS: Track[] = [
  {
    id: 'python-basics',
    order: 1,
    title: 'Python Fundamentals',
    shortTitle: 'Python',
    difficulty: 'Beginner',
    description:
      'Variables, lists, loops, and functions written clearly so you can turn plain logic into working scripts.',
  },
  {
    id: 'data-handling',
    order: 2,
    title: 'Data Handling',
    shortTitle: 'Data',
    difficulty: 'Beginner',
    description:
      'Vectorized arrays, tabular filtering, and cleaning missing values before feeding records into models.',
  },
  {
    id: 'statistics',
    order: 3,
    title: 'Statistics & Probability',
    shortTitle: 'Statistics',
    difficulty: 'Intermediate',
    description:
      'Averages, spread, standardization, and correlation so you can spot patterns and avoid misleading numbers.',
  },
  {
    id: 'machine-learning',
    order: 4,
    title: 'Machine Learning',
    shortTitle: 'ML Models',
    difficulty: 'Intermediate',
    description:
      'Linear regression, gradient descent, classification boundaries, and checking whether a model generalizes.',
  },
  {
    id: 'deep-learning',
    order: 5,
    title: 'Deep Learning',
    shortTitle: 'Deep Learning',
    difficulty: 'Advanced',
    description:
      'Perceptrons, nonlinear activation functions, loss gradients, and how layered networks learn representations.',
  },
  {
    id: 'projects',
    order: 6,
    title: 'Practical Projects',
    shortTitle: 'Projects',
    difficulty: 'Advanced',
    description:
      'End-to-end pipelines combining preprocessing, feature scaling, prediction scoring, and error evaluation.',
  },
];

export const LESSONS: Lesson[] = [
  // TRACK 1: PYTHON FUNDAMENTALS
  {
    id: 'py-variables-lists',
    trackId: 'python-basics',
    order: 1,
    title: 'Variables, Lists, and Slices',
    summary:
      'Store values in named variables, group observations in lists, and extract subsets cleanly.',
    durationMinutes: 12,
    difficulty: 'Beginner',
    simulationKind: 'python-loop-trace',
    simulationTitle: 'List & Iteration Inspector',
    simulationCaption:
      'Adjust the step filter and threshold to trace how Python iterates through a list and builds a filtered result.',
    concepts: [
      {
        heading: 'Values and dynamic types',
        body: 'In Python, a variable is a label attached to a value. You do not declare types up front: numbers become int or float, text becomes str, and ordered collections become list.',
        codeExample: `sample_count = 120
learning_rate = 0.01
features = [4.2, 5.1, 6.8, 3.9]`,
        takeaway:
          'Choose descriptive snake_case variable names so formulas read like plain English.',
      },
      {
        heading: 'Indexing and slicing lists',
        body: 'Lists start at index 0. Negative indices count from the end (-1 is the last item), and slices like items[1:3] include the start index but stop before the end index.',
        codeExample: `scores = [72, 85, 91, 64]
first = scores[0]      # 72
latest = scores[-1]    # 64
middle = scores[1:3]   # [85, 91]`,
        takeaway:
          'Half-open slicing [start:stop] makes splitting datasets into train and test chunks predictable.',
      },
    ],
    exercise: {
      prompt:
        'Write a function `average_top_two(nums)` that takes a list of at least two numbers and returns the average of the two largest values.',
      functionName: 'average_top_two',
      starterCode: `def average_top_two(nums):
    # Sort nums and average the two largest values
    return 0`,
      solutionCode: `def average_top_two(nums):
    ordered = sorted(nums)
    return (ordered[-1] + ordered[-2]) / 2`,
      hint: 'Use `sorted(nums)` to get a new sorted list, then add `ordered[-1]` and `ordered[-2]` and divide by 2.',
      tests: [
        { id: 't1', label: 'average_top_two([4, 10, 6, 8]) == 9', args: [[4, 10, 6, 8]], expected: 9 },
        { id: 't2', label: 'average_top_two([1, 5]) == 3', args: [[1, 5]], expected: 3 },
        { id: 't3', label: 'average_top_two([12, 3, 12, 7]) == 12', args: [[12, 3, 12, 7]], expected: 12 },
      ],
    },
    knowledgeCheck: [
      {
        id: 'kc-py-1',
        question: 'Given `values = [10, 20, 30, 40, 50]`, what does `values[1:4]` return?',
        options: [
          '[10, 20, 30, 40]',
          '[20, 30, 40]',
          '[20, 30, 40, 50]',
          '[30, 40]',
        ],
        correctIndex: 1,
        explanation:
          'Slicing starts at index 1 (value 20) and stops just before index 4, yielding [20, 30, 40].',
      },
      {
        id: 'kc-py-2',
        question: 'Why does `sorted(nums)` avoid bugs compared to `nums.sort()` inside helper functions?',
        options: [
          'sorted() returns a new list without mutating the caller’s original list',
          'sorted() only works on integers',
          'nums.sort() cannot sort negative numbers',
          'sorted() sorts in descending order automatically',
        ],
        correctIndex: 0,
        explanation:
          'Leaving caller data unmodified prevents subtle side effects when evaluating datasets multiple times.',
      },
    ],
  },
  {
    id: 'py-functions-comprehensions',
    trackId: 'python-basics',
    order: 2,
    title: 'Functions, Loops, and Comprehensions',
    summary:
      'Package reusable logic into pure functions and transform lists concisely with comprehensions.',
    durationMinutes: 15,
    difficulty: 'Beginner',
    simulationKind: 'python-loop-trace',
    simulationTitle: 'Comprehension Pipeline Tracer',
    simulationCaption:
      'Step through a list comprehension to see each element tested against a condition and transformed in one pass.',
    concepts: [
      {
        heading: 'Small, single-purpose functions',
        body: 'Functions accept inputs, compute a result, and return it. Keeping each function focused on one task makes data pipelines easy to test.',
        codeExample: `def clamp(value, low, high):
    if value < low:
        return low
    if value > high:
        return high
    return value`,
        takeaway:
          'Return values instead of printing inside computation functions so other steps can reuse the output.',
      },
      {
        heading: 'List comprehensions',
        body: 'A list comprehension builds a transformed or filtered list in a single readable line: `[transform(x) for x in items if condition(x)]`.',
        codeExample: `raw = [-2, 0, 3, 5]
positives_squared = [x * x for x in raw if x > 0]
# [9, 25]`,
        takeaway:
          'Use comprehensions for straightforward map-and-filter steps; use a normal for-loop when logic spans multiple branches.',
      },
    ],
    exercise: {
      prompt:
        'Write `filter_above_threshold(values, threshold)` to return a new list containing only the numbers strictly greater than `threshold`.',
      functionName: 'filter_above_threshold',
      starterCode: `def filter_above_threshold(values, threshold):
    # Return numbers strictly greater than threshold
    return []`,
      solutionCode: `def filter_above_threshold(values, threshold):
    return [x for x in values if x > threshold]`,
      hint: 'A list comprehension `[x for x in values if x > threshold]` checks every element cleanly.',
      tests: [
        {
          id: 't1',
          label: 'filter_above_threshold([2, 8, 5, 10], 5) == [8, 10]',
          args: [[2, 8, 5, 10], 5],
          expected: [8, 10],
        },
        {
          id: 't2',
          label: 'filter_above_threshold([-3, 0, 4], 0) == [4]',
          args: [[-3, 0, 4], 0],
          expected: [4],
        },
        {
          id: 't3',
          label: 'filter_above_threshold([1, 2, 3], 9) == []',
          args: [[1, 2, 3], 9],
          expected: [],
        },
      ],
    },
    knowledgeCheck: [
      {
        id: 'kc-py-3',
        question: 'What does `[n * 2 for n in [1, 2, 3] if n != 2]` produce?',
        options: ['[2, 4, 6]', '[2, 6]', '[1, 3]', '[4]'],
        correctIndex: 1,
        explanation:
          'The condition skips n == 2, then doubles the remaining items 1 and 3 to produce [2, 6].',
      },
      {
        id: 'kc-py-4',
        question: 'When should you prefer a standard `for` loop over a list comprehension?',
        options: [
          'Whenever the list has more than 5 items',
          'When transforming numbers into floats',
          'When each step needs complex multi-line branching or error handling',
          'Never; comprehensions always replace loops',
        ],
        correctIndex: 2,
        explanation:
          'Readability wins: keep comprehensions concise and use explicit loops for multi-step logic.',
      },
    ],
  },

  // TRACK 2: DATA HANDLING
  {
    id: 'data-numpy-arrays',
    trackId: 'data-handling',
    order: 3,
    title: 'Vectorized Arrays and Broadcasting',
    summary:
      'Operate on whole columns of numbers at once instead of writing slow element-by-element loops.',
    durationMinutes: 16,
    difficulty: 'Beginner',
    simulationKind: 'numpy-vectorize',
    simulationTitle: 'Vector Scaling & Min-Max Normalization',
    simulationCaption:
      'Modify scale and shift parameters to watch an entire feature vector transform simultaneously into a clean 0–1 range.',
    concepts: [
      {
        heading: 'Why vectorization matters',
        body: 'Numerical libraries like NumPy store numbers in contiguous memory blocks. Multiplying an array by a scalar runs compiled C loops behind the scenes, often 20–100x faster than Python loops.',
        codeExample: `import numpy as np
weights = np.array([2.0, 4.0, 6.0])
scaled = weights * 0.5   # array([1.0, 2.0, 3.0])`,
        takeaway:
          'Think in whole-column operations: scale, center, and dot-product entire vectors directly.',
      },
      {
        heading: 'Min-max normalization',
        body: 'Features measured in different units (like age in years and income in dollars) skew many algorithms. Rescaling each value with `(x - min) / (max - min)` maps every feature onto [0, 1].',
        codeExample: `lo, hi = min(xs), max(xs)
norm = [(x - lo) / (hi - lo) for x in xs]`,
        takeaway:
          'Always handle the edge case where `max == min` so you never divide by zero.',
      },
    ],
    exercise: {
      prompt:
        'Write `min_max_scale(values)` that rescales a list of numbers into the range `[0, 1]`. If all values are identical, return a list of `0.0` of the same length.',
      functionName: 'min_max_scale',
      starterCode: `def min_max_scale(values):
    # Scale each value to [0, 1]
    return values`,
      solutionCode: `def min_max_scale(values):
    lo = min(values)
    hi = max(values)
    span = hi - lo
    if span == 0:
        return [0.0 for _ in values]
    return [(x - lo) / span for x in values]`,
      hint: 'Compute `lo = min(values)` and `hi = max(values)`. Guard against `hi - lo == 0`, then divide `(x - lo)` by `(hi - lo)`.',
      tests: [
        {
          id: 't1',
          label: 'min_max_scale([10, 20, 30]) == [0, 0.5, 1]',
          args: [[10, 20, 30]],
          expected: [0, 0.5, 1],
          tolerance: 0.001,
        },
        {
          id: 't2',
          label: 'min_max_scale([5, 5, 5]) == [0, 0, 0]',
          args: [[5, 5, 5]],
          expected: [0, 0, 0],
          tolerance: 0.001,
        },
        {
          id: 't3',
          label: 'min_max_scale([-4, 0, 4]) == [0, 0.5, 1]',
          args: [[-4, 0, 4]],
          expected: [0, 0.5, 1],
          tolerance: 0.001,
        },
      ],
    },
    knowledgeCheck: [
      {
        id: 'kc-data-1',
        question: 'Why do we normalize numeric features before training distance-based models?',
        options: [
          'So features with larger numeric ranges do not dominate smaller-scale features',
          'Because Python lists cannot hold numbers above 100',
          'To permanently delete outliers from the table',
          'To convert text strings into integers',
        ],
        correctIndex: 0,
        explanation:
          'Without scaling, a feature ranging from 0 to 100,000 overwhelms a feature ranging from 0 to 1 in distance and gradient calculations.',
      },
      {
        id: 'kc-data-2',
        question: 'What happens if you apply `(x - min) / (max - min)` to a constant column `[7, 7, 7]` without a guard?',
        options: [
          'It returns `[1, 1, 1]`',
          'It raises a ZeroDivisionError because max - min is 0',
          'It returns an empty list',
          'It automatically switches to Z-scores',
        ],
        correctIndex: 1,
        explanation:
          'When every value is identical, `max - min == 0`, so guarding against zero span prevents a runtime crash.',
      },
    ],
  },
  {
    id: 'data-cleaning-imputation',
    trackId: 'data-handling',
    order: 4,
    title: 'Cleaning Tables and Missing Values',
    summary:
      'Detect missing records, replace gaps with sensible statistics, and avoid leaking test data.',
    durationMinutes: 15,
    difficulty: 'Beginner',
    simulationKind: 'numpy-vectorize',
    simulationTitle: 'Missing-Value Imputation Inspector',
    simulationCaption:
      'Compare how replacing gaps shifts the feature vector distribution and keeps downstream math valid.',
    concepts: [
      {
        heading: 'Why missing values break models',
        body: 'Real datasets routinely contain `None` or `NaN` entries from skipped form fields or sensor dropouts. Most machine learning models cannot compute sums or matrix products when gaps remain.',
        codeExample: `valid = [x for x in column if x is not None]
fill_value = sum(valid) / len(valid)`,
        takeaway:
          'Inspect missing rates before modeling: dropping rows works for rare gaps, while imputation preserves dataset size.',
      },
      {
        heading: 'Mean vs. median imputation',
        body: 'Mean imputation works well for symmetric data. When extreme outliers exist—like household income—median imputation avoids pulling filled values toward extremes.',
        codeExample: `cleaned = [fill_value if x is None else x for x in column]`,
        takeaway:
          'Always compute the fill value on the training split only, then reuse that exact number on validation and test splits.',
      },
    ],
    exercise: {
      prompt:
        'Write `fill_missing_with_mean(values)` where missing entries are `None`. Replace every `None` with the mean of the present numbers. If all entries are `None`, return `0.0` for each.',
      functionName: 'fill_missing_with_mean',
      starterCode: `def fill_missing_with_mean(values):
    # Replace None entries with the mean of non-None numbers
    return values`,
      solutionCode: `def fill_missing_with_mean(values):
    present = [x for x in values if x is not None]
    fill = sum(present) / len(present) if len(present) > 0 else 0.0
    return [fill if x is None else x for x in values]`,
      hint: 'Filter out `None` values first, compute `sum(present) / len(present)`, and substitute it wherever `x is None`.',
      tests: [
        {
          id: 't1',
          label: 'fill_missing_with_mean([2, None, 6]) == [2, 4, 6]',
          args: [[2, null, 6]],
          expected: [2, 4, 6],
          tolerance: 0.001,
        },
        {
          id: 't2',
          label: 'fill_missing_with_mean([10, 20, None, 30]) == [10, 20, 20, 30]',
          args: [[10, 20, null, 30]],
          expected: [10, 20, 20, 30],
          tolerance: 0.001,
        },
        {
          id: 't3',
          label: 'fill_missing_with_mean([None, None]) == [0, 0]',
          args: [[null, null]],
          expected: [0, 0],
          tolerance: 0.001,
        },
      ],
    },
    knowledgeCheck: [
      {
        id: 'kc-data-3',
        question: 'Why must you compute imputation statistics using only the training set?',
        options: [
          'Using the test set leaks future evaluation information into training and inflates accuracy estimates',
          'Test sets never have missing values',
          'Pandas cannot compute means on test splits',
          'Training sets are always smaller',
        ],
        correctIndex: 0,
        explanation:
          'Computing fill statistics across the full dataset leaks test distribution details into your model before evaluation.',
      },
      {
        id: 'kc-data-4',
        question: 'When is median imputation safer than mean imputation?',
        options: [
          'When all values are identical',
          'When the feature contains extreme skewed outliers',
          'When the dataset has fewer than 3 columns',
          'When the feature is already binary 0 or 1',
        ],
        correctIndex: 1,
        explanation:
          'The median resists extreme outliers that would otherwise distort the mean.',
      },
    ],
  },

  // TRACK 3: STATISTICS & PROBABILITY
  {
    id: 'stats-spread-zscore',
    trackId: 'statistics',
    order: 5,
    title: 'Mean, Variance, and Z-Scores',
    summary:
      'Measure where data centers, how widely it spreads, and how unusual any single observation is.',
    durationMinutes: 16,
    difficulty: 'Intermediate',
    simulationKind: 'distribution-explorer',
    simulationTitle: 'Interactive Normal Distribution & Z-Score Lab',
    simulationCaption:
      'Shift the mean (μ), standard deviation (σ), and probe point (x) to see the Z-score and probability density respond in real time.',
    concepts: [
      {
        heading: 'Center alone hides risk',
        body: 'Two datasets can share the exact same mean of 50 while one clusters tightly between 48 and 52 and the other swings between 10 and 90. Variance measures the average squared distance from the mean.',
        codeExample: `mean = sum(xs) / len(xs)
variance = sum((x - mean) ** 2 for x in xs) / len(xs)
std_dev = variance ** 0.5`,
        takeaway:
          'Standard deviation brings variance back into original units. Dividing by N gives population variance (used in ML scaling), while dividing by N - 1 gives unbiased sample variance (Bessel’s correction).',
      },
      {
        heading: 'Standardizing with Z-scores',
        body: 'A Z-score expresses how many standard deviations a value sits above or below the mean: `z = (x - mean) / std_dev`. Values beyond ±2 typically flag unusual observations.',
        codeExample: `z = (score - mean) / std_dev`,
        takeaway:
          'Standardization (`StandardScaler`) centers every feature at mean 0 with standard deviation 1.',
      },
    ],
    exercise: {
      prompt:
        'Write `compute_variance(values)` to return the population variance of a non-empty list of numbers: the average of `(x - mean) ** 2`.',
      functionName: 'compute_variance',
      starterCode: `def compute_variance(values):
    # Compute mean, then average squared deviations
    return 0.0`,
      solutionCode: `def compute_variance(values):
    mean = sum(values) / len(values)
    return sum((x - mean) ** 2 for x in values) / len(values)`,
      hint: 'First compute `mean = sum(values) / len(values)`, then average `(x - mean) ** 2` across all `x` in `values`.',
      tests: [
        { id: 't1', label: 'compute_variance([2, 4, 4, 4, 5, 5, 7, 9]) == 4.0', args: [[2, 4, 4, 4, 5, 5, 7, 9]], expected: 4.0, tolerance: 0.001 },
        { id: 't2', label: 'compute_variance([10, 10, 10]) == 0.0', args: [[10, 10, 10]], expected: 0.0, tolerance: 0.001 },
        { id: 't3', label: 'compute_variance([0, 6]) == 9.0', args: [[0, 6]], expected: 9.0, tolerance: 0.001 },
      ],
    },
    knowledgeCheck: [
      {
        id: 'kc-stats-1',
        question: 'If a test score has a Z-score of +2.0, what does that mean?',
        options: [
          'The score is 2 points higher than the mean',
          'The score is 2 standard deviations above the mean',
          'The score is twice the median',
          'The score is below average',
        ],
        correctIndex: 1,
        explanation:
          'Z-scores measure distance in units of standard deviation, making different scales directly comparable.',
      },
      {
        id: 'kc-stats-2',
        question: 'Why does variance square each deviation `(x - mean)` before averaging?',
        options: [
          'So negative and positive deviations do not cancel out to zero, and larger errors carry more weight',
          'To make the number smaller',
          'Because Python cannot subtract negative floats',
          'To convert variance into a percentage',
        ],
        correctIndex: 0,
        explanation:
          'Raw deviations around the mean always sum to zero; squaring keeps every distance non-negative and smooth for calculus.',
      },
    ],
  },
  {
    id: 'stats-correlation-signal',
    trackId: 'statistics',
    order: 6,
    title: 'Correlation, Dot Products, and Signal',
    summary:
      'Quantify how strongly two variables move together and connect dot products to model predictions.',
    durationMinutes: 14,
    difficulty: 'Intermediate',
    simulationKind: 'distribution-explorer',
    simulationTitle: 'Spread & Signal Overlap Explorer',
    simulationCaption:
      'Explore how narrower variance makes group signals easier to distinguish with fewer false positives.',
    concepts: [
      {
        heading: 'The dot product as weighted alignment',
        body: 'Multiplying matching entries of two vectors and summing them produces a dot product. In machine learning, a linear model prediction is literally the dot product of feature values and learned weights.',
        codeExample: `features = [1.5, 2.0, 3.0]
weights = [0.4, 0.5, 0.2]
score = sum(f * w for f, w in zip(features, weights))`,
        takeaway:
          'Master the dot product once—it powers linear regression, cosine similarity, and neural network layers.',
      },
      {
        heading: 'Correlation is not causation',
        body: 'Pearson correlation ranges from -1 (perfect opposite movement) through 0 (no linear relationship) to +1 (perfect lockstep). Strong correlation helps prediction, even when a hidden third factor causes both.',
        codeExample: `# r near +1.0: move up together
# r near  0.0: no linear trend
# r near -1.0: move in opposite directions`,
        takeaway:
          'Always plot scatter diagrams before trusting a single correlation coefficient—curved trends can have r near 0.',
      },
    ],
    exercise: {
      prompt:
        'Write `dot_product(a, b)` that returns the sum of element-wise products for two equal-length lists of numbers.',
      functionName: 'dot_product',
      starterCode: `def dot_product(a, b):
    # Multiply paired elements and return their sum
    return 0`,
      solutionCode: `def dot_product(a, b):
    return sum(x * y for x, y in zip(a, b))`,
      hint: 'Pair elements with `zip(a, b)`, multiply `x * y`, and pass the generator to `sum(...)`.',
      tests: [
        { id: 't1', label: 'dot_product([1, 2, 3], [4, 5, 6]) == 32', args: [[1, 2, 3], [4, 5, 6]], expected: 32, tolerance: 0.001 },
        { id: 't2', label: 'dot_product([2, -1], [3, 6]) == 0', args: [[2, -1], [3, 6]], expected: 0, tolerance: 0.001 },
        { id: 't3', label: 'dot_product([0.5, 1.5], [2, 4]) == 7', args: [[0.5, 1.5], [2, 4]], expected: 7, tolerance: 0.001 },
      ],
    },
    knowledgeCheck: [
      {
        id: 'kc-stats-3',
        question: 'If two non-zero vectors have a dot product of 0, what does that mean geometrically?',
        options: [
          'They point in the exact same direction',
          'They are perpendicular (orthogonal) to each other',
          'Both vectors contain only zeros',
          'One vector is twice the length of the other',
        ],
        correctIndex: 1,
        explanation:
          'A zero dot product indicates 90-degree orthogonality—zero alignment between the two directions.',
      },
      {
        id: 'kc-stats-4',
        question: 'Can two variables have a strong nonlinear U-shaped relationship while Pearson correlation is close to 0?',
        options: [
          'Yes, because Pearson correlation only measures straight-line relationships',
          'No, any pattern always gives correlation above 0.8',
          'Only if the dataset has negative numbers',
          'No, correlation measures every possible curve',
        ],
        correctIndex: 0,
        explanation:
          'Symmetric curves cancel positive and negative slopes, leaving linear correlation near zero despite a clear pattern.',
      },
    ],
  },

  // TRACK 4: MACHINE LEARNING
  {
    id: 'ml-linear-regression',
    trackId: 'machine-learning',
    order: 7,
    title: 'Linear Regression and Mean Squared Error',
    summary:
      'Fit a straight line to data points, measure prediction residuals, and minimize squared error.',
    durationMinutes: 18,
    difficulty: 'Intermediate',
    simulationKind: 'linear-regression',
    simulationTitle: 'Interactive Linear Regression & Residual Lab',
    simulationCaption:
      'Drag the slope (w) and intercept (b) sliders to minimize the vertical residual error lines and watch MSE drop toward the optimal fit.',
    concepts: [
      {
        heading: 'Predictions as a line: y = w·x + b',
        body: 'Linear regression predicts a continuous target by multiplying an input feature `x` by a weight `w` (slope) and adding a bias `b` (intercept). Fitting the model means finding the `(w, b)` pair with the lowest error.',
        codeExample: `def predict(x, w, b):
    return w * x + b`,
        takeaway:
          'Every residual is `actual - predicted`. Visualizing vertical gaps makes error immediately intuitive.',
      },
      {
        heading: 'Mean Squared Error (MSE)',
        body: 'MSE averages the squared residuals across all examples. Squaring penalizes large misses heavily and creates a smooth bowl-shaped loss surface with a single global minimum.',
        codeExample: `def mse(y_true, y_pred):
    errors = [(a - p) ** 2 for a, p in zip(y_true, y_pred)]
    return sum(errors) / len(errors)`,
        takeaway:
          'A lower MSE means tighter predictions on average; take its square root (RMSE) to read error in target units.',
      },
    ],
    exercise: {
      prompt:
        'Write `mean_squared_error(y_true, y_pred)` that computes the average squared difference between two equal-length lists of numbers.',
      functionName: 'mean_squared_error',
      starterCode: `def mean_squared_error(y_true, y_pred):
    # Return the average of (actual - predicted) ** 2
    return 0.0`,
      solutionCode: `def mean_squared_error(y_true, y_pred):
    return sum((a - p) ** 2 for a, p in zip(y_true, y_pred)) / len(y_true)`,
      hint: 'Pair each actual and predicted value with `zip(y_true, y_pred)`, square `(a - p)`, sum them, and divide by `len(y_true)`.',
      tests: [
        { id: 't1', label: 'mean_squared_error([3, 5], [3, 5]) == 0.0', args: [[3, 5], [3, 5]], expected: 0.0, tolerance: 0.001 },
        { id: 't2', label: 'mean_squared_error([2, 4, 6], [1, 4, 8]) == 1.667', args: [[2, 4, 6], [1, 4, 8]], expected: 5 / 3, tolerance: 0.01 },
        { id: 't3', label: 'mean_squared_error([10, 20], [12, 16]) == 10.0', args: [[10, 20], [12, 16]], expected: 10.0, tolerance: 0.001 },
      ],
    },
    knowledgeCheck: [
      {
        id: 'kc-ml-1',
        question: 'What happens to MSE if one prediction error doubles from 2 to 4?',
        options: [
          'Its squared contribution increases by 2x (from 4 to 8)',
          'Its squared contribution increases by 4x (from 4 to 16)',
          'Its contribution stays constant',
          'MSE becomes negative',
        ],
        correctIndex: 1,
        explanation:
          'Because errors are squared, doubling a residual quadruples its penalty in MSE.',
      },
      {
        id: 'kc-ml-2',
        question: 'In `y_hat = w * x + b`, what does the bias term `b` control?',
        options: [
          'The prediction when x equals 0 (vertical shift of the line)',
          'The number of training rows',
          'The speed of training',
          'The steepness of the line',
        ],
        correctIndex: 0,
        explanation:
          'The intercept `b` shifts the line vertically so it does not have to pass through the origin (0, 0).',
      },
    ],
  },
  {
    id: 'ml-gradient-descent',
    trackId: 'machine-learning',
    order: 8,
    title: 'Gradient Descent and Learning Rate',
    summary:
      'Step downhill along the slope of a loss curve to automatically discover optimal model weights.',
    durationMinutes: 18,
    difficulty: 'Intermediate',
    simulationKind: 'gradient-descent',
    simulationTitle: 'Live Gradient Descent Optimizer',
    simulationCaption:
      'Adjust the learning rate (α) and step forward or run optimization to watch how too small a step crawls while too large a step overshoots.',
    concepts: [
      {
        heading: 'Following the slope downhill',
        body: 'The gradient tells you which direction increases the loss. Moving in the opposite direction—`w = w - learning_rate * gradient`—reduces error step by step.',
        codeExample: `gradient = 2 * (w - 3.0)
w = w - learning_rate * gradient`,
        takeaway:
          'You never guess every possible weight; the derivative points directly toward lower loss.',
      },
      {
        heading: 'Choosing the learning rate',
        body: 'If the learning rate is tiny, training converges slowly. If it is too large, each update jumps past the valley floor and diverges. Tuning learning rate is one of the highest-leverage ML skills.',
        codeExample: `# Balanced: 0.05 – 0.25 converges smoothly
# Too high: > 1.0 bounces wider on every step`,
        takeaway:
          'Watch the loss curve: steady downward progress means healthy learning rate; spikes signal it is too high.',
      },
    ],
    exercise: {
      prompt:
        'Write `gradient_step(weight, grad, lr)` that returns the updated weight after one step of gradient descent: `weight - lr * grad`.',
      functionName: 'gradient_step',
      starterCode: `def gradient_step(weight, grad, lr):
    # Apply one gradient descent update
    return weight`,
      solutionCode: `def gradient_step(weight, grad, lr):
    return weight - lr * grad`,
      hint: 'Subtract `lr * grad` from `weight` and return the result.',
      tests: [
        { id: 't1', label: 'gradient_step(5.0, 4.0, 0.1) == 4.6', args: [5.0, 4.0, 0.1], expected: 4.6, tolerance: 0.001 },
        { id: 't2', label: 'gradient_step(2.0, -3.0, 0.2) == 2.6', args: [2.0, -3.0, 0.2], expected: 2.6, tolerance: 0.001 },
        { id: 't3', label: 'gradient_step(1.0, 0.0, 0.5) == 1.0', args: [1.0, 0.0, 0.5], expected: 1.0, tolerance: 0.001 },
      ],
    },
    knowledgeCheck: [
      {
        id: 'kc-ml-3',
        question: 'If the gradient at the current weight is negative, which direction does gradient descent move the weight?',
        options: [
          'Decreases the weight',
          'Increases the weight',
          'Leaves the weight unchanged',
          'Resets the weight to 0',
        ],
        correctIndex: 1,
        explanation:
          'Subtracting a negative number (`w - lr * negative`) increases `w`, moving downhill toward the minimum.',
      },
      {
        id: 'kc-ml-4',
        question: 'What is the clearest sign that your learning rate is too high?',
        options: [
          'Loss decreases steadily every epoch',
          'Loss oscillates wildly or grows larger instead of falling',
          'Training finishes in 10 seconds',
          'Accuracy reaches 95% on the validation set',
        ],
        correctIndex: 1,
        explanation:
          'Overshooting the valley causes the loss to bounce upward or explode to NaN.',
      },
    ],
  },

  // TRACK 5: DEEP LEARNING
  {
    id: 'dl-activations',
    trackId: 'deep-learning',
    order: 9,
    title: 'Perceptrons and Nonlinear Activations',
    summary:
      'See why stacking linear layers alone stays linear—and how ReLU and Sigmoid unlock curved boundaries.',
    durationMinutes: 18,
    difficulty: 'Advanced',
    simulationKind: 'neural-activation',
    simulationTitle: 'Interactive Neuron & Activation Visualizer',
    simulationCaption:
      'Switch between ReLU, Sigmoid, and Tanh while probing the pre-activation input (x) to inspect output value f(x) and local slope (gradient).',
    concepts: [
      {
        heading: 'Why nonlinearity is essential',
        body: 'Two linear transformations stacked together collapse mathematically into a single straight line. Adding a simple nonlinear activation after each layer lets neural networks bend and fit complex patterns.',
        codeExample: `def relu(x):
    return x if x > 0 else 0.0`,
        takeaway:
          'ReLU (`max(0, x)`) is fast, simple, and preserves strong gradients for positive inputs.',
      },
      {
        heading: 'Sigmoid for probabilities',
        body: 'The sigmoid curve `1 / (1 + e^-x)` squashes any real score into `(0, 1)`, making it ideal for binary classification outputs where you need a probability estimate.',
        codeExample: `import math
def sigmoid(x):
    return 1 / (1 + math.exp(-x))`,
        takeaway:
          'Use ReLU inside hidden layers to avoid vanishing gradients, and Sigmoid on binary output heads.',
      },
    ],
    exercise: {
      prompt:
        'Write `apply_relu(values)` that returns a new list with ReLU (`max(0, x)`) applied to every number in `values`.',
      functionName: 'apply_relu',
      starterCode: `def apply_relu(values):
    # Replace negative values with 0 while keeping positive values
    return values`,
      solutionCode: `def apply_relu(values):
    return [x if x > 0 else 0 for x in values]`,
      hint: 'Use `[x if x > 0 else 0 for x in values]` or `max(0, x)` for each item.',
      tests: [
        { id: 't1', label: 'apply_relu([-3, 0, 2, -0.5, 5]) == [0, 0, 2, 0, 5]', args: [[-3, 0, 2, -0.5, 5]], expected: [0, 0, 2, 0, 5], tolerance: 0.001 },
        { id: 't2', label: 'apply_relu([-1, -2]) == [0, 0]', args: [[-1, -2]], expected: [0, 0], tolerance: 0.001 },
        { id: 't3', label: 'apply_relu([4, 7]) == [4, 7]', args: [[4, 7]], expected: [4, 7], tolerance: 0.001 },
      ],
    },
    knowledgeCheck: [
      {
        id: 'kc-dl-1',
        question: 'What happens if you build a 10-layer neural network with no activation functions at all?',
        options: [
          'It trains 10x more accurately',
          'It collapses to the expressive power of a single linear layer',
          'It automatically classifies images',
          'It prevents overfitting completely',
        ],
        correctIndex: 1,
        explanation:
          'A composition of linear functions is still linear; nonlinear activations are what let deep networks represent curves.',
      },
      {
        id: 'kc-dl-2',
        question: 'Why is Sigmoid rarely used in deep hidden layers today?',
        options: [
          'Its gradient becomes nearly zero for large positive or negative inputs, slowing learning',
          'It can return negative numbers',
          'It only accepts integers',
          'It always outputs 0.5',
        ],
        correctIndex: 0,
        explanation:
          'Flat tails cause vanishing gradients during backpropagation; ReLU keeps a steady slope of 1 for positive values.',
      },
    ],
  },
  {
    id: 'dl-decision-boundaries',
    trackId: 'deep-learning',
    order: 10,
    title: 'Classification Boundaries and Generalization',
    summary:
      'Separate classes in feature space and balance model flexibility against overfitting.',
    durationMinutes: 20,
    difficulty: 'Advanced',
    simulationKind: 'decision-boundary',
    simulationTitle: '2D Decision Boundary & Threshold Lab',
    simulationCaption:
      'Tune the boundary angle, offset, and classification threshold to maximize classification accuracy across two overlapping classes.',
    concepts: [
      {
        heading: 'From scores to class decisions',
        body: 'A classifier outputs a probability between 0 and 1. Comparing that probability to a threshold (default 0.5) assigns class 1 or class 0—and raising or lowering the threshold trades off precision against recall.',
        codeExample: `preds = [1 if p >= threshold else 0 for p in probs]`,
        takeaway:
          'Choose the threshold based on real-world cost: fraud detection and medical screening rarely share the same cutoff.',
      },
      {
        heading: 'Spotting overfitting early',
        body: 'When training loss keeps dropping while validation loss climbs upward, your model is memorizing noise instead of learning transferable structure. Regularization, simpler models, or more data restore balance.',
        codeExample: `# Train acc: 99%, Val acc: 68%  -> Overfitting
# Train acc: 89%, Val acc: 87%  -> Healthy fit`,
        takeaway:
          'Always track validation metrics alongside training metrics—training score alone can hide memorization.',
      },
    ],
    exercise: {
      prompt:
        'Write `classification_accuracy(y_true, y_pred)` that returns the fraction of matching predictions (between 0.0 and 1.0).',
      functionName: 'classification_accuracy',
      starterCode: `def classification_accuracy(y_true, y_pred):
    # Return proportion of matching labels
    return 0.0`,
      solutionCode: `def classification_accuracy(y_true, y_pred):
    if len(y_true) == 0:
        return 0.0
    correct = sum(1 for a, p in zip(y_true, y_pred) if a == p)
    return correct / len(y_true)`,
      hint: 'Guard against an empty list (`if len(y_true) == 0: return 0.0`), count how many pairs `(a, p)` from `zip(y_true, y_pred)` satisfy `a == p`, then divide by `len(y_true)`.',
      tests: [
        { id: 't1', label: 'classification_accuracy([1, 0, 1, 1], [1, 0, 0, 1]) == 0.75', args: [[1, 0, 1, 1], [1, 0, 0, 1]], expected: 0.75, tolerance: 0.001 },
        { id: 't2', label: 'classification_accuracy([0, 0], [0, 0]) == 1.0', args: [[0, 0], [0, 0]], expected: 1.0, tolerance: 0.001 },
        { id: 't3', label: 'classification_accuracy([1, 1], [0, 0]) == 0.0', args: [[1, 1], [0, 0]], expected: 0.0, tolerance: 0.001 },
      ],
    },
    knowledgeCheck: [
      {
        id: 'kc-dl-3',
        question: 'Your model achieves 99% accuracy on training data and 64% on validation data. What is happening?',
        options: [
          'Underfitting — the model is too simple',
          'Overfitting — the model memorized training noise',
          'The validation set is too small to measure',
          'The learning rate is zero',
        ],
        correctIndex: 1,
        explanation:
          'A wide gap between high training performance and weak validation performance is the classic signature of overfitting.',
      },
      {
        id: 'kc-dl-4',
        question: 'If missing a positive case (false negative) is far costlier than a false alarm, how should you adjust the classification threshold?',
        options: [
          'Lower the threshold (for example, from 0.50 to 0.30) to catch more positives',
          'Raise the threshold to 0.95',
          'Remove the validation set',
          'Set all weights to zero',
        ],
        correctIndex: 0,
        explanation:
          'Lowering the probability cutoff increases recall so fewer true positive cases slip through undetected.',
      },
    ],
  },

  // TRACK 6: PRACTICAL PROJECTS
  {
    id: 'proj-house-price-pipeline',
    trackId: 'projects',
    order: 11,
    title: 'Project: House Price Predictor Pipeline',
    summary:
      'Combine weighted features and bias into a complete batch prediction pipeline and inspect residual error.',
    durationMinutes: 22,
    difficulty: 'Advanced',
    simulationKind: 'linear-regression',
    simulationTitle: 'Housing Price Regression Sandbox',
    simulationCaption:
      'Tune square-footage weight and base price intercept to evaluate real-time residual errors across neighborhood comps.',
    concepts: [
      {
        heading: 'Structuring an end-to-end predictor',
        body: 'Production models rarely predict one row at a time. A clean batch function takes a list of feature rows, a shared weight vector, and a bias scalar, returning one prediction per house.',
        codeExample: `def predict_batch(rows, weights, bias):
    return [sum(f * w for f, w in zip(row, weights)) + bias for row in rows]`,
        takeaway:
          'Separating preprocessing, scoring, and evaluation lets you swap models without rewriting downstream code.',
      },
      {
        heading: 'Sanity-checking predictions',
        body: 'Before shipping any regressor, check extreme inputs and compare against a dumb baseline (always predicting the training mean). Your model must beat the baseline meaningfully.',
        codeExample: `# Baseline MAE: $62,000
# Linear Model MAE: $24,500 -> Clear lift`,
        takeaway:
          'Always benchmark against a simple baseline so you know your pipeline actually adds value.',
      },
    ],
    exercise: {
      prompt:
        'Write `predict_prices(rows, weights, bias)` where `rows` is a list of numeric feature lists. Return a list of predicted prices where each prediction is `dot(row, weights) + bias`.',
      functionName: 'predict_prices',
      starterCode: `def predict_prices(rows, weights, bias):
    # Compute dot(row, weights) + bias for each row
    return []`,
      solutionCode: `def predict_prices(rows, weights, bias):
    return [sum(f * w for f, w in zip(row, weights)) + bias for row in rows]`,
      hint: 'For each `row` in `rows`, compute `sum(f * w for f, w in zip(row, weights)) + bias`.',
      tests: [
        {
          id: 't1',
          label: 'predict_prices([[10, 2], [20, 3]], [15, 10], 50) == [220, 380]',
          args: [[[10, 2], [20, 3]], [15, 10], 50],
          expected: [220, 380],
          tolerance: 0.01,
        },
        {
          id: 't2',
          label: 'predict_prices([[5, 1]], [20, 5], 10) == [115]',
          args: [[[5, 1]], [20, 5], 10],
          expected: [115],
          tolerance: 0.01,
        },
      ],
    },
    knowledgeCheck: [
      {
        id: 'kc-proj-1',
        question: 'Why should you measure a simple mean-prediction baseline before tuning a complex model?',
        options: [
          'It proves whether your features and model genuinely outperform a zero-effort guess',
          'It automatically increases dataset size',
          'It replaces the need for a test split',
          'It removes all missing values',
        ],
        correctIndex: 0,
        explanation:
          'A baseline anchors your evaluation metric so you can quantify real progress.',
      },
      {
        id: 'kc-proj-2',
        question: 'Which metric expresses house price prediction error in the same dollar units as the target?',
        options: ['Mean Squared Error (MSE)', 'Root Mean Squared Error (RMSE) or MAE', 'R-squared', 'Log loss'],
        correctIndex: 1,
        explanation:
          'RMSE and MAE preserve the original dollar units, making errors immediately interpretable for stakeholders.',
      },
    ],
  },
  {
    id: 'proj-churn-classifier',
    trackId: 'projects',
    order: 12,
    title: 'Project: Customer Churn Risk Scorer',
    summary:
      'Turn probability estimates into actionable retention flags and compute precision for targeted outreach.',
    durationMinutes: 22,
    difficulty: 'Advanced',
    simulationKind: 'decision-boundary',
    simulationTitle: 'Churn Threshold & Precision Trade-off Lab',
    simulationCaption:
      'Tune the decision boundary and threshold to balance catching at-risk accounts against outreach cost.',
    concepts: [
      {
        heading: 'Precision vs. Recall on imbalanced classes',
        body: 'If only 5% of customers cancel each month, a trivial model predicting "stays" for everyone gets 95% accuracy while catching zero churn. Precision measures how many flagged users truly churned.',
        codeExample: `tp = sum(1 for a, p in zip(y_true, y_pred) if a == 1 and p == 1)
fp = sum(1 for a, p in zip(y_true, y_pred) if a == 0 and p == 1)
precision = tp / (tp + fp) if (tp + fp) > 0 else 0.0`,
        takeaway:
          'Never judge an imbalanced classifier by accuracy alone—always inspect precision and recall.',
      },
      {
        heading: 'Actionable threshold rules',
        body: 'In practice, customer success teams have fixed outreach capacity. Choosing the probability threshold controls how many accounts enter the weekly retention queue.',
        codeExample: `flagged = [1 if prob >= 0.65 else 0 for prob in churn_probs]`,
        takeaway:
          'Tie your threshold directly to business constraints like team bandwidth or offer budget.',
      },
    ],
    exercise: {
      prompt:
        'Write `compute_precision(y_true, y_pred)` for binary labels (0 and 1). Return `TP / (TP + FP)`, or `0.0` if no positives were predicted.',
      functionName: 'compute_precision',
      starterCode: `def compute_precision(y_true, y_pred):
    # Return TP / (TP + FP), or 0.0 when TP + FP == 0
    return 0.0`,
      solutionCode: `def compute_precision(y_true, y_pred):
    tp = sum(1 for a, p in zip(y_true, y_pred) if a == 1 and p == 1)
    fp = sum(1 for a, p in zip(y_true, y_pred) if a == 0 and p == 1)
    return tp / (tp + fp) if (tp + fp) > 0 else 0.0`,
      hint: 'Count true positives (`a == 1 and p == 1`) and false positives (`a == 0 and p == 1`), and guard against `tp + fp == 0`.',
      tests: [
        { id: 't1', label: 'compute_precision([1, 0, 1, 0], [1, 1, 1, 0]) == 0.667', args: [[1, 0, 1, 0], [1, 1, 1, 0]], expected: 2 / 3, tolerance: 0.01 },
        { id: 't2', label: 'compute_precision([1, 0, 1], [1, 0, 1]) == 1.0', args: [[1, 0, 1], [1, 0, 1]], expected: 1.0, tolerance: 0.001 },
        { id: 't3', label: 'compute_precision([1, 1], [0, 0]) == 0.0', args: [[1, 1], [0, 0]], expected: 0.0, tolerance: 0.001 },
      ],
    },
    knowledgeCheck: [
      {
        id: 'kc-proj-3',
        question: 'In a dataset where 2% of transactions are fraudulent, why is 98% accuracy misleading?',
        options: [
          'Predicting "not fraud" for every transaction scores 98% accuracy while catching 0% of fraud',
          'Accuracy cannot be computed on binary classes',
          'Precision is always equal to accuracy',
          '98% accuracy always indicates overfitting',
        ],
        correctIndex: 0,
        explanation:
          'When classes are imbalanced, majority-class guessing looks strong on raw accuracy while completely failing the real goal.',
      },
      {
        id: 'kc-proj-4',
        question: 'If your model never predicts class 1 (TP = 0 and FP = 0), what should your precision helper return?',
        options: ['Raise a crash', 'Return 0.0 safely after checking the denominator', 'Return 100.0', 'Return None'],
        correctIndex: 1,
        explanation:
          'Guarding against zero predicted positives keeps evaluation pipelines stable across threshold sweeps.',
      },
    ],
  },
];

export function getLessonById(id: string): Lesson | undefined {
  return LESSONS.find((l) => l.id === id);
}

export function getTrackById(id: string): Track | undefined {
  return TRACKS.find((t) => t.id === id);
}

export function getLessonsByTrack(trackId: string): Lesson[] {
  return LESSONS.filter((l) => l.trackId === trackId).sort((a, b) => a.order - b.order);
}
