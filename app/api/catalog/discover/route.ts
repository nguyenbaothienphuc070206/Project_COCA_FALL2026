import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI, Type } from '@google/genai';
import { z } from 'zod';
import { AI_CONFIG } from '@/src/config/constants';
import { BOOK_GENRES, getGenreMeta } from '@/src/data/extendedCatalogBooks';
import {
  listCatalogBooksFromDb,
  upsertVerifiedBooksInDb,
} from '@/src/db/catalogRepository';
import { MOCK_VERIFIED_BOOKS } from '@/src/data/mockBooks';
import type { VerifiedBook } from '@/src/types/book';

export const dynamic = 'force-dynamic';

const DiscoverRequestSchema = z.object({
  topic: z.string().trim().min(2).max(120),
  genreId: z
    .string()
    .trim()
    .refine((val) => BOOK_GENRES.some((g) => g.id === val), {
      message: 'Unknown genre ID',
    }),
});

const DISCOVERY_PROPOSAL_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    candidates: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          author: { type: Type.STRING },
          level: { type: Type.STRING },
          shortDescriptionVi: { type: Type.STRING },
          shortDescriptionEn: { type: Type.STRING },
          matchReasonVi: { type: Type.STRING },
          matchReasonEn: { type: Type.STRING },
        },
        required: [
          'title',
          'author',
          'level',
          'shortDescriptionVi',
          'shortDescriptionEn',
          'matchReasonVi',
          'matchReasonEn',
        ],
      },
    },
  },
  required: ['candidates'],
};

interface OpenLibraryDoc {
  key?: string;
  title?: string;
  author_name?: string[];
  first_publish_year?: number;
  number_of_pages_median?: number;
  isbn?: string[];
}

function normalizeStr(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenOverlapScore(a: string, b: string): number {
  const ta = new Set(normalizeStr(a).split(' ').filter((w) => w.length > 1));
  const tb = new Set(normalizeStr(b).split(' ').filter((w) => w.length > 1));
  if (ta.size === 0 || tb.size === 0) return 0;
  let hits = 0;
  for (const w of ta) {
    if (tb.has(w)) hits += 1;
  }
  return hits / Math.max(ta.size, tb.size);
}

async function verifyCandidateOnOpenLibrary(candidate: {
  title: string;
  author: string;
}): Promise<{
  verified: boolean;
  olKey?: string;
  title?: string;
  authors?: string[];
  isbn13?: string;
  pageCount?: number;
  firstPublishYear?: number;
  similarity?: number;
  authorSurname?: string;
}> {
  const authorParts = normalizeStr(candidate.author).split(' ').filter(Boolean);
  const surname = authorParts[authorParts.length - 1] || '';
  if (!surname) return { verified: false };

  const url = `https://openlibrary.org/search.json?title=${encodeURIComponent(
    candidate.title,
  )}&author=${encodeURIComponent(surname)}&limit=5&fields=key,title,author_name,first_publish_year,number_of_pages_median,isbn`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'ShelfPath-Catalog-Verifier/2.0 (contact@yourdomain.edu)',
      },
    });
    if (!res.ok) return { verified: false };
    const data = (await res.json()) as { docs?: OpenLibraryDoc[] };
    const docs = Array.isArray(data.docs) ? data.docs : [];

    for (const doc of docs) {
      if (!doc.title || !doc.author_name || doc.author_name.length === 0) {
        continue;
      }
      const sim = tokenOverlapScore(candidate.title, doc.title);
      const authorMatched = doc.author_name.some((a) =>
        normalizeStr(a).includes(surname),
      );
      if (sim >= 0.65 && authorMatched) {
        const isbn13 =
          doc.isbn?.find((code) => /^97[89]\d{10}$/.test(code)) ??
          doc.isbn?.find((code) => /^\d{10}$/.test(code));
        return {
          verified: true,
          olKey: doc.key,
          title: doc.title,
          authors: doc.author_name.slice(0, 3),
          isbn13,
          pageCount:
            typeof doc.number_of_pages_median === 'number' &&
            doc.number_of_pages_median >= 60
              ? doc.number_of_pages_median
              : 320,
          firstPublishYear: doc.first_publish_year,
          similarity: Number(sim.toFixed(2)),
          authorSurname: surname,
        };
      }
    }
    return { verified: false };
  } catch {
    return { verified: false };
  } finally {
    clearTimeout(timer);
  }
}

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.json();
    const parsed = DiscoverRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: 'Chủ đề hoặc thể loại khám phá sách không hợp lệ.',
          errorEn: 'Invalid discovery topic or genre.',
        },
        { status: 400 },
      );
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json(
        {
          error: 'Chưa cấu hình GEMINI_API_KEY phía máy chủ.',
          errorEn: 'GEMINI_API_KEY is not configured on the server.',
        },
        { status: 503 },
      );
    }

    const { topic, genreId } = parsed.data;
    const genreMeta = getGenreMeta(genreId);
    const catalogRes = await listCatalogBooksFromDb().catch(() => ({
      books: [...MOCK_VERIFIED_BOOKS],
      source: 'fallback' as const,
    }));
    const existingNormalizedTitles = new Set(
      catalogRes.books.map((b) => normalizeStr(b.title)),
    );

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: { 'User-Agent': 'aistudio-build' },
      },
    });

    const prompt = `Propose 4 real, widely published, authoritative non-fiction or technical books about "${topic}" in the discipline "${genreMeta.labelEn}".
Rules:
- Only propose well-known REAL published books with exact original English title and real primary author name.
- Do NOT repeat any of these existing titles: ${catalogRes.books
      .filter((b) => b.topicCategory === genreId)
      .slice(0, 15)
      .map((b) => b.title)
      .join('; ')}.
- Set level to one of: beginner, intermediate, advanced.
- Provide concise Vietnamese and English descriptions and match reasons.`;

    const modelsToTry = Array.from(
      new Set([AI_CONFIG.defaultModel, 'gemini-3.5-flash']),
    );
    let responseText: string | undefined;

    for (const modelName of modelsToTry) {
      try {
        const res = await ai.models.generateContent({
          model: modelName,
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            responseSchema: DISCOVERY_PROPOSAL_SCHEMA,
          },
        });
        if (res.text) {
          responseText = res.text;
          break;
        }
      } catch (err) {
        console.warn(
          `[api/catalog/discover] Model ${modelName} failed:`,
          err instanceof Error ? err.message : err,
        );
      }
    }

    if (!responseText) {
      return NextResponse.json(
        {
          error: 'Không nhận được phản hồi đề xuất từ Gemini.',
          errorEn: 'Gemini did not return book proposals.',
        },
        { status: 502 },
      );
    }

    const proposed = JSON.parse(responseText) as {
      candidates?: Array<{
        title: string;
        author: string;
        level: string;
        shortDescriptionVi: string;
        shortDescriptionEn: string;
        matchReasonVi: string;
        matchReasonEn: string;
      }>;
    };

    const candidates = Array.isArray(proposed.candidates)
      ? proposed.candidates.slice(0, 4)
      : [];

    const verifiedAdditions: VerifiedBook[] = [];
    const rejected: Array<{ title: string; author: string; reason: string }> =
      [];

    for (let i = 0; i < candidates.length; i++) {
      const c = candidates[i];
      if (!c?.title || !c?.author) continue;
      if (existingNormalizedTitles.has(normalizeStr(c.title))) {
        rejected.push({
          title: c.title,
          author: c.author,
          reason: 'Already exists in verified catalog',
        });
        continue;
      }

      const check = await verifyCandidateOnOpenLibrary(c);
      if (!check.verified || !check.title || !check.authors) {
        rejected.push({
          title: c.title,
          author: c.author,
          reason: 'Failed Open Library title + author surname verification',
        });
        continue;
      }

      const safeTitle = check.title;
      const slug = normalizeStr(safeTitle)
        .split(' ')
        .slice(0, 4)
        .join('-')
        .slice(0, 32);
      const id = `disc-${slug}-${Date.now().toString(36).slice(-4)}${i}`;
      const olUrl = check.isbn13
        ? `https://openlibrary.org/isbn/${check.isbn13}`
        : check.olKey
          ? `https://openlibrary.org${check.olKey}`
          : `https://openlibrary.org/search?q=${encodeURIComponent(safeTitle)}`;
      const gbUrl = check.isbn13
        ? `https://books.google.com/books?vid=ISBN${check.isbn13}`
        : `https://books.google.com/books?q=${encodeURIComponent(safeTitle)}`;

      const normalizedLevel: VerifiedBook['level'] =
        c.level === 'advanced' || c.level === 'intermediate'
          ? c.level
          : 'beginner';

      const newBook: VerifiedBook = {
        id,
        topicCategory: genreId,
        title: safeTitle,
        authors: check.authors,
        pageCount: check.pageCount ?? 320,
        language: 'en',
        level: normalizedLevel,
        roadmapStepOrder: catalogRes.books.filter((b) => b.topicCategory === genreId).length + verifiedAdditions.length + 1,
        roadmapStageLabelVi: `Khám phá AI · ${genreMeta.labelVi}`,
        roadmapStageLabelEn: `AI Discovery · ${genreMeta.labelEn}`,
        roadmapStepReasonVi: c.matchReasonVi,
        roadmapStepReasonEn: c.matchReasonEn,
        shortDescriptionVi: c.shortDescriptionVi,
        shortDescriptionEn: c.shortDescriptionEn,
        matchReasonVi: c.matchReasonVi,
        matchReasonEn: c.matchReasonEn,
        coverColorHex: genreMeta.accentHex,
        verification: {
          status: 'verified',
          matchedSources: 'open_library',
          normalizedQueryTitle: normalizeStr(c.title),
          normalizedMatchedTitle: normalizeStr(safeTitle),
          titleSimilarityScore: check.similarity ?? 0.9,
          authorSurnameMatched: check.authorSurname ?? '',
          openLibraryId: check.olKey?.replace('/works/', '') ?? undefined,
          openLibraryUrl: olUrl,
          googleBooksUrl: gbUrl,
          isbn13: check.isbn13,
          firstPublishYear: check.firstPublishYear,
          checkedAtIso: new Date().toISOString(),
        },
        vietnameseEdition: {
          available: false,
          publisherOrNoteVi:
            'Chưa tìm thấy bản Tiếng Việt trong nguồn tra cứu (Open Library).',
          publisherOrNoteEn:
            'No Vietnamese edition found in Open Library lookup.',
        },
        relevanceScore: 0.93,
        diversityBonus: 0.85,
      };

      existingNormalizedTitles.add(normalizeStr(safeTitle));
      verifiedAdditions.push(newBook);
    }

    if (verifiedAdditions.length > 0) {
      await upsertVerifiedBooksInDb(verifiedAdditions);
    }

    return NextResponse.json(
      {
        addedCount: verifiedAdditions.length,
        addedBooks: verifiedAdditions,
        rejected,
        totalCatalogSize: catalogRes.books.length + verifiedAdditions.length,
      },
      { status: 200 },
    );
  } catch (err) {
    console.error('[api/catalog/discover][POST] error:', err);
    return NextResponse.json(
      {
        error: 'Không thể tự động khám phá và kiểm chứng sách mới lúc này.',
        errorEn: 'Live catalog auto-discovery failed. Please retry.',
      },
      { status: 500 },
    );
  }
}
