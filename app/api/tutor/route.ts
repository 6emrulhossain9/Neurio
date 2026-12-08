import { Content, ThinkingLevel } from '@google/genai';
import { NextRequest, NextResponse } from 'next/server';
import { getGeminiClient } from '@/lib/server/gemini';
import { buildRateLimitHeaders, checkTutorRateLimit } from '@/lib/server/rateLimit';
import {
  TUTOR_LIMITS,
  buildTutorSystemInstruction,
  buildUserTurnWithContext,
  isAllowedOrigin,
  validateTutorRequest,
} from '@/lib/server/tutorValidation';

export const runtime = 'nodejs';
export const maxDuration = 30;
export const dynamic = 'force-dynamic';

const FAST_MODEL = 'gemini-3.1-flash-lite';
const TUTOR_MODEL = 'gemini-4-hydrogen';
const UPSTREAM_TIMEOUT_MS = 25_000;

interface ClassifiedError {
  status: number;
  message: string;
  retryable: boolean;
}

function classifyGeminiError(err: unknown): ClassifiedError {
  const raw = err instanceof Error ? err.message : '';
  const name = err instanceof Error ? err.name : '';

  if (name === 'AbortError' || raw.toLowerCase().includes('timeout') || raw.toLowerCase().includes('aborted')) {
    return {
      status: 504,
      message: 'Neurio Tutor took too long to respond. Try Quick Hint or ask a shorter question.',
      retryable: true,
    };
  }
  if (
    raw.includes('API_KEY_INVALID') ||
    raw.includes('PERMISSION_DENIED') ||
    raw.includes('UNAUTHENTICATED') ||
    raw.includes('401') ||
    raw.includes('403')
  ) {
    return {
      status: 403,
      message: 'The server Gemini API key was rejected or expired. Check GEMINI_API_KEY in Settings > Secrets.',
      retryable: false,
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'Neurio Tutor is busy right now due to API quota limits. Wait a few seconds and retry.',
      retryable: false,
    };
  }
  if (raw.includes('NOT_FOUND') || raw.includes('404')) {
    return {
      status: 503,
      message: 'The configured tutor model is temporarily unavailable. Please try again shortly.',
      retryable: false,
    };
  }
  if (raw.includes('503') || raw.includes('UNAVAILABLE') || raw.includes('fetch failed') || raw.includes('ECONNRESET')) {
    return {
      status: 503,
      message: 'Temporary connection hiccup with the AI tutor. Please try again.',
      retryable: true,
    };
  }
  return {
    status: 500,
    message: 'Neurio Tutor hit an unexpected snag. Please try asking again.',
    retryable: false,
  };
}

function sseFrame(payload: Record<string, unknown>): Uint8Array {
  return new TextEncoder().encode(`data: ${JSON.stringify(payload)}\n\n`);
}

export async function POST(req: NextRequest) {
  // 1. CSRF / Same-Origin check for browser POST requests
  if (!isAllowedOrigin(req.headers)) {
    return NextResponse.json(
      { error: 'Cross-origin tutor requests are not permitted.' },
      { status: 403 }
    );
  }

  // 2. Require JSON Content-Type
  const contentType = req.headers.get('content-type') ?? '';
  if (!contentType.toLowerCase().includes('application/json')) {
    return NextResponse.json(
      { error: 'Unsupported content type. Send application/json.' },
      { status: 415 }
    );
  }

  // 3. Enforce payload size cap before parsing
  const contentLengthHeader = req.headers.get('content-length');
  if (contentLengthHeader) {
    const declaredBytes = Number(contentLengthHeader);
    if (Number.isFinite(declaredBytes) && declaredBytes > TUTOR_LIMITS.MAX_BODY_BYTES) {
      return NextResponse.json(
        { error: 'Request payload is too large. Shorten your message or code snippet.' },
        { status: 413 }
      );
    }
  }

  // 4. Per-client rate limiting (Upstash Redis on Vercel, sliding-window memory fallback)
  const rateLimit = await checkTutorRateLimit(req.headers);
  const rateHeaders = buildRateLimitHeaders(rateLimit);
  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        error: `Too many tutor requests. Please wait ${rateLimit.retryAfterSeconds}s before trying again.`,
      },
      { status: 429, headers: rateHeaders }
    );
  }

  // 5. Read and validate body strictly
  let rawText: string;
  try {
    rawText = await req.text();
  } catch {
    return NextResponse.json(
      { error: 'Could not read request body.' },
      { status: 400, headers: rateHeaders }
    );
  }

  if (Buffer.byteLength(rawText, 'utf8') > TUTOR_LIMITS.MAX_BODY_BYTES) {
    return NextResponse.json(
      { error: 'Request payload is too large. Shorten your message or code snippet.' },
      { status: 413, headers: rateHeaders }
    );
  }

  let parsedBody: unknown;
  try {
    parsedBody = JSON.parse(rawText);
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON request body.' },
      { status: 400, headers: rateHeaders }
    );
  }

  const validation = validateTutorRequest(parsedBody);
  if (!validation.ok) {
    return NextResponse.json(
      { error: validation.error },
      { status: 400, headers: rateHeaders }
    );
  }

  const { message, mode, history, context } = validation.data;

  // 6. Initialize server-only Gemini client
  const ai = getGeminiClient();
  if (!ai) {
    return NextResponse.json(
      {
        error:
          'Neurio Tutor is not configured on the server yet. Add GEMINI_API_KEY in server environment settings.',
      },
      { status: 503, headers: rateHeaders }
    );
  }

  const model = mode === 'fast' ? FAST_MODEL : TUTOR_MODEL;
  const thinkingLevel = mode === 'fast' ? ThinkingLevel.MINIMAL : ThinkingLevel.LOW;
  const maxOutputTokens = mode === 'fast' ? 320 : 900;

  const contents: Content[] = [
    ...history.map((item) => ({
      role: item.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: item.text }],
    })),
    {
      role: 'user',
      parts: [{ text: buildUserTurnWithContext(message, context) }],
    },
  ];

  const systemInstruction = buildTutorSystemInstruction(mode);

  const openGeminiStream = async (abortSignal: AbortSignal) => {
    return ai.models.generateContentStream({
      model,
      contents,
      config: {
        systemInstruction,
        maxOutputTokens,
        thinkingConfig: { thinkingLevel },
        abortSignal,
      },
    });
  };

  // 7. Stream tokens via Server-Sent Events with server timeout + client abort propagation
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const upstreamAbort = new AbortController();
      const timeoutHandle = setTimeout(() => upstreamAbort.abort(new Error('Upstream timeout')), UPSTREAM_TIMEOUT_MS);

      const onClientAbort = () => upstreamAbort.abort(new Error('Client aborted'));
      req.signal.addEventListener('abort', onClientAbort, { once: true });

      let emittedAnyChunk = false;

      const tryStreamOnce = async () => {
        const responseStream = await openGeminiStream(upstreamAbort.signal);
        controller.enqueue(sseFrame({ type: 'meta', model, mode }));

        for await (const chunk of responseStream) {
          if (upstreamAbort.signal.aborted) break;
          const text = chunk.text;
          if (text) {
            emittedAnyChunk = true;
            controller.enqueue(sseFrame({ type: 'chunk', text }));
          }
        }
      };

      try {
        try {
          await tryStreamOnce();
        } catch (firstErr) {
          const classified = classifyGeminiError(firstErr);
          if (classified.retryable && !emittedAnyChunk && !req.signal.aborted) {
            await tryStreamOnce();
          } else {
            throw firstErr;
          }
        }

        if (!req.signal.aborted) {
          if (!emittedAnyChunk) {
            controller.enqueue(
              sseFrame({
                type: 'error',
                error: 'Neurio Tutor returned an empty response. Please try asking again.',
              })
            );
          } else {
            controller.enqueue(sseFrame({ type: 'done' }));
          }
        }
      } catch (err) {
        if (!req.signal.aborted) {
          const classified = classifyGeminiError(err);
          controller.enqueue(
            sseFrame({
              type: 'error',
              error: classified.message,
              status: classified.status,
            })
          );
        }
      } finally {
        clearTimeout(timeoutHandle);
        req.signal.removeEventListener('abort', onClientAbort);
        try {
          controller.close();
        } catch {
          // Stream already closed
        }
      }
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      ...rateHeaders,
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}
