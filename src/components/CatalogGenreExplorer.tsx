'use client';

/**
 * Curated 40-Book Verified Genre Library Explorer.
 * Hydrates from PostgreSQL via GET /api/catalog and allows instant filtering across
 * 10 genres, difficulty levels, and search keywords with direct Open Library & Google Books links.
 */

import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Check,
  ExternalLink,
  Library,
  Search,
  Sparkles,
} from 'lucide-react';
import { useTranslation } from '@/src/i18n/useTranslation';
import { BOOK_GENRES, getGenreMeta } from '@/src/data/extendedCatalogBooks';
import type { VerifiedBook } from '@/src/types/book';

type BookLevel = VerifiedBook['level'];

interface CatalogGenreExplorerProps {
  books: readonly VerifiedBook[];
  savedBookIds: ReadonlySet<string>;
  onInspectBook: (book: VerifiedBook) => void;
  onToggleSaveBook: (book: VerifiedBook) => void;
  onOpenAdvisorWithPrompt?: (promptText: string) => void;
}

export function CatalogGenreExplorer({
  books,
  savedBookIds,
  onInspectBook,
  onToggleSaveBook,
  onOpenAdvisorWithPrompt,
}: CatalogGenreExplorerProps) {
  const { locale } = useTranslation();
  const isVi = locale === 'vi';

  const [activeGenre, setActiveGenre] = useState<string>('all');
  const [activeLevel, setActiveLevel] = useState<'all' | BookLevel>('all');
  const [sortBy, setSortBy] = useState<'curated' | 'vn_first' | 'newest' | 'shortest'>('curated');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showAllInView, setShowAllInView] = useState<boolean>(false);

  const genreCountMap = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const book of books) {
      counts[book.topicCategory] = (counts[book.topicCategory] ?? 0) + 1;
    }
    return counts;
  }, [books]);

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matched = books.filter((book) => {
      if (activeGenre !== 'all' && book.topicCategory !== activeGenre) {
        return false;
      }
      if (activeLevel !== 'all' && book.level !== activeLevel) {
        return false;
      }
      if (q) {
        const hay = [
          book.title,
          book.subtitle ?? '',
          book.authors.join(' '),
          book.vietnameseEdition.vietnameseTitle ?? '',
          book.shortDescriptionVi,
          book.shortDescriptionEn,
          book.matchReasonVi,
        ]
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      }
      return true;
    });

    const sorted = [...matched];
    if (sortBy === 'vn_first') {
      sorted.sort(
        (a, b) =>
          Number(b.vietnameseEdition.available) -
            Number(a.vietnameseEdition.available) ||
          b.relevanceScore - a.relevanceScore,
      );
    } else if (sortBy === 'newest') {
      sorted.sort(
        (a, b) =>
          (b.verification.firstPublishYear ?? 0) -
          (a.verification.firstPublishYear ?? 0),
      );
    } else if (sortBy === 'shortest') {
      sorted.sort((a, b) => a.pageCount - b.pageCount);
    } else {
      sorted.sort((a, b) => b.relevanceScore - a.relevanceScore);
    }
    return sorted;
  }, [books, activeGenre, activeLevel, sortBy, searchQuery]);

  const visibleBooks = showAllInView
    ? filteredBooks
    : filteredBooks.slice(0, 12);

  const levelLabels: Record<BookLevel, string> = {
    beginner: isVi ? 'Nhập môn' : 'Beginner',
    intermediate: isVi ? 'Trung cấp' : 'Intermediate',
    advanced: isVi ? 'Nâng cao' : 'Advanced',
  };

  return (
    <section
      aria-labelledby="genre-library-heading"
      data-testid="catalog-genre-explorer"
      className="pt-6 border-t border-[#E2DDD0] dark:border-[#282E3E] space-y-5"
    >
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h2
            id="genre-library-heading"
            className="font-serif-display text-2xl font-bold text-[#1A1D24] dark:text-[#F5F2EB] flex items-center gap-2"
          >
            <Library className="w-5 h-5 text-[#C8433C] dark:text-[#DF5A53]" aria-hidden="true" />
            <span>
              {isVi
                ? `Thư viện ${books.length} Sách Kiểm Chứng Đa Thể Loại`
                : `${books.length}-Book Verified Multi-Genre Library`}
            </span>
          </h2>
          <p className="text-xs sm:text-sm text-[#524F49] dark:text-[#B8B2A6]">
            {isVi
              ? `Khám phá toàn bộ kho sách thật 100% thuộc ${BOOK_GENRES.length} lĩnh vực, có ISBN-13 và liên kết trực tiếp tới Open Library & Google Books.`
              : `Browse all 100% catalog-verified titles across ${BOOK_GENRES.length} disciplines, each with ISBN-13 and direct Open Library & Google Books links.`}
          </p>
        </div>

        {onOpenAdvisorWithPrompt && (
          <button
            type="button"
            onClick={() =>
              onOpenAdvisorWithPrompt(
                activeGenre === 'all'
                  ? isVi
                    ? 'Gợi ý cho mình 3 cuốn sách hay nhất nên đọc đầu tiên trong thư viện này'
                    : 'Recommend the top 3 starter books from this library'
                  : isVi
                    ? `Gợi ý lộ trình đọc sách tốt nhất thuộc thể loại ${
                        BOOK_GENRES.find((g) => g.id === activeGenre)?.labelVi ??
                        activeGenre
                      }`
                    : `Suggest the best reading order for ${
                        BOOK_GENRES.find((g) => g.id === activeGenre)?.labelEn ??
                        activeGenre
                      }`,
              )
            }
            className="min-h-[40px] px-4 py-2 rounded-xl bg-[#1D212A] dark:bg-[#F5F2EB] text-white dark:text-[#11141C] text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#F3B74E] dark:text-[#C8433C]" aria-hidden="true" />
            <span>
              {isVi ? 'Nhờ AI gợi ý từ thư viện' : 'Ask AI from this library'}
            </span>
          </button>
        )}
      </div>

      {/* Filter Controls: Search + Difficulty Level */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <label htmlFor="library-search-input" className="sr-only">
            {isVi ? 'Tìm trong thư viện sách' : 'Search verified book library'}
          </label>
          <Search
            className="w-4 h-4 text-[#6E6A61] dark:text-[#8E887C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="library-search-input"
            type="search"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setShowAllInView(false);
            }}
            placeholder={
              isVi
                ? 'Lọc theo tên sách, tác giả, hoặc bản tiếng Việt...'
                : 'Filter by title, author, or topic...'
            }
            className="min-h-[42px] w-full pl-10 pr-4 py-2 rounded-xl bg-[#FDFCF9] dark:bg-[#1E2330] border border-[#E2DDD0] dark:border-[#282E3E] focus:border-[#C8433C] text-xs sm:text-sm text-[#1A1D24] dark:text-[#F5F2EB]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label={isVi ? 'Lọc theo trình độ' : 'Filter by level'}
            className="inline-flex items-center rounded-xl border border-[#E2DDD0] dark:border-[#282E3E] bg-[#FDFCF9] dark:bg-[#1E2330] p-1 gap-1 self-start"
          >
            {(
              [
                { id: 'all', label: isVi ? 'Mọi cấp' : 'All' },
                { id: 'beginner', label: isVi ? 'Nhập môn' : 'Beginner' },
                { id: 'intermediate', label: isVi ? 'Trung cấp' : 'Intermediate' },
                { id: 'advanced', label: isVi ? 'Nâng cao' : 'Advanced' },
              ] as const
            ).map((lvl) => (
              <button
                key={lvl.id}
                type="button"
                onClick={() => {
                  setActiveLevel(lvl.id);
                  setShowAllInView(false);
                }}
                className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  activeLevel === lvl.id
                    ? 'bg-[#C8433C] dark:bg-[#DF5A53] text-white'
                    : 'text-[#524F49] dark:text-[#B8B2A6] hover:text-[#1A1D24] dark:hover:text-[#F5F2EB]'
                }`}
              >
                {lvl.label}
              </button>
            ))}
          </div>

          <label className="sr-only" htmlFor="catalog-sort-select">
            {isVi ? 'Sắp xếp danh mục' : 'Sort catalog'}
          </label>
          <select
            id="catalog-sort-select"
            value={sortBy}
            onChange={(e) =>
              setSortBy(
                e.target.value as 'curated' | 'vn_first' | 'newest' | 'shortest',
              )
            }
            className="min-h-[42px] px-3 py-1.5 rounded-xl border border-[#E2DDD0] dark:border-[#282E3E] bg-[#FDFCF9] dark:bg-[#1E2330] text-xs font-semibold text-[#1A1D24] dark:text-[#F5F2EB]"
          >
            <option value="curated">{isVi ? 'AI đề xuất' : 'AI Curated'}</option>
            <option value="vn_first">
              {isVi ? 'Ưu tiên bản Việt' : 'VN Edition First'}
            </option>
            <option value="newest">{isVi ? 'Mới xuất bản' : 'Newest'}</option>
            <option value="shortest">{isVi ? 'Đọc nhanh nhất' : 'Shortest'}</option>
          </select>
        </div>
      </div>

      {/* 10-Genre Tabs Row */}
      <div
        role="tablist"
        aria-label={isVi ? 'Thể loại sách' : 'Book genres'}
        className="flex flex-wrap gap-2"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeGenre === 'all'}
          onClick={() => {
            setActiveGenre('all');
            setShowAllInView(false);
          }}
          className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
            activeGenre === 'all'
              ? 'bg-[#1D212A] dark:bg-[#F5F2EB] text-white dark:text-[#11141C] border-transparent'
              : 'bg-[#FDFCF9] dark:bg-[#1E2330] text-[#524F49] dark:text-[#B8B2A6] border-[#E2DDD0] dark:border-[#282E3E] hover:border-[#C8433C]'
          }`}
        >
          {isVi ? 'Tất cả' : 'All'} ({books.length})
        </button>

        {BOOK_GENRES.map((genre) => {
          const count = genreCountMap[genre.id] ?? 0;
          if (count === 0) return null;
          const isSelected = activeGenre === genre.id;
          return (
            <button
              key={genre.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => {
                setActiveGenre(genre.id);
                setShowAllInView(false);
              }}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                isSelected
                  ? 'bg-[#C8433C] dark:bg-[#DF5A53] text-white border-transparent'
                  : 'bg-[#FDFCF9] dark:bg-[#1E2330] text-[#524F49] dark:text-[#B8B2A6] border-[#E2DDD0] dark:border-[#282E3E] hover:border-[#C8433C]'
              }`}
            >
              {isVi ? genre.labelVi : genre.labelEn} ({count})
            </button>
          );
        })}
      </div>

      {/* Books Grid */}
      {visibleBooks.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visibleBooks.map((book) => {
            const isSaved = savedBookIds.has(book.id);
            const genreMeta = getGenreMeta(book.topicCategory);

            return (
              <article
                key={book.id}
                id={`book-${book.id}`}
                className="rounded-2xl border border-[#E2DDD0] dark:border-[#282E3E] bg-[#FDFCF9] dark:bg-[#1E2330] p-4 flex flex-col justify-between gap-3 hover:border-[#C8433C]/60 transition-colors"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#6E6A61] dark:text-[#8E887C]">
                    <span className="truncate">
                      {genreMeta
                        ? isVi
                          ? genreMeta.labelVi
                          : genreMeta.labelEn
                        : book.topicCategory}
                    </span>
                    <span className="font-mono shrink-0">
                      {levelLabels[book.level]} · {book.pageCount}p
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onInspectBook(book)}
                    className="text-left font-serif-display text-base font-bold text-[#1A1D24] dark:text-[#F5F2EB] hover:text-[#C8433C] dark:hover:text-[#DF5A53] leading-snug transition-colors cursor-pointer block"
                  >
                    {book.title}
                  </button>

                  {book.vietnameseEdition.vietnameseTitle && (
                    <p className="text-xs font-medium text-[#146C43] dark:text-[#4ADE80]">
                      VN: {book.vietnameseEdition.vietnameseTitle}
                    </p>
                  )}

                  <p className="text-xs text-[#6E6A61] dark:text-[#8E887C]">
                    {book.authors.join(', ')}
                    {book.verification.firstPublishYear
                      ? ` · ${book.verification.firstPublishYear}`
                      : ''}
                  </p>

                  <p className="text-xs text-[#524F49] dark:text-[#B8B2A6] line-clamp-2 leading-relaxed pt-0.5">
                    {isVi ? book.shortDescriptionVi : book.shortDescriptionEn}
                  </p>
                </div>

                {/* Action & Direct Links Row */}
                <div className="pt-2.5 border-t border-[#EFECE3] dark:border-[#282E3E] space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onInspectBook(book)}
                      className="min-h-[32px] px-2.5 py-1 rounded-lg bg-[#EFECE3] dark:bg-[#171B26] hover:bg-[#1D212A] hover:text-white dark:hover:bg-[#F5F2EB] dark:hover:text-[#11141C] text-[11px] font-semibold text-[#1A1D24] dark:text-[#F5F2EB] inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <BookOpen className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>{isVi ? 'Hồ sơ kiểm chứng' : 'Verify'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleSaveBook(book)}
                      className={`min-h-[32px] px-3 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                        isSaved
                          ? 'bg-[#146C43] text-white'
                          : 'bg-[#1D212A] dark:bg-[#F5F2EB] text-white dark:text-[#11141C] hover:opacity-90'
                      }`}
                    >
                      {isSaved ? (
                        <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
                      ) : (
                        <Bookmark className="w-3 h-3 shrink-0" aria-hidden="true" />
                      )}
                      <span>
                        {isSaved
                          ? isVi
                            ? 'Đã lưu'
                            : 'Saved'
                          : isVi
                            ? 'Lưu kệ'
                            : 'Save'}
                      </span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    {book.verification.openLibraryUrl && (
                      <a
                        href={book.verification.openLibraryUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 min-h-[30px] px-2 py-1 rounded-lg border border-[#E2DDD0] dark:border-[#282E3E] hover:border-[#C8433C] text-[11px] font-medium text-[#524F49] dark:text-[#B8B2A6] hover:text-[#1A1D24] dark:hover:text-[#F5F2EB] inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap"
                      >
                        <span>Open Library</span>
                        <ExternalLink className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                      </a>
                    )}

                    {book.verification.googleBooksUrl && (
                      <a
                        href={book.verification.googleBooksUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 min-h-[30px] px-2 py-1 rounded-lg border border-[#E2DDD0] dark:border-[#282E3E] hover:border-[#C8433C] text-[11px] font-medium text-[#524F49] dark:text-[#B8B2A6] hover:text-[#1A1D24] dark:hover:text-[#F5F2EB] inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap"
                      >
                        <span>Google Books</span>
                        <ExternalLink className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-[#E2DDD0] dark:border-[#282E3E] bg-[#FDFCF9] dark:bg-[#1E2330] p-6 text-center text-xs sm:text-sm text-[#524F49] dark:text-[#B8B2A6]">
          {isVi
            ? 'Không có cuốn sách nào khớp với bộ lọc hiện tại. Hãy chọn "Tất cả" hoặc xóa từ khóa tìm kiếm.'
            : 'No books match the current filter. Reset genre or search keywords to browse all titles.'}
        </div>
      )}

      {/* Expand / Collapse Button */}
      {filteredBooks.length > 12 && (
        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={() => setShowAllInView((prev) => !prev)}
            className="min-h-[40px] px-5 py-2 rounded-xl border border-[#D8D1C2] dark:border-[#2E3648] bg-[#FDFCF9] dark:bg-[#1E2330] hover:border-[#C8433C] text-xs font-semibold text-[#1A1D24] dark:text-[#F5F2EB] transition-colors cursor-pointer"
          >
            {showAllInView
              ? isVi
                ? 'Thu gọn danh sách'
                : 'Show fewer books'
              : isVi
                ? `Xem toàn bộ ${filteredBooks.length} cuốn sách`
                : `Show all ${filteredBooks.length} books`}
          </button>
        </div>
      )}
    </section>
  );
}
