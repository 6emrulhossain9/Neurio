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
 * Lightweight, safe Python-subset transpiler to JS for our educational exercises.
 * Supports: def, return, if/elif/else, for loops, list comprehensions, generator sums,
 * ternary `a if cond else b`, Python built-ins (len, sum, min, max, sorted, zip, abs, round, range),
 * negative indexing (`arr[-1]`, `arr[-2]`), exponentiation `**`, `is None`, `is not None`, `and`, `or`, `not`.
 */
function transformExpression(rawExpr: string): string {
  let expr = rawExpr.trim();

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

  // Convert negative indexing like arr[-1] -> arr.at(-1)
  expr = expr.replace(/([a-zA-Z_][a-zA-Z0-9_]*)\[\s*(-\d+)\s*\]/g, '$1.at($2)');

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
  // Match top-level `valTrue if cond else valFalse` without breaking comprehensions
  const match = expr.match(/^(.+?)\s+if\s+(.+?)\s+else\s+(.+)$/);
  if (!match) return expr;
  const [, truePart, condPart, falsePart] = match;
  // Avoid matching inside unclosed parens/brackets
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

  // Verify the outer [ matches the final ]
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
  // Match `sum(body for vars in iter [if cond])`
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
    // Find matching closing paren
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
      result += `sum(${inner})`;
    }
    i = end + 1;
  }
  return result;
}

function transpilePythonFunction(code: string, expectedFnName: string): { jsBody: string; params: string[] } | { error: string } {
  // Strip comments and empty lines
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
    if (indent === 0) break; // Next top-level statement
    bodyLines.push({ indent, text: withoutComment.trim() });
  }

  if (bodyLines.length === 0) {
    return { error: 'Your function body is empty. Add a `return` statement.' };
  }

  const jsLines: string[] = [];
  const indentStack: number[] = [bodyLines[0].indent];
  const declaredVars = new Set<string>(params);

  for (const item of bodyLines) {
    while (indentStack.length > 1 && item.indent < indentStack[indentStack.length - 1]) {
      indentStack.pop();
      jsLines.push('}');
    }

    const stmt = item.text;

    if (stmt.startsWith('return ')) {
      jsLines.push(`return ${transformExpression(stmt.slice(7))};`);
    } else if (stmt === 'return') {
      jsLines.push('return null;');
    } else if (stmt.startsWith('if ') && stmt.endsWith(':')) {
      const cond = transformExpression(stmt.slice(3, -1));
      jsLines.push(`if (${cond}) {`);
      indentStack.push(item.indent + 4);
    } else if (stmt.startsWith('elif ') && stmt.endsWith(':')) {
      const cond = transformExpression(stmt.slice(5, -1));
      jsLines.push(`else if (${cond}) {`);
      indentStack.push(item.indent + 4);
    } else if (stmt === 'else:') {
      jsLines.push('else {');
      indentStack.push(item.indent + 4);
    } else if (stmt.startsWith('for ') && stmt.endsWith(':')) {
      const forMatch = stmt.match(/^for\s+([a-zA-Z_][a-zA-Z0-9_]*(?:\s*,\s*[a-zA-Z_][a-zA-Z0-9_]*)?)\s+in\s+(.+):$/);
      if (!forMatch) {
        return { error: `Unsupported for-loop syntax: \`${stmt}\`` };
      }
      const varPart = forMatch[1].includes(',') ? `[${forMatch[1]}]` : forMatch[1];
      const iterPart = transformExpression(forMatch[2]);
      jsLines.push(`for (const ${varPart} of ${iterPart}) {`);
      indentStack.push(item.indent + 4);
    } else if (stmt.includes('+=')) {
      const [lhs, rhs] = stmt.split('+=');
      jsLines.push(`${lhs.trim()} += ${transformExpression(rhs)};`);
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
  abs: (x: number) => Math.abs(x),
  round: (x: number, digits = 0) => {
    const factor = 10 ** digits;
    return Math.round(x * factor) / factor;
  },
  range: (start: number, stop?: number) => {
    const a = stop === undefined ? 0 : start;
    const b = stop === undefined ? start : stop;
    const out: number[] = [];
    for (let i = a; i < b; i += 1) out.push(i);
    return out;
  },
  math: {
    exp: Math.exp,
    sqrt: Math.sqrt,
    log: Math.log,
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
      // Deep clone args so mutating inputs cannot corrupt test cases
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
