import { NextRequest, NextResponse } from 'next/server';
import {
  filterBooksInMemory,
  listCatalogBooksFromDb,
} from '@/src/db/catalogRepository';
import { BOOK_GENRES } from '@/src/data/extendedCatalogBooks';
import { MOCK_VERIFIED_BOOKS } from '@/src/data/mockBooks';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const genre = searchParams.get('genre') ?? undefined;
  const level = searchParams.get('level') ?? undefined;
  const q = searchParams.get('q') ?? undefined;

  try {
    const { books: allDbBooks } = await listCatalogBooksFromDb();
    const filtered = filterBooksInMemory(allDbBooks, {
      genre,
      level,
      query: q,
    });

    const genreCounts: Record<string, number> = {};
    for (const book of allDbBooks) {
      genreCounts[book.topicCategory] =
        (genreCounts[book.topicCategory] ?? 0) + 1;
    }

    return NextResponse.json(
      {
        books: filtered,
        total: allDbBooks.length,
        filteredTotal: filtered.length,
        genres: BOOK_GENRES.map((g) => ({
          ...g,
          count: genreCounts[g.id] ?? 0,
        })),
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'no-store',
        },
      },
    );
  } catch (err) {
    console.error(
      '[api/catalog] Database query failed, serving verified fallback:',
      err,
    );
    const filtered = filterBooksInMemory(MOCK_VERIFIED_BOOKS, {
      genre,
      level,
      query: q,
    });
    const genreCounts: Record<string, number> = {};
    for (const book of MOCK_VERIFIED_BOOKS) {
      genreCounts[book.topicCategory] =
        (genreCounts[book.topicCategory] ?? 0) + 1;
    }

    return NextResponse.json(
      {
        books: filtered,
        total: MOCK_VERIFIED_BOOKS.length,
        filteredTotal: filtered.length,
        genres: BOOK_GENRES.map((g) => ({
          ...g,
          count: genreCounts[g.id] ?? 0,
        })),
      },
      { status: 200 },
    );
  }
}
