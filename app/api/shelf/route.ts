import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { verifyBearerToken } from '@/src/lib/firebase-admin';
import { getOrCreateUser } from '@/src/db/users';
import {
  ensureVerifiedBooksSeeded,
  listUserShelfFromDb,
  removeUserShelfItemInDb,
  upsertUserShelfItemInDb,
} from '@/src/db/catalogRepository';

export const dynamic = 'force-dynamic';

const UpsertShelfSchema = z.object({
  bookId: z.string().min(2).max(120),
  status: z.enum(['to_read', 'reading', 'done']).default('to_read'),
});

const DeleteShelfSchema = z.object({
  bookId: z.string().min(2).max(120),
});

async function requireAuthenticatedUser(req: NextRequest) {
  const decoded = await verifyBearerToken(req.headers.get('authorization'));
  if (!decoded) return null;
  const user = await getOrCreateUser(
    decoded.uid,
    decoded.email ?? `${decoded.uid}@users.local`,
    decoded.name ?? null,
  );
  return { user, uid: decoded.uid };
}

export async function GET(req: NextRequest) {
  try {
    const authCtx = await requireAuthenticatedUser(req);
    if (!authCtx) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    await ensureVerifiedBooksSeeded();
    const items = await listUserShelfFromDb(authCtx.uid);
    return NextResponse.json({ items }, { status: 200 });
  } catch (err) {
    console.error('[api/shelf][GET] Error:', err);
    return NextResponse.json(
      { error: 'Unable to load saved shelf' },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const authCtx = await requireAuthenticatedUser(req);
    if (!authCtx) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const body = await req.json();
    const parsed = UpsertShelfSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid shelf item payload', details: parsed.error.flatten() },
        { status: 400 },
      );
    }
    await ensureVerifiedBooksSeeded();
    await upsertUserShelfItemInDb({
      userId: authCtx.user.id,
      bookId: parsed.data.bookId,
      status: parsed.data.status,
    });
    const items = await listUserShelfFromDb(authCtx.uid);
    return NextResponse.json({ items }, { status: 200 });
  } catch (err) {
    console.error('[api/shelf][POST] Error:', err);
    return NextResponse.json(
      { error: 'Unable to save book to shelf' },
      { status: 500 },
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const authCtx = await requireAuthenticatedUser(req);
    if (!authCtx) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const body = await req.json();
    const parsed = DeleteShelfSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid delete payload' },
        { status: 400 },
      );
    }
    await removeUserShelfItemInDb({
      userId: authCtx.user.id,
      bookId: parsed.data.bookId,
    });
    const items = await listUserShelfFromDb(authCtx.uid);
    return NextResponse.json({ items }, { status: 200 });
  } catch (err) {
    console.error('[api/shelf][DELETE] Error:', err);
    return NextResponse.json(
      { error: 'Unable to remove book from shelf' },
      { status: 500 },
    );
  }
}
