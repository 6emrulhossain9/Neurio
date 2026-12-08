const SAFE_PROTOCOLS = new Set(['http:', 'https:', 'mailto:']);

export function sanitizeMarkdownUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('#') || trimmed.startsWith('/')) {
    return trimmed;
  }
  // Strip embedded control chars/whitespace before protocol inspection
  const normalized = trimmed.replace(/[\u0000-\u0020]+/g, '');
  try {
    const parsed = new URL(normalized);
    if (SAFE_PROTOCOLS.has(parsed.protocol.toLowerCase())) {
      return trimmed;
    }
    return '';
  } catch {
    return '';
  }
}

export function stabilizeStreamingMarkdown(text: string): string {
  if (!text) return '';
  const fenceMatches = text.match(/^\s*```/gm);
  if (fenceMatches && fenceMatches.length % 2 === 1) {
    return `${text}\n\`\`\``;
  }
  return text;
}

const CODE_REFERENCE_PATTERN =
  /\b(code|bug|error|fix|hint|test|function|def|return|syntax|line|editor|solution|python|output|fail|passing|wrong|why does my|debug)\b/i;

export function shouldAttachEditorCode(
  currentCode: string | undefined,
  lastSentCode: string | null,
  userMessage: string
): boolean {
  const trimmed = currentCode?.trim();
  if (!trimmed) return false;
  if (lastSentCode === null) return true;
  if (trimmed !== lastSentCode) return true;
  return CODE_REFERENCE_PATTERN.test(userMessage);
}
