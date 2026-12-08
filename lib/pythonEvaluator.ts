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

// Strict sandbox resource limits (zero eval / zero new Function)
export const PYTHON_SANDBOX_LIMITS = {
  MAX_CODE_LENGTH: 8_000,
  MAX_STEPS_PER_TEST: 25_000,
  MAX_TIME_MS: 250,
  MAX_RECURSION_DEPTH: 64,
  MAX_COLLECTION_SIZE: 10_000,
  MAX_EXPONENT_ABS: 1_000,
} as const;

type PyValue = number | string | boolean | null | PyValue[] | PyObject;

interface PyObject {
  __pyType: 'module' | 'function';
  name: string;
  members?: Record<string, PyCallable | number>;
  params?: string[];
  body?: Stmt[];
  closure?: Env;
}

type PyCallable = (
  args: PyValue[],
  kwargs: Record<string, PyValue>,
  ctx: ExecContext
) => PyValue;

class SandboxError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SandboxError';
  }
}

class ParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ParseError';
  }
}

class ReturnSignal {
  constructor(public value: PyValue) {}
}

class BreakSignal {}
class ContinueSignal {}

// ==================== LEXER ====================

type TokenType =
  | 'NUMBER'
  | 'STRING'
  | 'IDENT'
  | 'KEYWORD'
  | 'OP'
  | 'LPAREN'
  | 'RPAREN'
  | 'LBRACKET'
  | 'RBRACKET'
  | 'COLON'
  | 'COMMA'
  | 'DOT'
  | 'NEWLINE'
  | 'INDENT'
  | 'DEDENT'
  | 'EOF';

interface Token {
  type: TokenType;
  value: string;
  line: number;
}

const KEYWORDS = new Set([
  'def',
  'return',
  'if',
  'elif',
  'else',
  'for',
  'in',
  'while',
  'break',
  'continue',
  'pass',
  'and',
  'or',
  'not',
  'is',
  'True',
  'False',
  'None',
  'import',
  'from',
  'as',
  'lambda',
]);

const TWO_CHAR_OPS = new Set([
  '//',
  '**',
  '==',
  '!=',
  '<=',
  '>=',
  '+=',
  '-=',
  '*=',
  '/=',
  '%=',
]);

const THREE_CHAR_OPS = new Set(['//=']);

const ONE_CHAR_OPS = new Set(['+', '-', '*', '/', '%', '<', '>', '=']);

function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  const indentStack: number[] = [0];
  const lines = source.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  let parenDepth = 0;

  for (let lineIdx = 0; lineIdx < lines.length; lineIdx += 1) {
    const lineNum = lineIdx + 1;
    const rawLine = lines[lineIdx];

    // Check if line is blank or comment-only
    let pos = 0;
    let indent = 0;
    while (pos < rawLine.length && (rawLine[pos] === ' ' || rawLine[pos] === '\t')) {
      indent += rawLine[pos] === '\t' ? 4 : 1;
      pos += 1;
    }

    if (pos >= rawLine.length || rawLine[pos] === '#') {
      continue;
    }

    // Handle indentation only outside parentheses/brackets
    if (parenDepth === 0) {
      const currentIndent = indentStack[indentStack.length - 1];
      if (indent > currentIndent) {
        indentStack.push(indent);
        tokens.push({ type: 'INDENT', value: '', line: lineNum });
      } else if (indent < currentIndent) {
        while (indentStack.length > 1 && indent < indentStack[indentStack.length - 1]) {
          indentStack.pop();
          tokens.push({ type: 'DEDENT', value: '', line: lineNum });
        }
        if (indent !== indentStack[indentStack.length - 1]) {
          throw new ParseError(`Indentation error on line ${lineNum}.`);
        }
      }
    }

    while (pos < rawLine.length) {
      const ch = rawLine[pos];

      if (ch === ' ' || ch === '\t') {
        pos += 1;
        continue;
      }

      if (ch === '#') {
        break;
      }

      // String literal
      if (ch === '"' || ch === "'") {
        const quote = ch;
        pos += 1;
        let str = '';
        let closed = false;
        while (pos < rawLine.length) {
          const c = rawLine[pos];
          if (c === '\\' && pos + 1 < rawLine.length) {
            const next = rawLine[pos + 1];
            if (next === 'n') str += '\n';
            else if (next === 't') str += '\t';
            else str += next;
            pos += 2;
            continue;
          }
          if (c === quote) {
            closed = true;
            pos += 1;
            break;
          }
          str += c;
          pos += 1;
        }
        if (!closed) {
          throw new ParseError(`Unterminated string literal on line ${lineNum}.`);
        }
        tokens.push({ type: 'STRING', value: str, line: lineNum });
        continue;
      }

      // Number literal
      if (
        (ch >= '0' && ch <= '9') ||
        (ch === '.' && pos + 1 < rawLine.length && rawLine[pos + 1] >= '0' && rawLine[pos + 1] <= '9')
      ) {
        let end = pos;
        let seenDot = false;
        while (end < rawLine.length) {
          const c = rawLine[end];
          if (c >= '0' && c <= '9') {
            end += 1;
          } else if (c === '.' && !seenDot) {
            seenDot = true;
            end += 1;
          } else {
            break;
          }
        }
        // Scientific notation e.g. 1e-6
        if (
          end < rawLine.length &&
          (rawLine[end] === 'e' || rawLine[end] === 'E')
        ) {
          let expEnd = end + 1;
          if (rawLine[expEnd] === '+' || rawLine[expEnd] === '-') expEnd += 1;
          const digitStart = expEnd;
          while (expEnd < rawLine.length && rawLine[expEnd] >= '0' && rawLine[expEnd] <= '9') {
            expEnd += 1;
          }
          if (expEnd > digitStart) {
            end = expEnd;
          }
        }
        tokens.push({ type: 'NUMBER', value: rawLine.slice(pos, end), line: lineNum });
        pos = end;
        continue;
      }

      // Identifier or keyword
      if ((ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || ch === '_') {
        let end = pos + 1;
        while (
          end < rawLine.length &&
          ((rawLine[end] >= 'a' && rawLine[end] <= 'z') ||
            (rawLine[end] >= 'A' && rawLine[end] <= 'Z') ||
            (rawLine[end] >= '0' && rawLine[end] <= '9') ||
            rawLine[end] === '_')
        ) {
          end += 1;
        }
        const word = rawLine.slice(pos, end);
        tokens.push({
          type: KEYWORDS.has(word) ? 'KEYWORD' : 'IDENT',
          value: word,
          line: lineNum,
        });
        pos = end;
        continue;
      }

      // Delimiters
      if (ch === '(') {
        parenDepth += 1;
        tokens.push({ type: 'LPAREN', value: ch, line: lineNum });
        pos += 1;
        continue;
      }
      if (ch === ')') {
        parenDepth = Math.max(0, parenDepth - 1);
        tokens.push({ type: 'RPAREN', value: ch, line: lineNum });
        pos += 1;
        continue;
      }
      if (ch === '[') {
        parenDepth += 1;
        tokens.push({ type: 'LBRACKET', value: ch, line: lineNum });
        pos += 1;
        continue;
      }
      if (ch === ']') {
        parenDepth = Math.max(0, parenDepth - 1);
        tokens.push({ type: 'RBRACKET', value: ch, line: lineNum });
        pos += 1;
        continue;
      }
      if (ch === ':') {
        tokens.push({ type: 'COLON', value: ch, line: lineNum });
        pos += 1;
        continue;
      }
      if (ch === ',') {
        tokens.push({ type: 'COMMA', value: ch, line: lineNum });
        pos += 1;
        continue;
      }
      if (ch === '.') {
        tokens.push({ type: 'DOT', value: ch, line: lineNum });
        pos += 1;
        continue;
      }

      // Operators (3-char, 2-char, 1-char)
      const three = rawLine.slice(pos, pos + 3);
      if (THREE_CHAR_OPS.has(three)) {
        tokens.push({ type: 'OP', value: three, line: lineNum });
        pos += 3;
        continue;
      }
      const two = rawLine.slice(pos, pos + 2);
      if (TWO_CHAR_OPS.has(two)) {
        tokens.push({ type: 'OP', value: two, line: lineNum });
        pos += 2;
        continue;
      }
      if (ONE_CHAR_OPS.has(ch)) {
        tokens.push({ type: 'OP', value: ch, line: lineNum });
        pos += 1;
        continue;
      }

      throw new ParseError(`Unsupported character '${ch}' on line ${lineNum}.`);
    }

    if (parenDepth === 0) {
      tokens.push({ type: 'NEWLINE', value: '\n', line: lineNum });
    }
  }

  while (indentStack.length > 1) {
    indentStack.pop();
    tokens.push({ type: 'DEDENT', value: '', line: lines.length });
  }
  tokens.push({ type: 'EOF', value: '', line: lines.length });
  return tokens;
}

// ==================== AST TYPES ====================

type Target =
  | { kind: 'name'; name: string }
  | { kind: 'tuple'; elements: Target[] }
  | { kind: 'subscript'; target: Expr; index: Expr };

type Stmt =
  | { kind: 'def'; name: string; params: string[]; body: Stmt[]; line: number }
  | { kind: 'return'; value: Expr | null; line: number }
  | { kind: 'if'; branches: { test: Expr; body: Stmt[] }[]; elseBody: Stmt[]; line: number }
  | { kind: 'while'; test: Expr; body: Stmt[]; line: number }
  | { kind: 'for'; target: Target; iter: Expr; body: Stmt[]; line: number }
  | { kind: 'assign'; target: Target; value: Expr; line: number }
  | { kind: 'augAssign'; target: Target; op: string; value: Expr; line: number }
  | { kind: 'expr'; expr: Expr; line: number }
  | { kind: 'break'; line: number }
  | { kind: 'continue'; line: number }
  | { kind: 'pass'; line: number }
  | { kind: 'import'; module: string; alias: string; names?: string[]; line: number };

interface CompClause {
  target: Target;
  iter: Expr;
  ifs: Expr[];
}

type Expr =
  | { kind: 'literal'; value: number | string | boolean | null }
  | { kind: 'name'; name: string }
  | { kind: 'list'; elements: Expr[] }
  | { kind: 'tuple'; elements: Expr[] }
  | { kind: 'unary'; op: string; operand: Expr }
  | { kind: 'binary'; op: string; left: Expr; right: Expr }
  | { kind: 'boolOp'; op: 'and' | 'or'; values: Expr[] }
  | { kind: 'compare'; left: Expr; ops: string[]; comparators: Expr[] }
  | { kind: 'ternary'; test: Expr; body: Expr; orelse: Expr }
  | { kind: 'call'; callee: Expr; args: Expr[]; kwargs: { name: string; value: Expr }[] }
  | { kind: 'attr'; object: Expr; attr: string }
  | { kind: 'subscript'; target: Expr; index: Expr }
  | { kind: 'slice'; target: Expr; start: Expr | null; stop: Expr | null; step: Expr | null }
  | { kind: 'listComp'; elt: Expr; clauses: CompClause[] }
  | { kind: 'lambda'; params: string[]; body: Expr };

// ==================== PARSER ====================

class Parser {
  private pos = 0;

  constructor(private readonly tokens: Token[]) {}

  private peek(offset = 0): Token {
    return this.tokens[Math.min(this.pos + offset, this.tokens.length - 1)];
  }

  private advance(): Token {
    const tok = this.peek();
    if (this.pos < this.tokens.length - 1) this.pos += 1;
    return tok;
  }

  private match(type: TokenType, value?: string): boolean {
    const tok = this.peek();
    if (tok.type === type && (value === undefined || tok.value === value)) {
      this.advance();
      return true;
    }
    return false;
  }

  private expect(type: TokenType, value?: string, errMsg?: string): Token {
    const tok = this.peek();
    if (tok.type === type && (value === undefined || tok.value === value)) {
      return this.advance();
    }
    throw new ParseError(
      errMsg ?? `Unexpected token '${tok.value || tok.type}' on line ${tok.line}.`
    );
  }

  private skipNewlines(): void {
    while (this.peek().type === 'NEWLINE') {
      this.advance();
    }
  }

  parseProgram(): Stmt[] {
    const stmts: Stmt[] = [];
    this.skipNewlines();
    while (this.peek().type !== 'EOF') {
      stmts.push(this.parseStmt());
      this.skipNewlines();
    }
    return stmts;
  }

  private parseBlock(): Stmt[] {
    this.expect('NEWLINE', undefined, `Expected newline after ':' on line ${this.peek().line}.`);
    this.skipNewlines();
    this.expect('INDENT', undefined, `Expected indented block on line ${this.peek().line}.`);
    const stmts: Stmt[] = [];
    this.skipNewlines();
    while (this.peek().type !== 'DEDENT' && this.peek().type !== 'EOF') {
      stmts.push(this.parseStmt());
      this.skipNewlines();
    }
    if (this.peek().type === 'DEDENT') {
      this.advance();
    }
    return stmts;
  }

  private parseStmt(): Stmt {
    const tok = this.peek();
    if (tok.type === 'KEYWORD') {
      if (tok.value === 'def') return this.parseDef();
      if (tok.value === 'if') return this.parseIf();
      if (tok.value === 'while') return this.parseWhile();
      if (tok.value === 'for') return this.parseFor();
      if (tok.value === 'return') return this.parseReturn();
      if (tok.value === 'break') {
        this.advance();
        this.consumeStmtEnd();
        return { kind: 'break', line: tok.line };
      }
      if (tok.value === 'continue') {
        this.advance();
        this.consumeStmtEnd();
        return { kind: 'continue', line: tok.line };
      }
      if (tok.value === 'pass') {
        this.advance();
        this.consumeStmtEnd();
        return { kind: 'pass', line: tok.line };
      }
      if (tok.value === 'import' || tok.value === 'from') {
        return this.parseImport();
      }
    }
    return this.parseSimpleStmt();
  }

  private consumeStmtEnd(): void {
    if (this.peek().type === 'NEWLINE') {
      this.advance();
    } else if (this.peek().type !== 'EOF' && this.peek().type !== 'DEDENT') {
      throw new ParseError(`Unexpected token '${this.peek().value}' on line ${this.peek().line}.`);
    }
  }

  private parseImport(): Stmt {
    const startTok = this.advance();
    if (startTok.value === 'import') {
      const mod = this.expect('IDENT', undefined, `Expected module name on line ${startTok.line}.`);
      let alias = mod.value;
      if (this.match('KEYWORD', 'as')) {
        alias = this.expect('IDENT').value;
      }
      this.consumeStmtEnd();
      return { kind: 'import', module: mod.value, alias, line: startTok.line };
    }
    // from X import a, b
    const mod = this.expect('IDENT', undefined, `Expected module name on line ${startTok.line}.`);
    this.expect('KEYWORD', 'import', `Expected 'import' on line ${startTok.line}.`);
    const names: string[] = [];
    names.push(this.expect('IDENT').value);
    while (this.match('COMMA')) {
      names.push(this.expect('IDENT').value);
    }
    this.consumeStmtEnd();
    return { kind: 'import', module: mod.value, alias: mod.value, names, line: startTok.line };
  }

  private parseDef(): Stmt {
    const defTok = this.expect('KEYWORD', 'def');
    const nameTok = this.expect('IDENT', undefined, `Expected function name on line ${defTok.line}.`);
    this.expect('LPAREN', undefined, `Expected '(' after function name on line ${defTok.line}.`);
    const params: string[] = [];
    if (this.peek().type !== 'RPAREN') {
      params.push(this.expect('IDENT', undefined, `Expected parameter name on line ${defTok.line}.`).value);
      while (this.match('COMMA')) {
        if (this.peek().type === 'RPAREN') break;
        params.push(this.expect('IDENT', undefined, `Expected parameter name on line ${defTok.line}.`).value);
      }
    }
    this.expect('RPAREN', undefined, `Expected ')' on line ${defTok.line}.`);
    this.expect('COLON', undefined, `Check the function header syntax on line ${defTok.line}. It should end with a colon ':'.`);
    const body = this.parseBlock();
    return { kind: 'def', name: nameTok.value, params, body, line: defTok.line };
  }

  private parseIf(): Stmt {
    const ifTok = this.expect('KEYWORD', 'if');
    const branches: { test: Expr; body: Stmt[] }[] = [];
    const test = this.parseExpr();
    this.expect('COLON', undefined, `Expected ':' after if condition on line ${ifTok.line}.`);
    branches.push({ test, body: this.parseBlock() });

    this.skipNewlines();
    while (this.peek().type === 'KEYWORD' && this.peek().value === 'elif') {
      const elifTok = this.advance();
      const elifTest = this.parseExpr();
      this.expect('COLON', undefined, `Expected ':' after elif condition on line ${elifTok.line}.`);
      branches.push({ test: elifTest, body: this.parseBlock() });
      this.skipNewlines();
    }

    let elseBody: Stmt[] = [];
    if (this.peek().type === 'KEYWORD' && this.peek().value === 'else') {
      const elseTok = this.advance();
      this.expect('COLON', undefined, `Expected ':' after else on line ${elseTok.line}.`);
      elseBody = this.parseBlock();
    }

    return { kind: 'if', branches, elseBody, line: ifTok.line };
  }

  private parseWhile(): Stmt {
    const whileTok = this.expect('KEYWORD', 'while');
    const test = this.parseExpr();
    this.expect('COLON', undefined, `Expected ':' after while condition on line ${whileTok.line}.`);
    const body = this.parseBlock();
    return { kind: 'while', test, body, line: whileTok.line };
  }

  private parseFor(): Stmt {
    const forTok = this.expect('KEYWORD', 'for');
    const target = this.parseTargetList();
    this.expect('KEYWORD', 'in', `Expected 'in' in for loop on line ${forTok.line}.`);
    const iter = this.parseExpr();
    this.expect('COLON', undefined, `Expected ':' after for loop header on line ${forTok.line}.`);
    const body = this.parseBlock();
    return { kind: 'for', target, iter, body, line: forTok.line };
  }

  private parseReturn(): Stmt {
    const retTok = this.expect('KEYWORD', 'return');
    if (this.peek().type === 'NEWLINE' || this.peek().type === 'EOF' || this.peek().type === 'DEDENT') {
      this.consumeStmtEnd();
      return { kind: 'return', value: null, line: retTok.line };
    }
    const value = this.parseTupleOrExpr();
    this.consumeStmtEnd();
    return { kind: 'return', value, line: retTok.line };
  }

  private parseSimpleStmt(): Stmt {
    const startLine = this.peek().line;
    const expr = this.parseTupleOrExpr();

    const next = this.peek();
    if (next.type === 'OP' && next.value === '=') {
      this.advance();
      const target = this.exprToTarget(expr, startLine);
      const value = this.parseTupleOrExpr();
      this.consumeStmtEnd();
      return { kind: 'assign', target, value, line: startLine };
    }

    if (
      next.type === 'OP' &&
      (next.value === '+=' ||
        next.value === '-=' ||
        next.value === '*=' ||
        next.value === '/=' ||
        next.value === '//=' ||
        next.value === '%=')
    ) {
      const op = this.advance().value;
      const target = this.exprToTarget(expr, startLine);
      const value = this.parseExpr();
      this.consumeStmtEnd();
      return { kind: 'augAssign', target, op, value, line: startLine };
    }

    this.consumeStmtEnd();
    return { kind: 'expr', expr, line: startLine };
  }

  private parseTargetList(): Target {
    const first = this.parseSingleTarget();
    if (this.peek().type !== 'COMMA') return first;
    const elements: Target[] = [first];
    while (this.match('COMMA')) {
      if (this.peek().type === 'KEYWORD' && this.peek().value === 'in') break;
      elements.push(this.parseSingleTarget());
    }
    return { kind: 'tuple', elements };
  }

  private parseSingleTarget(): Target {
    if (this.match('LPAREN')) {
      const inner = this.parseTargetList();
      this.expect('RPAREN');
      return inner;
    }
    const nameTok = this.expect('IDENT', undefined, `Expected variable name on line ${this.peek().line}.`);
    return { kind: 'name', name: nameTok.value };
  }

  private exprToTarget(expr: Expr, line: number): Target {
    if (expr.kind === 'name') return { kind: 'name', name: expr.name };
    if (expr.kind === 'tuple') {
      return {
        kind: 'tuple',
        elements: expr.elements.map((e) => this.exprToTarget(e, line)),
      };
    }
    if (expr.kind === 'subscript') {
      return { kind: 'subscript', target: expr.target, index: expr.index };
    }
    throw new ParseError(`Invalid assignment target on line ${line}.`);
  }

  private parseTupleOrExpr(): Expr {
    const first = this.parseExpr();
    if (this.peek().type !== 'COMMA') return first;
    const elements: Expr[] = [first];
    while (this.match('COMMA')) {
      if (
        this.peek().type === 'NEWLINE' ||
        this.peek().type === 'EOF' ||
        this.peek().type === 'RPAREN' ||
        (this.peek().type === 'OP' && this.peek().value === '=')
      ) {
        break;
      }
      elements.push(this.parseExpr());
    }
    return { kind: 'tuple', elements };
  }

  private parseExpr(): Expr {
    if (this.peek().type === 'KEYWORD' && this.peek().value === 'lambda') {
      this.advance();
      const params: string[] = [];
      if (this.peek().type !== 'COLON') {
        params.push(this.expect('IDENT').value);
        while (this.match('COMMA')) {
          params.push(this.expect('IDENT').value);
        }
      }
      this.expect('COLON');
      const body = this.parseExpr();
      return { kind: 'lambda', params, body };
    }
    const body = this.parseOr();
    if (this.peek().type === 'KEYWORD' && this.peek().value === 'if') {
      this.advance();
      const test = this.parseOr();
      this.expect('KEYWORD', 'else', `Expected 'else' in conditional expression on line ${this.peek().line}.`);
      const orelse = this.parseExpr();
      return { kind: 'ternary', test, body, orelse };
    }
    return body;
  }

  private parseOr(): Expr {
    const values: Expr[] = [this.parseAnd()];
    while (this.match('KEYWORD', 'or')) {
      values.push(this.parseAnd());
    }
    return values.length === 1 ? values[0] : { kind: 'boolOp', op: 'or', values };
  }

  private parseAnd(): Expr {
    const values: Expr[] = [this.parseNot()];
    while (this.match('KEYWORD', 'and')) {
      values.push(this.parseNot());
    }
    return values.length === 1 ? values[0] : { kind: 'boolOp', op: 'and', values };
  }

  private parseNot(): Expr {
    if (this.match('KEYWORD', 'not')) {
      return { kind: 'unary', op: 'not', operand: this.parseNot() };
    }
    return this.parseComparison();
  }

  private parseComparison(): Expr {
    const left = this.parseAdditive();
    const ops: string[] = [];
    const comparators: Expr[] = [];

    while (true) {
      const tok = this.peek();
      if (
        tok.type === 'OP' &&
        (tok.value === '==' ||
          tok.value === '!=' ||
          tok.value === '<' ||
          tok.value === '<=' ||
          tok.value === '>' ||
          tok.value === '>=')
      ) {
        ops.push(this.advance().value);
        comparators.push(this.parseAdditive());
      } else if (tok.type === 'KEYWORD' && tok.value === 'in') {
        this.advance();
        ops.push('in');
        comparators.push(this.parseAdditive());
      } else if (
        tok.type === 'KEYWORD' &&
        tok.value === 'not' &&
        this.peek(1).type === 'KEYWORD' &&
        this.peek(1).value === 'in'
      ) {
        this.advance();
        this.advance();
        ops.push('not in');
        comparators.push(this.parseAdditive());
      } else if (tok.type === 'KEYWORD' && tok.value === 'is') {
        this.advance();
        if (this.match('KEYWORD', 'not')) {
          ops.push('is not');
        } else {
          ops.push('is');
        }
        comparators.push(this.parseAdditive());
      } else {
        break;
      }
    }

    if (ops.length === 0) return left;
    return { kind: 'compare', left, ops, comparators };
  }

  private parseAdditive(): Expr {
    let left = this.parseMultiplicative();
    while (this.peek().type === 'OP' && (this.peek().value === '+' || this.peek().value === '-')) {
      const op = this.advance().value;
      const right = this.parseMultiplicative();
      left = { kind: 'binary', op, left, right };
    }
    return left;
  }

  private parseMultiplicative(): Expr {
    let left = this.parseUnary();
    while (
      this.peek().type === 'OP' &&
      (this.peek().value === '*' ||
        this.peek().value === '/' ||
        this.peek().value === '//' ||
        this.peek().value === '%')
    ) {
      const op = this.advance().value;
      const right = this.parseUnary();
      left = { kind: 'binary', op, left, right };
    }
    return left;
  }

  private parseUnary(): Expr {
    if (this.peek().type === 'OP' && (this.peek().value === '+' || this.peek().value === '-')) {
      const op = this.advance().value;
      return { kind: 'unary', op, operand: this.parseUnary() };
    }
    return this.parsePower();
  }

  private parsePower(): Expr {
    const left = this.parsePostfix();
    if (this.peek().type === 'OP' && this.peek().value === '**') {
      this.advance();
      const right = this.parseUnary();
      return { kind: 'binary', op: '**', left, right };
    }
    return left;
  }

  private parsePostfix(): Expr {
    let expr = this.parsePrimary();
    while (true) {
      if (this.match('LPAREN')) {
        const args: Expr[] = [];
        const kwargs: { name: string; value: Expr }[] = [];
        if (this.peek().type !== 'RPAREN') {
          while (true) {
            // Keyword argument: ident = expr
            if (
              this.peek().type === 'IDENT' &&
              this.peek(1).type === 'OP' &&
              this.peek(1).value === '='
            ) {
              const name = this.advance().value;
              this.advance(); // '='
              kwargs.push({ name, value: this.parseExpr() });
            } else {
              const first = this.parseExpr();
              // Generator expression as sole call argument: sum(x * x for x in xs if cond)
              if (this.peek().type === 'KEYWORD' && this.peek().value === 'for') {
                const clauses = this.parseCompClauses();
                args.push({ kind: 'listComp', elt: first, clauses });
              } else {
                args.push(first);
              }
            }
            if (!this.match('COMMA')) break;
            if (this.peek().type === 'RPAREN') break;
          }
        }
        this.expect('RPAREN', undefined, `Expected ')' on line ${this.peek().line}.`);
        expr = { kind: 'call', callee: expr, args, kwargs };
      } else if (this.match('LBRACKET')) {
        // Subscript or slice: a[i], a[start:stop], a[start:stop:step]
        let start: Expr | null = null;
        if (this.peek().type !== 'COLON') {
          start = this.parseExpr();
        }
        if (this.match('COLON')) {
          let stop: Expr | null = null;
          let step: Expr | null = null;
          if (this.peek().type !== 'COLON' && this.peek().type !== 'RBRACKET') {
            stop = this.parseExpr();
          }
          if (this.match('COLON')) {
            if (this.peek().type !== 'RBRACKET') {
              step = this.parseExpr();
            }
          }
          this.expect('RBRACKET', undefined, `Expected ']' after slice on line ${this.peek().line}.`);
          expr = { kind: 'slice', target: expr, start, stop, step };
        } else {
          this.expect('RBRACKET', undefined, `Expected ']' after index on line ${this.peek().line}.`);
          if (!start) {
            throw new ParseError(`Missing index expression on line ${this.peek().line}.`);
          }
          expr = { kind: 'subscript', target: expr, index: start };
        }
      } else if (this.match('DOT')) {
        const attrTok = this.expect('IDENT', undefined, `Expected attribute name after '.' on line ${this.peek().line}.`);
        expr = { kind: 'attr', object: expr, attr: attrTok.value };
      } else {
        break;
      }
    }
    return expr;
  }

  private parseCompClauses(): CompClause[] {
    const clauses: CompClause[] = [];
    while (this.peek().type === 'KEYWORD' && this.peek().value === 'for') {
      this.advance();
      const target = this.parseTargetList();
      this.expect('KEYWORD', 'in', `Expected 'in' inside comprehension on line ${this.peek().line}.`);
      const iter = this.parseOr();
      const ifs: Expr[] = [];
      while (this.peek().type === 'KEYWORD' && this.peek().value === 'if') {
        this.advance();
        ifs.push(this.parseOr());
      }
      clauses.push({ target, iter, ifs });
    }
    return clauses;
  }

  private parsePrimary(): Expr {
    const tok = this.peek();

    if (tok.type === 'NUMBER') {
      this.advance();
      return { kind: 'literal', value: Number(tok.value) };
    }
    if (tok.type === 'STRING') {
      this.advance();
      return { kind: 'literal', value: tok.value };
    }
    if (tok.type === 'KEYWORD') {
      if (tok.value === 'True') {
        this.advance();
        return { kind: 'literal', value: true };
      }
      if (tok.value === 'False') {
        this.advance();
        return { kind: 'literal', value: false };
      }
      if (tok.value === 'None') {
        this.advance();
        return { kind: 'literal', value: null };
      }
    }
    if (tok.type === 'IDENT') {
      this.advance();
      return { kind: 'name', name: tok.value };
    }
    if (this.match('LPAREN')) {
      if (this.match('RPAREN')) {
        return { kind: 'tuple', elements: [] };
      }
      const first = this.parseExpr();
      if (this.peek().type === 'KEYWORD' && this.peek().value === 'for') {
        const clauses = this.parseCompClauses();
        this.expect('RPAREN');
        return { kind: 'listComp', elt: first, clauses };
      }
      if (this.match('COMMA')) {
        const elements: Expr[] = [first];
        while (this.peek().type !== 'RPAREN') {
          elements.push(this.parseExpr());
          if (!this.match('COMMA')) break;
        }
        this.expect('RPAREN');
        return { kind: 'tuple', elements };
      }
      this.expect('RPAREN', undefined, `Expected ')' on line ${tok.line}.`);
      return first;
    }
    if (this.match('LBRACKET')) {
      if (this.match('RBRACKET')) {
        return { kind: 'list', elements: [] };
      }
      const first = this.parseExpr();
      if (this.peek().type === 'KEYWORD' && this.peek().value === 'for') {
        const clauses = this.parseCompClauses();
        this.expect('RBRACKET', undefined, `Expected ']' after list comprehension on line ${tok.line}.`);
        return { kind: 'listComp', elt: first, clauses };
      }
      const elements: Expr[] = [first];
      while (this.match('COMMA')) {
        if (this.peek().type === 'RBRACKET') break;
        elements.push(this.parseExpr());
      }
      this.expect('RBRACKET', undefined, `Expected ']' on line ${tok.line}.`);
      return { kind: 'list', elements };
    }

    throw new ParseError(`Unexpected token '${tok.value || tok.type}' on line ${tok.line}.`);
  }
}

// ==================== INTERPRETER ====================

class Env {
  private readonly vars = new Map<string, PyValue>();

  constructor(private readonly parent: Env | null = null) {}

  get(name: string): PyValue | undefined {
    if (this.vars.has(name)) return this.vars.get(name);
    return this.parent?.get(name);
  }

  has(name: string): boolean {
    return this.vars.has(name) || Boolean(this.parent?.has(name));
  }

  setLocal(name: string, value: PyValue): void {
    this.vars.set(name, value);
  }
}

interface ExecContext {
  steps: number;
  startTime: number;
  depth: number;
}

function tick(ctx: ExecContext): void {
  ctx.steps += 1;
  if (ctx.steps > PYTHON_SANDBOX_LIMITS.MAX_STEPS_PER_TEST) {
    throw new SandboxError(
      'Execution stopped: loop or step limit exceeded. Check for an infinite loop.'
    );
  }
  if ((ctx.steps & 127) === 0 && Date.now() - ctx.startTime > PYTHON_SANDBOX_LIMITS.MAX_TIME_MS) {
    throw new SandboxError(
      'Execution timed out: code exceeded the safe time limit. Check for an infinite loop.'
    );
  }
}

function isTruthy(val: PyValue): boolean {
  if (val === null || val === false || val === 0 || val === '') return false;
  if (Array.isArray(val)) return val.length > 0;
  return true;
}

function pyEqual(a: PyValue, b: PyValue): boolean {
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    return a.every((v, i) => pyEqual(v, b[i]));
  }
  if (typeof a === 'number' && typeof b === 'boolean') return a === (b ? 1 : 0);
  if (typeof a === 'boolean' && typeof b === 'number') return (a ? 1 : 0) === b;
  return a === b;
}

function asNumber(val: PyValue, context: string): number {
  if (typeof val === 'number') return val;
  if (typeof val === 'boolean') return val ? 1 : 0;
  throw new SandboxError(`TypeError: expected a number for ${context}.`);
}

function asIterable(val: PyValue): PyValue[] {
  if (Array.isArray(val)) return val;
  if (typeof val === 'string') return val.split('');
  throw new SandboxError('TypeError: object is not iterable.');
}

function pySlice(
  seq: PyValue[] | string,
  start: number | null,
  stop: number | null,
  step: number | null
): PyValue[] | string {
  const isStr = typeof seq === 'string';
  const arr: PyValue[] = isStr ? seq.split('') : seq;
  const len = arr.length;
  const st = step === null ? 1 : step;
  if (st === 0) throw new SandboxError('ValueError: slice step cannot be zero.');

  const out: PyValue[] = [];
  if (st > 0) {
    const s = start === null ? 0 : start < 0 ? Math.max(0, len + start) : Math.min(len, start);
    const e = stop === null ? len : stop < 0 ? Math.max(0, len + stop) : Math.min(len, stop);
    for (let i = s; i < e; i += st) {
      out.push(arr[i]);
    }
  } else {
    const s = start === null ? len - 1 : start < 0 ? Math.max(-1, len + start) : Math.min(len - 1, start);
    const e = stop === null ? -1 : stop < 0 ? Math.max(-1, len + stop) : Math.min(len - 1, stop);
    for (let i = s; i > e; i += st) {
      out.push(arr[i]);
    }
  }
  return isStr ? (out as string[]).join('') : out;
}

const SAFE_MATH_MODULE: PyObject = {
  __pyType: 'module',
  name: 'math',
  members: {
    pi: Math.PI,
    e: Math.E,
    exp: (args) => Math.exp(asNumber(args[0], 'math.exp')),
    sqrt: (args) => {
      const n = asNumber(args[0], 'math.sqrt');
      if (n < 0) throw new SandboxError('ValueError: math domain error in sqrt.');
      return Math.sqrt(n);
    },
    log: (args) => {
      const n = asNumber(args[0], 'math.log');
      if (n <= 0) throw new SandboxError('ValueError: math domain error in log.');
      return args.length > 1 ? Math.log(n) / Math.log(asNumber(args[1], 'math.log')) : Math.log(n);
    },
    floor: (args) => Math.floor(asNumber(args[0], 'math.floor')),
    ceil: (args) => Math.ceil(asNumber(args[0], 'math.ceil')),
    fabs: (args) => Math.abs(asNumber(args[0], 'math.fabs')),
    pow: (args) => {
      const base = asNumber(args[0], 'math.pow');
      const exp = asNumber(args[1], 'math.pow');
      if (Math.abs(exp) > PYTHON_SANDBOX_LIMITS.MAX_EXPONENT_ABS) {
        throw new SandboxError('OverflowError: exponent exceeds safe sandbox limit.');
      }
      return Math.pow(base, exp);
    },
  },
};

function createBuiltins(): Map<string, PyCallable | PyObject> {
  const map = new Map<string, PyCallable | PyObject>();

  map.set('math', SAFE_MATH_MODULE);

  map.set('len', (args) => {
    if (args.length !== 1) throw new SandboxError('TypeError: len() takes exactly 1 argument.');
    const v = args[0];
    if (Array.isArray(v) || typeof v === 'string') return v.length;
    throw new SandboxError('TypeError: object has no len().');
  });

  map.set('sum', (args) => {
    if (args.length < 1 || args.length > 2) throw new SandboxError('TypeError: sum() takes 1 or 2 arguments.');
    const items = asIterable(args[0]);
    let total = args.length === 2 ? asNumber(args[1], 'sum start') : 0;
    for (const item of items) {
      total += asNumber(item, 'sum');
    }
    return total;
  });

  map.set('min', (args) => {
    const items = args.length === 1 && Array.isArray(args[0]) ? args[0] : args;
    if (items.length === 0) throw new SandboxError('ValueError: min() arg is an empty sequence.');
    let best = asNumber(items[0], 'min');
    for (let i = 1; i < items.length; i += 1) {
      const n = asNumber(items[i], 'min');
      if (n < best) best = n;
    }
    return best;
  });

  map.set('max', (args) => {
    const items = args.length === 1 && Array.isArray(args[0]) ? args[0] : args;
    if (items.length === 0) throw new SandboxError('ValueError: max() arg is an empty sequence.');
    let best = asNumber(items[0], 'max');
    for (let i = 1; i < items.length; i += 1) {
      const n = asNumber(items[i], 'max');
      if (n > best) best = n;
    }
    return best;
  });

  map.set('sorted', (args, kwargs) => {
    if (args.length < 1) throw new SandboxError('TypeError: sorted() requires an iterable.');
    const copy = [...asIterable(args[0])];
    const reverse = Boolean(kwargs.reverse ?? args[1] ?? false);
    copy.sort((a, b) => {
      if (typeof a === 'number' && typeof b === 'number') return a - b;
      return String(a).localeCompare(String(b));
    });
    if (reverse) copy.reverse();
    return copy;
  });

  map.set('zip', (args) => {
    if (args.length === 0) return [];
    const lists = args.map(asIterable);
    const minLen = Math.min(...lists.map((l) => l.length));
    const out: PyValue[] = [];
    for (let i = 0; i < minLen; i += 1) {
      out.push(lists.map((l) => l[i]));
    }
    return out;
  });

  map.set('enumerate', (args, kwargs) => {
    if (args.length < 1) throw new SandboxError('TypeError: enumerate() requires an iterable.');
    const items = asIterable(args[0]);
    const start = kwargs.start !== undefined ? asNumber(kwargs.start, 'enumerate start') : args[1] !== undefined ? asNumber(args[1], 'enumerate start') : 0;
    return items.map((item, idx) => [idx + start, item]);
  });

  map.set('abs', (args) => Math.abs(asNumber(args[0], 'abs')));

  map.set('round', (args) => {
    const n = asNumber(args[0], 'round');
    const digits = args[1] !== undefined ? Math.trunc(asNumber(args[1], 'round digits')) : 0;
    const factor = 10 ** Math.min(12, Math.max(-12, digits));
    return Math.round(n * factor) / factor;
  });

  map.set('int', (args) => {
    const v = args[0];
    if (typeof v === 'number') return Math.trunc(v);
    if (typeof v === 'boolean') return v ? 1 : 0;
    if (typeof v === 'string') {
      const parsed = Number.parseInt(v.trim(), 10);
      if (Number.isNaN(parsed)) throw new SandboxError(`ValueError: invalid literal for int(): '${v}'.`);
      return parsed;
    }
    throw new SandboxError('TypeError: cannot convert value to int.');
  });

  map.set('float', (args) => {
    const v = args[0];
    if (typeof v === 'number') return v;
    if (typeof v === 'boolean') return v ? 1.0 : 0.0;
    if (typeof v === 'string') {
      const parsed = Number(v.trim());
      if (Number.isNaN(parsed)) throw new SandboxError(`ValueError: could not convert string to float: '${v}'.`);
      return parsed;
    }
    throw new SandboxError('TypeError: cannot convert value to float.');
  });

  map.set('bool', (args) => isTruthy(args[0] ?? false));
  map.set('str', (args) => formatValue(args[0] ?? ''));
  map.set('list', (args) => (args.length === 0 ? [] : [...asIterable(args[0])]));

  map.set('range', (args) => {
    if (args.length < 1 || args.length > 3) {
      throw new SandboxError('TypeError: range() takes 1 to 3 integer arguments.');
    }
    const a = args.length === 1 ? 0 : Math.trunc(asNumber(args[0], 'range'));
    const b = args.length === 1 ? Math.trunc(asNumber(args[0], 'range')) : Math.trunc(asNumber(args[1], 'range'));
    const step = args.length === 3 ? Math.trunc(asNumber(args[2], 'range')) : 1;
    if (step === 0) throw new SandboxError('ValueError: range() arg 3 must not be zero.');
    const count = step > 0 ? Math.max(0, Math.ceil((b - a) / step)) : Math.max(0, Math.ceil((a - b) / -step));
    if (count > PYTHON_SANDBOX_LIMITS.MAX_COLLECTION_SIZE) {
      throw new SandboxError(
        `MemoryError: range size (${count}) exceeds safe sandbox limit of ${PYTHON_SANDBOX_LIMITS.MAX_COLLECTION_SIZE}.`
      );
    }
    const out: number[] = [];
    if (step > 0) {
      for (let i = a; i < b; i += step) out.push(i);
    } else {
      for (let i = a; i > b; i += step) out.push(i);
    }
    return out;
  });

  return map;
}

const BUILTINS = createBuiltins();

function assignTarget(target: Target, value: PyValue, env: Env, ctx: ExecContext): void {
  if (target.kind === 'name') {
    env.setLocal(target.name, value);
    return;
  }
  if (target.kind === 'tuple') {
    const items = asIterable(value);
    if (items.length !== target.elements.length) {
      throw new SandboxError(
        `ValueError: expected ${target.elements.length} values to unpack, got ${items.length}.`
      );
    }
    for (let i = 0; i < target.elements.length; i += 1) {
      assignTarget(target.elements[i], items[i], env, ctx);
    }
    return;
  }
  if (target.kind === 'subscript') {
    const container = evalExpr(target.target, env, ctx);
    const rawIdx = Math.trunc(asNumber(evalExpr(target.index, env, ctx), 'index'));
    if (!Array.isArray(container)) {
      throw new SandboxError('TypeError: object does not support item assignment.');
    }
    const idx = rawIdx < 0 ? container.length + rawIdx : rawIdx;
    if (idx < 0 || idx >= container.length) {
      throw new SandboxError('IndexError: list assignment index out of range.');
    }
    container[idx] = value;
  }
}

function evalBinaryOp(op: string, left: PyValue, right: PyValue): PyValue {
  if (op === '+') {
    if (Array.isArray(left) && Array.isArray(right)) {
      if (left.length + right.length > PYTHON_SANDBOX_LIMITS.MAX_COLLECTION_SIZE) {
        throw new SandboxError('MemoryError: list size exceeds safe sandbox limit.');
      }
      return [...left, ...right];
    }
    if (typeof left === 'string' && typeof right === 'string') {
      if (left.length + right.length > PYTHON_SANDBOX_LIMITS.MAX_COLLECTION_SIZE) {
        throw new SandboxError('MemoryError: string size exceeds safe sandbox limit.');
      }
      return left + right;
    }
    return asNumber(left, '+') + asNumber(right, '+');
  }
  if (op === '-') return asNumber(left, '-') - asNumber(right, '-');
  if (op === '*') {
    if (Array.isArray(left) && typeof right === 'number') {
      const count = Math.max(0, Math.trunc(right));
      if (left.length * count > PYTHON_SANDBOX_LIMITS.MAX_COLLECTION_SIZE) {
        throw new SandboxError('MemoryError: repeated list exceeds safe sandbox limit.');
      }
      const out: PyValue[] = [];
      for (let i = 0; i < count; i += 1) out.push(...left);
      return out;
    }
    if (typeof left === 'number' && Array.isArray(right)) {
      return evalBinaryOp('*', right, left);
    }
    if (typeof left === 'string' && typeof right === 'number') {
      const count = Math.max(0, Math.trunc(right));
      if (left.length * count > PYTHON_SANDBOX_LIMITS.MAX_COLLECTION_SIZE) {
        throw new SandboxError('MemoryError: repeated string exceeds safe sandbox limit.');
      }
      return left.repeat(count);
    }
    return asNumber(left, '*') * asNumber(right, '*');
  }
  if (op === '/') {
    const denom = asNumber(right, '/');
    if (denom === 0) throw new SandboxError('ZeroDivisionError: division by zero.');
    return asNumber(left, '/') / denom;
  }
  if (op === '//') {
    const denom = asNumber(right, '//');
    if (denom === 0) throw new SandboxError('ZeroDivisionError: integer division or modulo by zero.');
    return Math.floor(asNumber(left, '//') / denom);
  }
  if (op === '%') {
    const denom = asNumber(right, '%');
    if (denom === 0) throw new SandboxError('ZeroDivisionError: integer division or modulo by zero.');
    const num = asNumber(left, '%');
    return ((num % denom) + denom) % denom;
  }
  if (op === '**') {
    const base = asNumber(left, '**');
    const exp = asNumber(right, '**');
    if (Math.abs(exp) > PYTHON_SANDBOX_LIMITS.MAX_EXPONENT_ABS) {
      throw new SandboxError('OverflowError: exponent exceeds safe sandbox limit.');
    }
    return Math.pow(base, exp);
  }
  throw new SandboxError(`Unsupported operator '${op}'.`);
}

function evalCompareOp(op: string, left: PyValue, right: PyValue): boolean {
  switch (op) {
    case '==':
      return pyEqual(left, right);
    case '!=':
      return !pyEqual(left, right);
    case 'is':
      return left === right;
    case 'is not':
      return left !== right;
    case '<':
      return asNumber(left, '<') < asNumber(right, '<');
    case '<=':
      return asNumber(left, '<=') <= asNumber(right, '<=');
    case '>':
      return asNumber(left, '>') > asNumber(right, '>');
    case '>=':
      return asNumber(left, '>=') >= asNumber(right, '>=');
    case 'in': {
      if (typeof right === 'string' && typeof left === 'string') {
        return right.includes(left);
      }
      return asIterable(right).some((item) => pyEqual(item, left));
    }
    case 'not in':
      return !evalCompareOp('in', left, right);
    default:
      throw new SandboxError(`Unsupported comparison '${op}'.`);
  }
}

function callPyFunction(
  fn: PyObject,
  args: PyValue[],
  kwargs: Record<string, PyValue>,
  ctx: ExecContext
): PyValue {
  if (ctx.depth >= PYTHON_SANDBOX_LIMITS.MAX_RECURSION_DEPTH) {
    throw new SandboxError('RecursionError: maximum recursion depth exceeded.');
  }
  const params = fn.params ?? [];
  const fnEnv = new Env(fn.closure ?? null);
  for (let i = 0; i < params.length; i += 1) {
    const p = params[i];
    if (i < args.length) {
      fnEnv.setLocal(p, args[i]);
    } else if (Object.prototype.hasOwnProperty.call(kwargs, p)) {
      fnEnv.setLocal(p, kwargs[p]);
    } else {
      throw new SandboxError(`TypeError: ${fn.name}() missing required argument '${p}'.`);
    }
  }

  ctx.depth += 1;
  try {
    execBlock(fn.body ?? [], fnEnv, ctx);
    return null;
  } catch (signal) {
    if (signal instanceof ReturnSignal) {
      return signal.value;
    }
    throw signal;
  } finally {
    ctx.depth -= 1;
  }
}

function evalCompClauses(
  elt: Expr,
  clauses: CompClause[],
  clauseIdx: number,
  env: Env,
  ctx: ExecContext,
  out: PyValue[]
): void {
  const clause = clauses[clauseIdx];
  const items = asIterable(evalExpr(clause.iter, env, ctx));
  for (const item of items) {
    tick(ctx);
    const loopEnv = new Env(env);
    assignTarget(clause.target, item, loopEnv, ctx);
    let passed = true;
    for (const cond of clause.ifs) {
      if (!isTruthy(evalExpr(cond, loopEnv, ctx))) {
        passed = false;
        break;
      }
    }
    if (!passed) continue;
    if (clauseIdx + 1 < clauses.length) {
      evalCompClauses(elt, clauses, clauseIdx + 1, loopEnv, ctx, out);
    } else {
      if (out.length >= PYTHON_SANDBOX_LIMITS.MAX_COLLECTION_SIZE) {
        throw new SandboxError('MemoryError: list comprehension exceeded safe size limit.');
      }
      out.push(evalExpr(elt, loopEnv, ctx));
    }
  }
}

function evalMethodCall(
  obj: PyValue,
  attr: string,
  args: PyValue[],
  kwargs: Record<string, PyValue>,
  ctx: ExecContext
): PyValue {
  // Block all dunder / prototype properties outright
  if (
    attr.startsWith('__') ||
    attr === 'constructor' ||
    attr === 'prototype' ||
    attr === 'toString' ||
    attr === 'valueOf'
  ) {
    throw new SandboxError(`AttributeError: access to '${attr}' is not allowed in the sandbox.`);
  }

  // Safe module call (e.g., math.exp(x))
  if (obj && typeof obj === 'object' && !Array.isArray(obj) && obj.__pyType === 'module') {
    const member = obj.members?.[attr];
    if (typeof member === 'function') {
      return member(args, kwargs, ctx);
    }
    throw new SandboxError(`AttributeError: module '${obj.name}' has no callable '${attr}'.`);
  }

  // Safe list methods
  if (Array.isArray(obj)) {
    switch (attr) {
      case 'append': {
        if (args.length !== 1) throw new SandboxError('TypeError: list.append() takes exactly 1 argument.');
        if (obj.length >= PYTHON_SANDBOX_LIMITS.MAX_COLLECTION_SIZE) {
          throw new SandboxError('MemoryError: list size exceeds safe sandbox limit.');
        }
        obj.push(args[0]);
        return null;
      }
      case 'extend': {
        if (args.length !== 1) throw new SandboxError('TypeError: list.extend() takes exactly 1 argument.');
        const extra = asIterable(args[0]);
        if (obj.length + extra.length > PYTHON_SANDBOX_LIMITS.MAX_COLLECTION_SIZE) {
          throw new SandboxError('MemoryError: list size exceeds safe sandbox limit.');
        }
        obj.push(...extra);
        return null;
      }
      case 'pop': {
        if (obj.length === 0) throw new SandboxError('IndexError: pop from empty list.');
        if (args.length === 0) return obj.pop() ?? null;
        const raw = Math.trunc(asNumber(args[0], 'pop'));
        const idx = raw < 0 ? obj.length + raw : raw;
        if (idx < 0 || idx >= obj.length) throw new SandboxError('IndexError: pop index out of range.');
        return obj.splice(idx, 1)[0];
      }
      case 'copy':
        return [...obj];
      case 'reverse':
        obj.reverse();
        return null;
      case 'count':
        return obj.filter((v) => pyEqual(v, args[0] ?? null)).length;
      case 'sort': {
        const reverse = Boolean(kwargs.reverse ?? false);
        obj.sort((a, b) => (typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b))));
        if (reverse) obj.reverse();
        return null;
      }
      default:
        throw new SandboxError(`AttributeError: 'list' object has no allowed method '${attr}'.`);
    }
  }

  // Safe string methods
  if (typeof obj === 'string') {
    switch (attr) {
      case 'lower':
        return obj.toLowerCase();
      case 'upper':
        return obj.toUpperCase();
      case 'strip':
        return obj.trim();
      case 'split':
        return args.length === 0 ? obj.trim().split(/\s+/).filter(Boolean) : obj.split(String(args[0]));
      default:
        throw new SandboxError(`AttributeError: 'str' object has no allowed method '${attr}'.`);
    }
  }

  throw new SandboxError(`AttributeError: unsupported method '${attr}'.`);
}

function evalExpr(expr: Expr, env: Env, ctx: ExecContext): PyValue {
  tick(ctx);

  switch (expr.kind) {
    case 'literal':
      return expr.value;

    case 'name': {
      const local = env.get(expr.name);
      if (local !== undefined) return local;
      const builtin = BUILTINS.get(expr.name);
      if (builtin !== undefined) {
        if (typeof builtin === 'function') {
          return { __pyType: 'function', name: expr.name } as PyObject;
        }
        return builtin;
      }
      throw new SandboxError(`NameError: name '${expr.name}' is not defined.`);
    }

    case 'list':
    case 'tuple':
      return expr.elements.map((e) => evalExpr(e, env, ctx));

    case 'unary': {
      const v = evalExpr(expr.operand, env, ctx);
      if (expr.op === 'not') return !isTruthy(v);
      if (expr.op === '-') return -asNumber(v, 'unary -');
      if (expr.op === '+') return +asNumber(v, 'unary +');
      throw new SandboxError(`Unsupported unary operator '${expr.op}'.`);
    }

    case 'binary': {
      const left = evalExpr(expr.left, env, ctx);
      const right = evalExpr(expr.right, env, ctx);
      return evalBinaryOp(expr.op, left, right);
    }

    case 'boolOp': {
      if (expr.op === 'and') {
        let last: PyValue = true;
        for (const v of expr.values) {
          last = evalExpr(v, env, ctx);
          if (!isTruthy(last)) return last;
        }
        return last;
      }
      let last: PyValue = false;
      for (const v of expr.values) {
        last = evalExpr(v, env, ctx);
        if (isTruthy(last)) return last;
      }
      return last;
    }

    case 'compare': {
      let left = evalExpr(expr.left, env, ctx);
      for (let i = 0; i < expr.ops.length; i += 1) {
        const right = evalExpr(expr.comparators[i], env, ctx);
        if (!evalCompareOp(expr.ops[i], left, right)) return false;
        left = right;
      }
      return true;
    }

    case 'ternary': {
      return isTruthy(evalExpr(expr.test, env, ctx))
        ? evalExpr(expr.body, env, ctx)
        : evalExpr(expr.orelse, env, ctx);
    }

    case 'subscript': {
      const target = evalExpr(expr.target, env, ctx);
      const rawIdx = Math.trunc(asNumber(evalExpr(expr.index, env, ctx), 'index'));
      if (Array.isArray(target)) {
        const idx = rawIdx < 0 ? target.length + rawIdx : rawIdx;
        if (idx < 0 || idx >= target.length) {
          throw new SandboxError('IndexError: list index out of range.');
        }
        return target[idx];
      }
      if (typeof target === 'string') {
        const idx = rawIdx < 0 ? target.length + rawIdx : rawIdx;
        if (idx < 0 || idx >= target.length) {
          throw new SandboxError('IndexError: string index out of range.');
        }
        return target[idx];
      }
      throw new SandboxError('TypeError: object is not subscriptable.');
    }

    case 'slice': {
      const target = evalExpr(expr.target, env, ctx);
      if (!Array.isArray(target) && typeof target !== 'string') {
        throw new SandboxError('TypeError: object is not sliceable.');
      }
      const start = expr.start ? Math.trunc(asNumber(evalExpr(expr.start, env, ctx), 'slice start')) : null;
      const stop = expr.stop ? Math.trunc(asNumber(evalExpr(expr.stop, env, ctx), 'slice stop')) : null;
      const step = expr.step ? Math.trunc(asNumber(evalExpr(expr.step, env, ctx), 'slice step')) : null;
      return pySlice(target, start, stop, step);
    }

    case 'attr': {
      if (
        expr.attr.startsWith('__') ||
        expr.attr === 'constructor' ||
        expr.attr === 'prototype'
      ) {
        throw new SandboxError(`AttributeError: access to '${expr.attr}' is not allowed in the sandbox.`);
      }
      const obj = evalExpr(expr.object, env, ctx);
      if (obj && typeof obj === 'object' && !Array.isArray(obj) && obj.__pyType === 'module') {
        const member = obj.members?.[expr.attr];
        if (typeof member === 'number') return member;
      }
      throw new SandboxError(`AttributeError: unsupported attribute '${expr.attr}'.`);
    }

    case 'call': {
      const args = expr.args.map((a) => evalExpr(a, env, ctx));
      const kwargs: Record<string, PyValue> = {};
      for (const kw of expr.kwargs) {
        kwargs[kw.name] = evalExpr(kw.value, env, ctx);
      }

      if (expr.callee.kind === 'attr') {
        const obj = evalExpr(expr.callee.object, env, ctx);
        return evalMethodCall(obj, expr.callee.attr, args, kwargs, ctx);
      }

      if (expr.callee.kind === 'name') {
        const local = env.get(expr.callee.name);
        if (local && typeof local === 'object' && !Array.isArray(local) && local.__pyType === 'function') {
          return callPyFunction(local, args, kwargs, ctx);
        }
        const builtin = BUILTINS.get(expr.callee.name);
        if (typeof builtin === 'function') {
          return builtin(args, kwargs, ctx);
        }
        throw new SandboxError(`NameError: name '${expr.callee.name}' is not defined.`);
      }

      const fnVal = evalExpr(expr.callee, env, ctx);
      if (fnVal && typeof fnVal === 'object' && !Array.isArray(fnVal) && fnVal.__pyType === 'function') {
        return callPyFunction(fnVal, args, kwargs, ctx);
      }
      throw new SandboxError('TypeError: object is not callable.');
    }

    case 'listComp': {
      const out: PyValue[] = [];
      evalCompClauses(expr.elt, expr.clauses, 0, env, ctx, out);
      return out;
    }

    case 'lambda':
      return {
        __pyType: 'function',
        name: '<lambda>',
        params: expr.params,
        body: [{ kind: 'return', value: expr.body, line: 0 }],
        closure: env,
      };
  }
}

function execBlock(stmts: Stmt[], env: Env, ctx: ExecContext): void {
  for (const stmt of stmts) {
    tick(ctx);
    switch (stmt.kind) {
      case 'pass':
        break;
      case 'break':
        throw new BreakSignal();
      case 'continue':
        throw new ContinueSignal();
      case 'return': {
        const val = stmt.value ? evalExpr(stmt.value, env, ctx) : null;
        throw new ReturnSignal(val);
      }
      case 'import': {
        if (stmt.module !== 'math') {
          throw new SandboxError(
            `ImportError: only the standard 'math' module is available in this sandbox (not '${stmt.module}').`
          );
        }
        if (stmt.names) {
          for (const n of stmt.names) {
            const member = SAFE_MATH_MODULE.members?.[n];
            if (member === undefined) {
              throw new SandboxError(`ImportError: cannot import name '${n}' from 'math'.`);
            }
            if (typeof member === 'number') {
              env.setLocal(n, member);
            } else {
              // Wrap math function into a callable PyObject via direct builtin-style call
              env.setLocal(n, {
                __pyType: 'function',
                name: n,
                params: ['x'],
                body: [
                  {
                    kind: 'return',
                    value: {
                      kind: 'call',
                      callee: { kind: 'attr', object: { kind: 'name', name: 'math' }, attr: n },
                      args: [{ kind: 'name', name: 'x' }],
                      kwargs: [],
                    },
                    line: stmt.line,
                  },
                ],
                closure: env,
              });
            }
          }
        } else {
          env.setLocal(stmt.alias, SAFE_MATH_MODULE);
        }
        break;
      }
      case 'def': {
        env.setLocal(stmt.name, {
          __pyType: 'function',
          name: stmt.name,
          params: stmt.params,
          body: stmt.body,
          closure: env,
        });
        break;
      }
      case 'assign': {
        const val = evalExpr(stmt.value, env, ctx);
        assignTarget(stmt.target, val, env, ctx);
        break;
      }
      case 'augAssign': {
        const baseOp = stmt.op.slice(0, -1); // '+=' -> '+', '//=' -> '//'
        const current =
          stmt.target.kind === 'name'
            ? evalExpr({ kind: 'name', name: stmt.target.name }, env, ctx)
            : stmt.target.kind === 'subscript'
            ? evalExpr({ kind: 'subscript', target: stmt.target.target, index: stmt.target.index }, env, ctx)
            : null;
        const rhs = evalExpr(stmt.value, env, ctx);
        const updated = evalBinaryOp(baseOp, current, rhs);
        assignTarget(stmt.target, updated, env, ctx);
        break;
      }
      case 'if': {
        let matched = false;
        for (const branch of stmt.branches) {
          if (isTruthy(evalExpr(branch.test, env, ctx))) {
            execBlock(branch.body, env, ctx);
            matched = true;
            break;
          }
        }
        if (!matched && stmt.elseBody.length > 0) {
          execBlock(stmt.elseBody, env, ctx);
        }
        break;
      }
      case 'while': {
        while (isTruthy(evalExpr(stmt.test, env, ctx))) {
          tick(ctx);
          try {
            execBlock(stmt.body, env, ctx);
          } catch (signal) {
            if (signal instanceof BreakSignal) break;
            if (signal instanceof ContinueSignal) continue;
            throw signal;
          }
        }
        break;
      }
      case 'for': {
        const items = asIterable(evalExpr(stmt.iter, env, ctx));
        for (const item of items) {
          tick(ctx);
          assignTarget(stmt.target, item, env, ctx);
          try {
            execBlock(stmt.body, env, ctx);
          } catch (signal) {
            if (signal instanceof BreakSignal) break;
            if (signal instanceof ContinueSignal) continue;
            throw signal;
          }
        }
        break;
      }
      case 'expr': {
        evalExpr(stmt.expr, env, ctx);
        break;
      }
    }
  }
}

// ==================== COMPARISON & FORMATTING ====================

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
  if (value === undefined || value === null) return 'None';
  if (typeof value === 'boolean') return value ? 'True' : 'False';
  if (typeof value === 'number') {
    return Number.isInteger(value) ? String(value) : Number(value.toFixed(4)).toString();
  }
  if (Array.isArray(value)) {
    return `[${value.map(formatValue).join(', ')}]`;
  }
  return String(value);
}

function cloneToPyValue(v: unknown): PyValue {
  if (v === null || v === undefined) return null;
  if (typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean') return v;
  if (Array.isArray(v)) return v.map(cloneToPyValue);
  return null;
}

// ==================== PUBLIC SANDBOX EVALUATOR ====================

export function evaluatePythonExercise(
  code: string,
  exercise: CodingExercise
): EvaluationResult {
  if (typeof code !== 'string' || !code.trim()) {
    return {
      passedAll: false,
      results: [],
      syntaxError: 'Please write your Python function before running tests.',
      feedback: `Define \`def ${exercise.functionName}(...):\` and try again.`,
    };
  }

  if (code.length > PYTHON_SANDBOX_LIMITS.MAX_CODE_LENGTH) {
    return {
      passedAll: false,
      results: [],
      syntaxError: `Code exceeds the ${PYTHON_SANDBOX_LIMITS.MAX_CODE_LENGTH.toLocaleString()}-character sandbox limit.`,
      feedback: 'Keep your solution concise and focused on the exercise function.',
    };
  }

  let program: Stmt[];
  try {
    const tokens = tokenize(code);
    const parser = new Parser(tokens);
    program = parser.parseProgram();
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Syntax error in Python code.';
    return {
      passedAll: false,
      results: [],
      syntaxError: msg,
      feedback: 'Check parentheses, colons, indentation, and Python syntax, then run tests again.',
    };
  }

  // Evaluate top-level declarations (defs, imports, constants) in a fresh isolated Env
  const rootEnv = new Env(null);
  const setupCtx: ExecContext = { steps: 0, startTime: Date.now(), depth: 0 };
  try {
    execBlock(program, rootEnv, setupCtx);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Runtime error while loading function.';
    return {
      passedAll: false,
      results: [],
      syntaxError: msg,
      feedback: msg,
    };
  }

  const targetFn = rootEnv.get(exercise.functionName);
  if (
    !targetFn ||
    typeof targetFn !== 'object' ||
    Array.isArray(targetFn) ||
    targetFn.__pyType !== 'function'
  ) {
    return {
      passedAll: false,
      results: [],
      syntaxError: `Expected function definition \`def ${exercise.functionName}(...):\` was not found.`,
      feedback: `Make sure your function is named \`${exercise.functionName}\`.`,
    };
  }

  const results: TestCaseResult[] = exercise.tests.map((testCase) => {
    const testCtx: ExecContext = { steps: 0, startTime: Date.now(), depth: 0 };
    try {
      const clonedArgs = testCase.args.map(cloneToPyValue);
      const actual = callPyFunction(targetFn, clonedArgs, {}, testCtx);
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
      ? `Runtime error on ${firstFail.label}: ${firstFail.error}`
      : `${passedCount} of ${results.length} tests passed. Check ${firstFail?.label} (got ${firstFail?.actual}, expected ${firstFail?.expected}).`;
  }

  return {
    passedAll,
    results,
    feedback,
  };
}
