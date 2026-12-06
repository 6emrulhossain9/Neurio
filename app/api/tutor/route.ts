import { GoogleGenAI, Content } from '@google/genai';
import { NextRequest, NextResponse } from 'next/server';

interface ClientMessage {
  role: 'user' | 'assistant';
  text: string;
}

interface TutorRequestBody {
  message?: string;
  history?: ClientMessage[];
  mode?: 'tutor' | 'fast';
  context?: {
    lessonTitle?: string;
    trackTitle?: string;
    code?: string;
    skillGaps?: string[];
  };
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as TutorRequestBody;
    const message = body.message?.trim();

    if (!message) {
      return NextResponse.json(
        { error: 'Please enter a question before sending.' },
        { status: 400 }
      );
    }

    if (message.length > 4000) {
      return NextResponse.json(
        { error: 'Message is too long. Please keep questions under 4,000 characters.' },
        { status: 400 }
      );
    }

    const ai = getGeminiClient();
    if (!ai) {
      return NextResponse.json(
        {
          error:
            'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to enable live tutoring.',
        },
        { status: 503 }
      );
    }

    const model = body.mode === 'fast' ? 'gemini-3.1-flash-lite' : 'gemini-4-hydrogen';

    const contextLines: string[] = [
      'You are Neurio Tutor, a warm, joyful, encouraging Python and Machine Learning study buddy.',
      'Rules:',
      '- Explain concepts in friendly, plain, direct language with short paragraphs, intuitive analogies, and concrete Python examples.',
      '- Avoid intimidating jargon—define any new ML term immediately in one clear sentence.',
      '- When reviewing learner code, celebrate what works first, point out the exact issue kindly, and guide them toward the fix.',
      '- Keep replies focused and energizing (usually 2–4 short paragraphs or a compact code snippet).',
    ];

    if (body.context?.lessonTitle) {
      contextLines.push(
        `Current lesson: ${body.context.lessonTitle} (${body.context.trackTitle ?? 'Curriculum'}).`
      );
    }
    if (body.context?.skillGaps && body.context.skillGaps.length > 0) {
      contextLines.push(`Learner's current focus gaps: ${body.context.skillGaps.join(', ')}.`);
    }
    if (body.context?.code) {
      contextLines.push(
        `Learner's current code editor buffer:\n\`\`\`python\n${body.context.code.slice(0, 1500)}\n\`\`\``
      );
    }

    const history: Content[] = (body.history ?? [])
      .slice(-16)
      .filter((m) => m.text?.trim())
      .map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.text }],
      }));

    const chat = ai.chats.create({
      model,
      history,
      config: {
        systemInstruction: contextLines.join('\n'),
      },
    });

    const response = await chat.sendMessage({ message });
    const replyText = response.text?.trim();

    if (!replyText) {
      return NextResponse.json(
        { error: 'The tutor returned an empty response. Please try asking again.' },
        { status: 502 }
      );
    }

    return NextResponse.json({
      reply: replyText,
      model,
    });
  } catch (err: unknown) {
    const rawMsg = err instanceof Error ? err.message : 'Unexpected server error';
    if (rawMsg.includes('API_KEY_INVALID') || rawMsg.includes('PERMISSION_DENIED') || rawMsg.includes('403')) {
      return NextResponse.json(
        {
          error:
            'The server Gemini API key was rejected. Check your key in Settings > Secrets.',
        },
        { status: 403 }
      );
    }
    if (rawMsg.includes('RESOURCE_EXHAUSTED') || rawMsg.includes('429')) {
      return NextResponse.json(
        {
          error:
            'Rate limit reached for the Gemini API. Wait a moment or select a billing-enabled key in Settings > Secrets.',
        },
        { status: 429 }
      );
    }
    return NextResponse.json(
      { error: `Tutor request failed: ${rawMsg}` },
      { status: 500 }
    );
  }
}
