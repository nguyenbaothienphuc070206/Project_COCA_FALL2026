/**
 * Tính năng: Kho truy vấn PostgreSQL (Drizzle ORM) cho danh mục sách đã kiểm chứng (40+ cuốn),
 * Kệ sách cá nhân của người dùng đăng nhập và lịch sử hội thoại trợ lý gợi ý sách LLM.
 * Trường hợp sử dụng: Tuân thủ xử lý lỗi 2 lớp (Query Layer bọc lỗi sạch + Caller Layer dự phòng an toàn).
 */

import { and, asc, desc, eq } from 'drizzle-orm';
import { db, isSqlConfigured } from './index.ts';
import {
  chatMessages,
  userShelfItems,
  users,
  verifiedBooks,
} from './schema.ts';
import type { ReadingStatus, VerifiedBook } from '../types/book';
import { MOCK_VERIFIED_BOOKS } from '../data/mockBooks';
import { getGenreMeta } from '../data/extendedCatalogBooks';

type VerifiedBookRow = typeof verifiedBooks.$inferSelect;

function mapRowToVerifiedBook(row: VerifiedBookRow): VerifiedBook {
  let authors: string[] = [];
  try {
    const parsed = JSON.parse(row.authorsJson);
    if (Array.isArray(parsed)) {
      authors = parsed.map((a) => String(a));
    }
  } catch {
    authors = ['Unknown Author'];
  }

  return {
    id: row.id,
    topicCategory: row.topicCategory,
    title: row.title,
    subtitle: row.subtitle ?? undefined,
    authors: authors.length > 0 ? authors : ['Unknown Author'],
    pageCount: row.pageCount,
    language:
      row.language === 'vi' || row.language === 'bilingual'
        ? row.language
        : 'en',
    level:
      row.level === 'intermediate' || row.level === 'advanced'
        ? row.level
        : 'beginner',
    roadmapStepOrder: row.roadmapStepOrder,
    roadmapStageLabelVi: row.roadmapStageLabelVi,
    roadmapStageLabelEn: row.roadmapStageLabelEn,
    roadmapStepReasonVi: row.roadmapStepReasonVi,
    roadmapStepReasonEn: row.roadmapStepReasonEn,
    shortDescriptionVi: row.shortDescriptionVi,
    shortDescriptionEn: row.shortDescriptionEn,
    matchReasonVi: row.matchReasonVi,
    matchReasonEn: row.matchReasonEn,
    coverColorHex: row.coverColorHex,
    verification: {
      status: 'verified',
      matchedSources:
        row.matchedSources === 'open_library' ||
        row.matchedSources === 'google_books'
          ? row.matchedSources
          : 'both',
      normalizedQueryTitle: row.title.toLowerCase(),
      normalizedMatchedTitle: row.title.toLowerCase(),
      titleSimilarityScore: row.titleSimilarityScore,
      authorSurnameMatched: row.authorSurnameMatched,
      openLibraryId: row.openLibraryId ?? undefined,
      openLibraryUrl: row.openLibraryUrl ?? undefined,
      googleBooksId: row.googleBooksId ?? undefined,
      googleBooksUrl: row.googleBooksUrl ?? undefined,
      isbn13: row.isbn13 ?? undefined,
      firstPublishYear: row.firstPublishYear ?? undefined,
      checkedAtIso: row.createdAt.toISOString(),
    },
    vietnameseEdition: {
      available: row.vietnameseAvailable,
      vietnameseTitle: row.vietnameseTitle ?? undefined,
      publisherOrNoteVi: row.vietnameseNoteVi ?? undefined,
      publisherOrNoteEn: row.vietnameseNoteEn ?? undefined,
      sourceUrl: row.vietnameseSourceUrl ?? undefined,
      sourceName:
        row.vietnameseSourceName === 'google_books'
          ? 'google_books'
          : row.vietnameseSourceName === 'open_library'
            ? 'open_library'
            : undefined,
    },
    relevanceScore: row.relevanceScore,
    diversityBonus: row.diversityBonus,
  };
}

function mapVerifiedBookToInsert(book: VerifiedBook) {
  const genre = getGenreMeta(book.topicCategory);
  return {
    id: book.id,
    topicCategory: book.topicCategory,
    genreLabelVi: genre.labelVi,
    genreLabelEn: genre.labelEn,
    title: book.title,
    subtitle: book.subtitle ?? null,
    authorsJson: JSON.stringify(book.authors),
    pageCount: book.pageCount,
    language: book.language,
    level: book.level,
    roadmapStepOrder: book.roadmapStepOrder,
    roadmapStageLabelVi: book.roadmapStageLabelVi,
    roadmapStageLabelEn: book.roadmapStageLabelEn,
    roadmapStepReasonVi: book.roadmapStepReasonVi,
    roadmapStepReasonEn: book.roadmapStepReasonEn,
    shortDescriptionVi: book.shortDescriptionVi,
    shortDescriptionEn: book.shortDescriptionEn,
    matchReasonVi: book.matchReasonVi,
    matchReasonEn: book.matchReasonEn,
    coverColorHex: book.coverColorHex,
    matchedSources: book.verification.matchedSources,
    titleSimilarityScore: book.verification.titleSimilarityScore,
    authorSurnameMatched: book.verification.authorSurnameMatched,
    openLibraryId: book.verification.openLibraryId ?? null,
    openLibraryUrl: book.verification.openLibraryUrl ?? null,
    googleBooksId: book.verification.googleBooksId ?? null,
    googleBooksUrl: book.verification.googleBooksUrl ?? null,
    isbn13: book.verification.isbn13 ?? null,
    firstPublishYear: book.verification.firstPublishYear ?? null,
    vietnameseAvailable: book.vietnameseEdition.available,
    vietnameseTitle: book.vietnameseEdition.vietnameseTitle ?? null,
    vietnameseNoteVi: book.vietnameseEdition.publisherOrNoteVi ?? null,
    vietnameseNoteEn: book.vietnameseEdition.publisherOrNoteEn ?? null,
    vietnameseSourceUrl: book.vietnameseEdition.sourceUrl ?? null,
    vietnameseSourceName: book.vietnameseEdition.sourceName ?? null,
    relevanceScore: book.relevanceScore,
    diversityBonus: book.diversityBonus,
  };
}

let lastSeededCount = 0;

/**
 * Đảm bảo bảng `verified_books` trong PostgreSQL đã có đủ toàn bộ 100+ cuốn sách đã kiểm chứng (idempotent upsert).
 */
export async function ensureVerifiedBooksSeeded(): Promise<void> {
  if (lastSeededCount >= MOCK_VERIFIED_BOOKS.length || !isSqlConfigured()) {
    return;
  }
  try {
    const values = MOCK_VERIFIED_BOOKS.map(mapVerifiedBookToInsert);
    await db
      .insert(verifiedBooks)
      .values(values)
      .onConflictDoNothing({ target: verifiedBooks.id });
    lastSeededCount = MOCK_VERIFIED_BOOKS.length;
  } catch (error) {
    console.error('Database seed failed:', error);
    throw new Error('Failed to seed verified books catalog.', { cause: error });
  }
}

/**
 * Lưu thêm các cuốn sách mới đã xác thực (từ Live Catalog Auto-Discovery) vào bảng `verified_books`.
 */
export async function upsertVerifiedBooksInDb(
  books: readonly VerifiedBook[],
): Promise<number> {
  if (books.length === 0 || !isSqlConfigured()) return 0;
  try {
    const values = books.map(mapVerifiedBookToInsert);
    await db
      .insert(verifiedBooks)
      .values(values)
      .onConflictDoNothing({ target: verifiedBooks.id });
    return books.length;
  } catch (error) {
    console.error('Database upsertVerifiedBooks failed:', error);
    throw new Error('Failed to persist newly discovered books.', {
      cause: error,
    });
  }
}

/**
 * Truy vấn danh mục sách đã kiểm chứng từ PostgreSQL theo thể loại, trình độ và từ khóa.
 */
export async function listCatalogBooksFromDb(filters?: {
  genre?: string;
  level?: string;
  query?: string;
}): Promise<{ books: VerifiedBook[]; source: 'postgresql' | 'fallback' }> {
  if (!isSqlConfigured()) {
    return {
      books: filterBooksInMemory(MOCK_VERIFIED_BOOKS, filters),
      source: 'fallback',
    };
  }

  try {
    await ensureVerifiedBooksSeeded();
    const rows = await db
      .select()
      .from(verifiedBooks)
      .orderBy(asc(verifiedBooks.topicCategory), asc(verifiedBooks.roadmapStepOrder));

    const mapped = rows.map(mapRowToVerifiedBook);
    return {
      books: filterBooksInMemory(mapped, filters),
      source: 'postgresql',
    };
  } catch (error) {
    console.error('Database catalog query failed:', error);
    throw new Error('Database catalog query failed. Please try again later.', {
      cause: error,
    });
  }
}

export function filterBooksInMemory(
  books: readonly VerifiedBook[],
  filters?: { genre?: string; level?: string; query?: string },
): VerifiedBook[] {
  const genre = filters?.genre?.trim().toLowerCase();
  const level = filters?.level?.trim().toLowerCase();
  const q = filters?.query?.trim().toLowerCase();

  return books.filter((book) => {
    if (genre && genre !== 'all' && book.topicCategory.toLowerCase() !== genre) {
      return false;
    }
    if (level && level !== 'all' && book.level.toLowerCase() !== level) {
      return false;
    }
    if (q) {
      const haystack = [
        book.title,
        book.subtitle ?? '',
        book.authors.join(' '),
        book.shortDescriptionVi,
        book.shortDescriptionEn,
        book.vietnameseEdition.vietnameseTitle ?? '',
        book.topicCategory,
        getGenreMeta(book.topicCategory).labelVi,
        getGenreMeta(book.topicCategory).labelEn,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

export async function getBookByIdFromDb(
  bookId: string,
): Promise<VerifiedBook | null> {
  if (!isSqlConfigured()) {
    return MOCK_VERIFIED_BOOKS.find((b) => b.id === bookId) ?? null;
  }
  try {
    await ensureVerifiedBooksSeeded();
    const rows = await db
      .select()
      .from(verifiedBooks)
      .where(eq(verifiedBooks.id, bookId))
      .limit(1);
    return rows[0] ? mapRowToVerifiedBook(rows[0]) : null;
  } catch (error) {
    console.error('Database getBookById failed:', error);
    throw new Error('Failed to fetch book details.', { cause: error });
  }
}

export async function listUserShelfFromDb(uid: string): Promise<
  Array<{
    book: VerifiedBook;
    status: ReadingStatus;
    savedAtIso: string;
  }>
> {
  try {
    await ensureVerifiedBooksSeeded();
    const rows = await db
      .select({
        shelfStatus: userShelfItems.status,
        savedAt: userShelfItems.savedAt,
        book: verifiedBooks,
      })
      .from(userShelfItems)
      .innerJoin(users, eq(userShelfItems.userId, users.id))
      .innerJoin(verifiedBooks, eq(userShelfItems.bookId, verifiedBooks.id))
      .where(eq(users.uid, uid))
      .orderBy(desc(userShelfItems.savedAt));

    return rows.map((r) => ({
      book: mapRowToVerifiedBook(r.book),
      status:
        r.shelfStatus === 'reading' || r.shelfStatus === 'done'
          ? r.shelfStatus
          : 'to_read',
      savedAtIso: r.savedAt.toISOString(),
    }));
  } catch (error) {
    console.error('Database listUserShelf failed:', error);
    throw new Error('Failed to load user reading shelf.', { cause: error });
  }
}

export async function upsertUserShelfItemInDb(params: {
  userId: number;
  bookId: string;
  status: ReadingStatus;
}): Promise<void> {
  try {
    await ensureVerifiedBooksSeeded();
    await db
      .insert(userShelfItems)
      .values({
        userId: params.userId,
        bookId: params.bookId,
        status: params.status,
      })
      .onConflictDoUpdate({
        target: [userShelfItems.userId, userShelfItems.bookId],
        set: {
          status: params.status,
        },
      });
  } catch (error) {
    console.error('Database upsertUserShelfItem failed:', error);
    throw new Error('Failed to save book to reading shelf.', { cause: error });
  }
}

export async function removeUserShelfItemInDb(params: {
  userId: number;
  bookId: string;
}): Promise<void> {
  try {
    await db
      .delete(userShelfItems)
      .where(
        and(
          eq(userShelfItems.userId, params.userId),
          eq(userShelfItems.bookId, params.bookId),
        ),
      );
  } catch (error) {
    console.error('Database removeUserShelfItem failed:', error);
    throw new Error('Failed to remove book from reading shelf.', {
      cause: error,
    });
  }
}

export async function saveChatTurnToDb(params: {
  sessionKey: string;
  userUid?: string | null;
  role: 'user' | 'assistant';
  content: string;
  suggestedBookIds?: string[];
}): Promise<void> {
  if (!isSqlConfigured()) return;
  try {
    await db.insert(chatMessages).values({
      sessionKey: params.sessionKey,
      userUid: params.userUid ?? null,
      role: params.role,
      content: params.content,
      suggestedBookIdsJson: JSON.stringify(params.suggestedBookIds ?? []),
    });
  } catch (error) {
    console.error('Database saveChatTurn failed:', error);
    throw new Error('Failed to persist chat turn.', { cause: error });
  }
}
