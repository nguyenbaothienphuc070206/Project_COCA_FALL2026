import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  activateModelVersionInDb,
  getActiveModelVersionFromDb,
  listModelVersionsFromDb,
  listRecentFeedbackSignalsFromDb,
} from '@/src/db/aiStudioRepository';
import { listCatalogBooksFromDb } from '@/src/db/catalogRepository';
import { MOCK_VERIFIED_BOOKS } from '@/src/data/mockBooks';
import { getGenreDistributionStats } from '@/src/lib/aiTrainingEngine';
import { AI_CONFIG } from '@/src/config/constants';

export const dynamic = 'force-dynamic';

const ActivateSchema = z.object({
  versionId: z.number().int().positive(),
});

export async function GET() {
  try {
    const [versions, activeModel, feedbackRes, catalogRes] = await Promise.all([
      listModelVersionsFromDb(),
      getActiveModelVersionFromDb(),
      listRecentFeedbackSignalsFromDb(120),
      listCatalogBooksFromDb().catch(() => ({
        books: [...MOCK_VERIFIED_BOOKS],
        source: 'fallback' as const,
      })),
    ]);

    const catalog = catalogRes.books.length > 0 ? catalogRes.books : MOCK_VERIFIED_BOOKS;
    const genreStats = getGenreDistributionStats(catalog);

    return NextResponse.json(
      {
        activeModel,
        versions,
        feedbackCount: feedbackRes.totalCount,
        catalogSize: catalog.length,
        genreStats,
        aiReady: Boolean(process.env.GEMINI_API_KEY?.trim()),
        defaultLlmModel: AI_CONFIG.defaultModel,
        embeddingModel: AI_CONFIG.embeddingModel,
      },
      { status: 200 },
    );
  } catch (err) {
    console.error('[api/ai-studio/models][GET] error:', err);
    return NextResponse.json(
      {
        error: 'Không thể tải danh sách phiên bản mô hình AI.',
        errorEn: 'Unable to load AI model registry.',
      },
      { status: 500 },
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = ActivateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Thiếu versionId hợp lệ.', errorEn: 'Invalid versionId.' },
        { status: 400 },
      );
    }

    const activated = await activateModelVersionInDb(parsed.data.versionId);
    if (!activated) {
      return NextResponse.json(
        {
          error: 'Không tìm thấy phiên bản mô hình này.',
          errorEn: 'Model version not found.',
        },
        { status: 404 },
      );
    }

    const versions = await listModelVersionsFromDb();
    return NextResponse.json(
      {
        activeModel: activated,
        versions,
      },
      { status: 200 },
    );
  } catch (err) {
    console.error('[api/ai-studio/models][PATCH] error:', err);
    return NextResponse.json(
      {
        error: 'Không thể chuyển đổi phiên bản mô hình.',
        errorEn: 'Failed to switch active model version.',
      },
      { status: 500 },
    );
  }
}
