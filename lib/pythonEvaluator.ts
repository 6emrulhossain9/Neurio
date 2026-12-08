import { CodingExercise } from './types';

export interface TestCaseResult {
  id: string;
  label: string;
  passed: boolean;
  expected: string;
  actual: string;
  error?: string;
}

export interface EvaluationResult {
  passedAll: boolean;
  results: TestCaseResult[];
  syntaxError?: string;
  feedback: string;
}

function deepEqualWithTolerance(actual: unknown, expected: unknown, tol = 1e-6): boolean {
  if (typeof actual === 'number' && typeof expected === 'number') {
    if (Number.isNaN(actual) || Number.isNaN(expected)) return false;
    return Math.abs(actual - expected) <= tol;
  }
  if (Array.isArray(actual) && Array.isArray(expected)) {
    if (actual.length !== expected.length) return false;
    return actual.every((item, idx) => deepEqualWithTolerance(item, expected[idx], tol));
  }
  return actual === expected;
}

function formatValue(value: unknown): string {
  if (value === undefined) return 'None';
  if (value === null) return 'None';
  if (typeof value === 'number') {
    return Number.isInteger(value) ? String(value) : Number(value.toFixed(4)).toString();
  }
  if (Array.isArray(value)) {
    return `[${value.map(formatValue).join(', ')}]`;
  }
  return String(value);
}

/**
 * Python-compatible slicing helper: supports arr[a:b], arr[:b], arr[a:], arr[-2:], arr[::-1]
 */
function pySlice<T>(seq: T[] | string, start?: number | null, stop?: number | null, step?: number | null): T[] | string {
  const isStr = typeof seq === 'string';
  const arr = isStr ? seq.split('') : seq;
  const len = arr.length;
  const st = step === undefined || step === null ? 1 : step;
  if (st === 0) throw new Error('Slice step cannot be zero');

  let s: number;
  let e: number;

  if (st > 0) {
    s = start === undefined || start === null ? 0 : start < 0 ? Math.max(0, len + start) : Math.min(len, start);
    e = stop === undefined || stop === null ? len : stop < 0 ? Math.max(0, len + stop) : Math.min(len, stop);
    const out: unknown[] = [];
    for (let i = s; i < e; i += st) out.push(arr[i]);
    return isStr ? (out as string[]).join('') : (out as T[]);
  } else {
    s = start === undefined || start === null ? len - 1 : start < 0 ? Math.max(-1, len + start) : Math.min(len - 1, start);
    e = stop === undefined || stop === null ? -1 : stop < 0 ? Math.max(-1, len + stop) : Math.min(len - 1, stop);
    const out: unknown[] = [];
    for (let i = s; i > e; i += st) out.push(arr[i]);
    return isStr ? (out as string[]).join('') : (out as T[]);
  }
}

/**
 * Convert Python integer floor division `a // b` safely without colliding with JS `//` comments.
 */
function transformFloorDivision(expr: string): string {
  // Replace simple operand // operand repeatedly (handles expressions like `len(nums) // 2` or `(a + b) // 2`)
  let current = expr;
  const floorPattern =
    /(\([^()]+\)|[a-zA-Z_][a-zA-Z0-9_]*(?:\([^()]*\))?|\d+(?:\.\d+)?)\s*\/\/\s*(\([^()]+\)|[a-zA-Z_][a-zA-Z0-9_]*(?:\([^()]*\))?|\d+(?:\.\d+)?)/;
  let guard = 0;
  while (floorPattern.test(current) && guard < 10) {
    current = current.replace(floorPattern, 'Math.floor(($1) / ($2))');
    guard += 1;
  }
  return current;
}

/**
 * Convert Python slicing syntax like `arr[1:4]`, `arr[-2:]`, `sorted(nums)[-2:]`, `arr[::-1]`
 * into `__pySlice(target, start, stop, step)`.
 */
function transformSlicing(expr: string): string {
  let current = expr;
  const sliceRegex =
    /([a-zA-Z_][a-zA-Z0-9_]*(?:\([^()]*\))?)\[\s*([^:\]]*)\s*:\s*([^:\]]*)\s*(?::\s*([^\]]*))?\s*\]/;
  let guard = 0;
  while (sliceRegex.test(current) && guard < 10) {
    current = current.replace(sliceRegex, (_m, target: string, start: string, stop: string, step?: string) => {
      const s = start.trim() ? start.trim() : 'null';
      const e = stop.trim() ? stop.trim() : 'null';
      const st = step && step.trim() ? step.trim() : 'null';
      return `__pySlice(${target}, ${s}, ${e}, ${st})`;
    });
    guard += 1;
  }
  return current;
}

/**
 * Lightweight, safe Python-subset transpiler to JS for our educational exercises.
 * Supports: def, return, if/elif/else, for/while loops, pass/break/continue,
 * list comprehensions, generator sums, slicing (`arr[a:b]`, `arr[-2:]`, `arr[::-1]`),
 * floor division `//`, compound assignments (`+=`, `-=`, `*=`, `/=`),
 * ternary `a if cond else b`, Python built-ins (len, sum, min, max, sorted, zip, enumerate,
 * abs, round, range, int, float, list, bool, str), negative indexing (`arr[-1]`),
 * exponentiation `**`, `is None`, `is not None`, `and`, `or`, `not`.
 */
function transformExpression(rawExpr: string): string {
  let expr = rawExpr.trim();

  // Handle Python keyword argument `sorted(xs, reverse=True/False)`
  expr = expr.replace(/sorted\(\s*([^,]+?)\s*,\s*reverse\s*=\s*(True|False|true|false)\s*\)/g, 'sorted($1, $2)');

  // Replace Python constants & logical operators outside simple identifiers
  expr = expr
    .replace(/\bNone\b/g, 'null')
    .replace(/\bTrue\b/g, 'true')
    .replace(/\bFalse\b/g, 'false')
    .replace(/\bis\s+not\s+null\b/g, '!== null')
    .replace(/\bis\s+null\b/g, '=== null')
    .replace(/\band\b/g, '&&')
    .replace(/\bor\b/g, '||')
    .replace(/\bnot\s+/g, '!');

  // Handle floor division `//` BEFORE anything else could confuse it
  expr = transformFloorDivision(expr);

  // Handle Python slicing `arr[1:4]`, `arr[-2:]`, `arr[::-1]`
  expr = transformSlicing(expr);

  // Convert negative indexing like arr[-1] -> arr.at(-1)
  expr = expr.replace(/([a-zA-Z_][a-zA-Z0-9_]*(?:\([^()]*\))?)\[\s*(-\d+)\s*\]/g, '$1.at($2)');

  // Handle generator inside sum(...): sum(body for vars in iter [if cond]) BEFORE comprehensions
  expr = transformGeneratorSum(expr);

  // Handle list comprehension: [body for var in iter if cond]
  expr = transformComprehensions(expr);

  // Handle Python inline ternary: A if COND else B
  expr = transformInlineTernary(expr);

  // Handle == / != (use strict JS equality safely)
  expr = expr.replace(/(?<![=!<>])==(?!=)/g, '===').replace(/!=(?!=)/g, '!==');

  return expr;
}

function transformInlineTernary(expr: string): string {
  const match = expr.match(/^(.+?)\s+if\s+(.+?)\s+else\s+(.+)$/);
  if (!match) return expr;
  const [, truePart, condPart, falsePart] = match;
  if (hasUnbalancedDelimiters(truePart) || hasUnbalancedDelimiters(condPart)) {
    return expr;
  }
  return `((${transformExpression(condPart)}) ? (${transformExpression(truePart)}) : (${transformExpression(falsePart)}))`;
}

function hasUnbalancedDelimiters(str: string): boolean {
  let depth = 0;
  for (const ch of str) {
    if (ch === '(' || ch === '[') depth += 1;
    else if (ch === ')' || ch === ']') depth -= 1;
    if (depth < 0) return true;
  }
  return depth !== 0;
}

function findTopLevelKeyword(str: string, keyword: string): number {
  let depth = 0;
  for (let i = 0; i <= str.length - keyword.length; i += 1) {
    const ch = str[i];
    if (ch === '(' || ch === '[') depth += 1;
    else if (ch === ')' || ch === ']') depth -= 1;
    if (depth === 0 && str.startsWith(keyword, i)) {
      return i;
    }
  }
  return -1;
}

function transformComprehensions(expr: string): string {
  const trimmed = expr.trim();
  if (!trimmed.startsWith('[') || !trimmed.endsWith(']')) {
    return expr;
  }

  let depth = 0;
  for (let i = 0; i < trimmed.length - 1; i += 1) {
    if (trimmed[i] === '[') depth += 1;
    else if (trimmed[i] === ']') {
      depth -= 1;
      if (depth === 0) return expr;
    }
  }

  const inner = trimmed.slice(1, -1);
  const forIdx = findTopLevelKeyword(inner, ' for ');
  if (forIdx === -1) return expr;

  const bodyPart = inner.slice(0, forIdx).trim();
  const afterFor = inner.slice(forIdx + 5);
  const inIdx = findTopLevelKeyword(afterFor, ' in ');
  if (inIdx === -1) return expr;

  const varsPart = afterFor.slice(0, inIdx).trim();
  const afterIn = afterFor.slice(inIdx + 4);
  const ifIdx = findTopLevelKeyword(afterIn, ' if ');

  const iterPart = (ifIdx === -1 ? afterIn : afterIn.slice(0, ifIdx)).trim();
  const condPart = ifIdx === -1 ? null : afterIn.slice(ifIdx + 4).trim();

  const varList = varsPart.includes(',') ? `[${varsPart}]` : varsPart;
  const cleanIter = transformExpression(iterPart);
  const cleanBody = transformExpression(bodyPart);

  if (condPart) {
    const cleanCond = transformExpression(condPart);
    return `(${cleanIter}).filter((${varList}) => (${cleanCond})).map((${varList}) => (${cleanBody}))`;
  }
  return `(${cleanIter}).map((${varList}) => (${cleanBody}))`;
}

function transformGeneratorSum(expr: string): string {
  const sumIdx = expr.indexOf('sum(');
  if (sumIdx === -1) return expr;

  let result = '';
  let i = 0;
  while (i < expr.length) {
    const next = expr.indexOf('sum(', i);
    if (next === -1) {
      result += expr.slice(i);
      break;
    }
    result += expr.slice(i, next);
    let depth = 0;
    let end = next + 3;
    for (let j = next + 3; j < expr.length; j += 1) {
      if (expr[j] === '(') depth += 1;
      else if (expr[j] === ')') {
        depth -= 1;
        if (depth === 0) {
          end = j;
          break;
        }
      }
    }
    const inner = expr.slice(next + 4, end);
    const genMatch = inner.match(
      /^(.+?)\s+for\s+([a-zA-Z_][a-zA-Z0-9_]*(?:\s*,\s*[a-zA-Z_][a-zA-Z0-9_]*)?)\s+in\s+(.+?)(?:\s+if\s+(.+))?$/
    );
    if (genMatch) {
      const [, body, vars, iter, cond] = genMatch;
      const varList = vars.includes(',') ? `[${vars}]` : vars;
      const cleanIter = transformExpression(iter);
      const cleanBody = transformExpression(body);
      if (cond) {
        const cleanCond = transformExpression(cond);
        result += `sum((${cleanIter}).filter((${varList}) => (${cleanCond})).map((${varList}) => (${cleanBody})))`;
      } else {
        result += `sum((${cleanIter}).map((${varList}) => (${cleanBody})))`;
      }
    } else {
      result += `sum(${transformExpression(inner)})`;
    }
    i = end + 1;
  }
  return result;
}

function transpilePythonFunction(
  code: string,
  expectedFnName: string
): { jsBody: string; params: string[] } | { error: string } {
  const rawLines = code.replace(/\r\n/g, '\n').split('\n');
  const defIndex = rawLines.findIndex((line) => line.trim().startsWith(`def ${expectedFnName}`));
  if (defIndex === -1) {
    return {
      error: `Expected function definition \`def ${expectedFnName}(...):\` was not found.`,
    };
  }

  const defLine = rawLines[defIndex].trim();
  const defMatch = defLine.match(/^def\s+([a-zA-Z_][a-zA-Z0-9_]*)\s*\(([^)]*)\)\s*:\s*$/);
  if (!defMatch) {
    return {
      error: `Check the function header syntax on line ${defIndex + 1}. It should end with a colon \`:\`.`,
    };
  }

  const params = defMatch[2]
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);

  const bodyLines: { indent: number; text: string }[] = [];
  for (let i = defIndex + 1; i < rawLines.length; i += 1) {
    const line = rawLines[i];
    const withoutComment = line.replace(/#.*$/, '');
    if (!withoutComment.trim()) continue;
    const indentMatch = withoutComment.match(/^(\s*)/);
    const indent = indentMatch ? indentMatch[1].replace(/\t/g, '    ').length : 0;
    if (indent === 0) break;
    bodyLines.push({ indent, text: withoutComment.trim() });
  }

  if (bodyLines.length === 0) {
    return { error: 'Your function body is empty. Add a `return` statement.' };
  }

  const jsLines: string[] = [];
  // Track actual indent levels dynamically so 2-space and 4-space indentation both work cleanly
  const indentStack: number[] = [bodyLines[0].indent];
  let expectingBlockIndent = false;
  const declaredVars = new Set<string>(params);

  for (const item of bodyLines) {
    if (expectingBlockIndent) {
      if (item.indent > indentStack[indentStack.length - 1]) {
        indentStack.push(item.indent);
      }
      expectingBlockIndent = false;
    }

    while (indentStack.length > 1 && item.indent < indentStack[indentStack.length - 1]) {
      indentStack.pop();
      jsLines.push('}');
    }

    const stmt = item.text;

    if (stmt === 'pass') {
      jsLines.push('/* pass */');
    } else if (stmt === 'break' || stmt === 'continue') {
      jsLines.push(`${stmt};`);
    } else if (stmt.startsWith('return ')) {
      jsLines.push(`return ${transformExpression(stmt.slice(7))};`);
    } else if (stmt === 'return') {
      jsLines.push('return null;');
    } else if (stmt.startsWith('if ') && stmt.endsWith(':')) {
      const cond = transformExpression(stmt.slice(3, -1));
      jsLines.push(`if (${cond}) {`);
      expectingBlockIndent = true;
    } else if (stmt.startsWith('elif ') && stmt.endsWith(':')) {
      const cond = transformExpression(stmt.slice(5, -1));
      jsLines.push(`else if (${cond}) {`);
      expectingBlockIndent = true;
    } else if (stmt === 'else:') {
      jsLines.push('else {');
      expectingBlockIndent = true;
    } else if (stmt.startsWith('while ') && stmt.endsWith(':')) {
      const cond = transformExpression(stmt.slice(6, -1));
      jsLines.push(`while (${cond}) {`);
      expectingBlockIndent = true;
    } else if (stmt.startsWith('for ') && stmt.endsWith(':')) {
      const forMatch = stmt.match(
        /^for\s+([a-zA-Z_][a-zA-Z0-9_]*(?:\s*,\s*[a-zA-Z_][a-zA-Z0-9_]*)?)\s+in\s+(.+):$/
      );
      if (!forMatch) {
        return { error: `Unsupported for-loop syntax: \`${stmt}\`` };
      }
      const varPart = forMatch[1].includes(',') ? `[${forMatch[1]}]` : forMatch[1];
      const iterPart = transformExpression(forMatch[2]);
      jsLines.push(`for (const ${varPart} of ${iterPart}) {`);
      expectingBlockIndent = true;
    } else if (/^([a-zA-Z_][a-zA-Z0-9_]*)\s*(\+=|-=|\*=|\/=)\s*(.+)$/.test(stmt)) {
      const compMatch = stmt.match(/^([a-zA-Z_][a-zA-Z0-9_]*)\s*(\+=|-=|\*=|\/=)\s*(.+)$/);
      if (compMatch) {
        jsLines.push(`${compMatch[1]} ${compMatch[2]} ${transformExpression(compMatch[3])};`);
      }
    } else if (/^([a-zA-Z_][a-zA-Z0-9_]*(?:\s*,\s*[a-zA-Z_][a-zA-Z0-9_]*)?)\s*=\s*(?!=)(.+)$/.test(stmt)) {
      const assignMatch = stmt.match(
        /^([a-zA-Z_][a-zA-Z0-9_]*(?:\s*,\s*[a-zA-Z_][a-zA-Z0-9_]*)?)\s*=\s*(?!=)(.+)$/
      );
      if (assignMatch) {
        const lhs = assignMatch[1].trim();
        const rhs = assignMatch[2].trim();
        if (lhs.includes(',')) {
          const names = lhs.split(',').map((n) => n.trim());
          names.forEach((n) => declaredVars.add(n));
          jsLines.push(`let [${names.join(', ')}] = ${transformExpression(rhs)};`);
        } else if (declaredVars.has(lhs)) {
          jsLines.push(`${lhs} = ${transformExpression(rhs)};`);
        } else {
          declaredVars.add(lhs);
          jsLines.push(`let ${lhs} = ${transformExpression(rhs)};`);
        }
      }
    } else if (/^[a-zA-Z_][a-zA-Z0-9_]*\.append\((.+)\)$/.test(stmt)) {
      const appendMatch = stmt.match(/^([a-zA-Z_][a-zA-Z0-9_]*)\.append\((.+)\)$/);
      if (appendMatch) {
        jsLines.push(`${appendMatch[1]}.push(${transformExpression(appendMatch[2])});`);
      }
    } else {
      jsLines.push(`${transformExpression(stmt)};`);
    }
  }

  while (indentStack.length > 1) {
    indentStack.pop();
    jsLines.push('}');
  }

  return { jsBody: jsLines.join('\n'), params };
}

// Safe Python-like runtime helpers exposed to the transpiled function
const PY_BUILTINS = {
  __pySlice: pySlice,
  len: (x: unknown) => (Array.isArray(x) || typeof x === 'string' ? x.length : 0),
  sum: (arr: number[]) => arr.reduce((acc, v) => acc + v, 0),
  min: (...args: unknown[]) => {
    const arr = args.length === 1 && Array.isArray(args[0]) ? (args[0] as number[]) : (args as number[]);
    return Math.min(...arr);
  },
  max: (...args: unknown[]) => {
    const arr = args.length === 1 && Array.isArray(args[0]) ? (args[0] as number[]) : (args as number[]);
    return Math.max(...arr);
  },
  sorted: (arr: number[], reverse = false) => {
    const copy = [...arr].sort((a, b) => a - b);
    return reverse ? copy.reverse() : copy;
  },
  zip: (a: unknown[], b: unknown[]) => {
    const length = Math.min(a.length, b.length);
    const pairs: [unknown, unknown][] = [];
    for (let i = 0; i < length; i += 1) {
      pairs.push([a[i], b[i]]);
    }
    return pairs;
  },
  enumerate: (arr: unknown[], start = 0) => arr.map((item, idx) => [idx + start, item]),
  abs: (x: number) => Math.abs(x),
  int: (x: unknown) => Math.trunc(Number(x)),
  float: (x: unknown) => Number(x),
  bool: (x: unknown) => Boolean(x),
  str: (x: unknown) => String(x),
  list: (x: unknown) => (Array.isArray(x) ? [...x] : typeof x === 'string' ? x.split('') : []),
  round: (x: number, digits = 0) => {
    const factor = 10 ** digits;
    return Math.round(x * factor) / factor;
  },
  range: (start: number, stop?: number, step = 1) => {
    const a = stop === undefined ? 0 : start;
    const b = stop === undefined ? start : stop;
    const out: number[] = [];
    if (step > 0) {
      for (let i = a; i < b; i += step) out.push(i);
    } else if (step < 0) {
      for (let i = a; i > b; i += step) out.push(i);
    }
    return out;
  },
  math: {
    exp: Math.exp,
    sqrt: Math.sqrt,
    log: Math.log,
    floor: Math.floor,
    ceil: Math.ceil,
    pow: Math.pow,
  },
};

export function evaluatePythonExercise(
  code: string,
  exercise: CodingExercise
): EvaluationResult {
  const blockedPatterns = /\b(window|document|fetch|eval|Function|globalThis|process|require|import\s*\()\b/;
  if (blockedPatterns.test(code)) {
    return {
      passedAll: false,
      results: [],
      syntaxError: 'Please use standard Python syntax for this exercise.',
      feedback: 'Stick to Python built-ins like sum, len, min, max, sorted, zip, and list comprehensions.',
    };
  }

  const transpiled = transpilePythonFunction(code, exercise.functionName);
  if ('error' in transpiled) {
    return {
      passedAll: false,
      results: [],
      syntaxError: transpiled.error,
      feedback: transpiled.error,
    };
  }

  let compiledFn: (...args: unknown[]) => unknown;
  try {
    const builtinNames = Object.keys(PY_BUILTINS);
    const builtinValues = Object.values(PY_BUILTINS);
    const factory = new Function(
      ...builtinNames,
      `return function(${transpiled.params.join(', ')}) {\n"use strict";\n${transpiled.jsBody}\n};`
    );
    compiledFn = factory(...builtinValues) as (...args: unknown[]) => unknown;
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Syntax error in Python code';
    return {
      passedAll: false,
      results: [],
      syntaxError: `Could not parse your Python code (${message}).`,
      feedback: 'Check parentheses, colons, indentation, and variable names, then run tests again.',
    };
  }

  const results: TestCaseResult[] = exercise.tests.map((testCase) => {
    try {
      const clonedArgs = JSON.parse(JSON.stringify(testCase.args)) as unknown[];
      const actual = compiledFn(...clonedArgs);
      const passed = deepEqualWithTolerance(
        actual,
        testCase.expected,
        testCase.tolerance ?? 1e-6
      );
      return {
        id: testCase.id,
        label: testCase.label,
        passed,
        expected: formatValue(testCase.expected),
        actual: formatValue(actual),
      };
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Runtime error';
      return {
        id: testCase.id,
        label: testCase.label,
        passed: false,
        expected: formatValue(testCase.expected),
        actual: 'Error',
        error: errorMsg,
      };
    }
  });

  const passedCount = results.filter((r) => r.passed).length;
  const passedAll = passedCount === results.length && results.length > 0;

  let feedback: string;
  if (passedAll) {
    feedback = `All ${results.length} tests passed. Your implementation handles both standard and edge cases cleanly.`;
  } else {
    const firstFail = results.find((r) => !r.passed);
    feedback = firstFail?.error
      ? `Runtime error on ${firstFail.label}: ${firstFail.error}.`
      : `${passedCount} of ${results.length} tests passed. Check ${firstFail?.label} (got ${firstFail?.actual}, expected ${firstFail?.expected}).`;
  }

  return {
    passedAll,
    results,
    feedback,
  };
}
