import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { recordFeedbackSignalInDb } from '@/src/db/aiStudioRepository';

export const dynamic = 'force-dynamic';

const FeedbackSchema = z.object({
  sessionKey: z.string().trim().min(2).max(100).default('web-session'),
  bookId: z.string().trim().min(2).max(120),
  queryText: z.string().trim().max(300).default(''),
  signalType: z.enum(['save', 'dismiss', 'helpful', 'unhelpful', 'inspect']),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = FeedbackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Tín hiệu phản hồi không hợp lệ.', errorEn: 'Invalid feedback payload.' },
        { status: 400 },
      );
    }

    const persisted = await recordFeedbackSignalInDb(parsed.data);
    return NextResponse.json(
      {
        recorded: persisted,
        signalType: parsed.data.signalType,
      },
      { status: 200 },
    );
  } catch (err) {
    console.error('[api/ai-studio/feedback][POST] error:', err);
    return NextResponse.json(
      { error: 'Không thể lưu phản hồi.', errorEn: 'Failed to store feedback.' },
      { status: 500 },
    );
  }
}
