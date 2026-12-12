/**
 * Pure domain logic for the ShelfPath LLM Book Advisor Chatbot.
 * Strictly grounds every suggestion against verified catalog records (fail-closed)
 * and enforces HTTPS allowlisted links (Open Library & Google Books).
 */

import type { VerifiedBook } from '../types/book';
import { BOOK_GENRES } from '../data/extendedCatalogBooks';

export interface SuggestedBookLinkCard {
  id: string;
  title: string;
  vietnameseTitle?: string;
  authors: string[];
  topicCategory: string;
  level: VerifiedBook['level'];
  pageCount: number;
  isbn13?: string;
  openLibraryUrl: string;
  googleBooksUrl: string;
  internalHref: string;
  whyVi: string;
  whyEn: string;
}

const ALLOWED_BOOK_HOSTS = new Set([
  'openlibrary.org',
  'www.openlibrary.org',
  'books.google.com',
]);

export function normalizeVietnameseSearchText(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isAllowedBookLinkUrl(rawUrl: string | undefined): boolean {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(rawUrl);
    return (
      parsed.protocol === 'https:' && ALLOWED_BOOK_HOSTS.has(parsed.hostname)
    );
  } catch {
    return false;
  }
}

export function toSuggestedBookLinkCard(
  book: VerifiedBook,
): SuggestedBookLinkCard {
  const safeOpenLibraryUrl = isAllowedBookLinkUrl(
    book.verification.openLibraryUrl,
  )
    ? (book.verification.openLibraryUrl as string)
    : `https://openlibrary.org/search?q=${encodeURIComponent(book.title)}`;

  const safeGoogleBooksUrl = isAllowedBookLinkUrl(
    book.verification.googleBooksUrl,
  )
    ? (book.verification.googleBooksUrl as string)
    : `https://books.google.com/books?q=${encodeURIComponent(book.title)}`;

  return {
    id: book.id,
    title: book.title,
    vietnameseTitle: book.vietnameseEdition.vietnameseTitle,
    authors: book.authors,
    topicCategory: book.topicCategory,
    level: book.level,
    pageCount: book.pageCount,
    isbn13: book.verification.isbn13,
    openLibraryUrl: safeOpenLibraryUrl,
    googleBooksUrl: safeGoogleBooksUrl,
    internalHref: `#book-${book.id}`,
    whyVi: book.matchReasonVi || book.shortDescriptionVi,
    whyEn: book.matchReasonEn || book.shortDescriptionEn,
  };
}

export interface AdvisorRankingWeights {
  semantic: number;
  genreMatch: number;
  diversity: number;
  levelFit: number;
  vnEdition: number;
  catalogTrust: number;
}

const GENRE_KEYWORDS: Record<string, string[]> = {
  'machine-learning': [
    'ai',
    'ml',
    'machine learning',
    'deep learning',
    'tri tue nhan tao',
    'hoc may',
    'neural',
    'llm',
    'rag',
    'transformer',
    'pytorch',
    'mlops',
  ],
  'distributed-systems': [
    'code',
    'software',
    'lap trinh',
    'phan mem',
    'system design',
    'architecture',
    'clean code',
    'distributed',
    'backend',
    'microservices',
    'database',
    'he phan tan',
    'he dieu hanh',
    'thiet ke he thong',
  ],
  'cybersecurity-cloud': [
    'security',
    'cyber',
    'cybersecurity',
    'an ninh mang',
    'bao mat',
    'mat ma',
    'cryptography',
    'kubernetes',
    'k8s',
    'docker',
    'devops',
    'sre',
    'cloud',
    'dam may',
    'terraform',
    'pentesting',
  ],
  'leadership-strategy': [
    'strategy',
    'chien luoc',
    'lanh dao',
    'leadership',
    'management',
    'quan tri',
    'staff engineer',
    'tech lead',
    'okr',
    'startup',
    'khoi nghiep',
    'topologies',
  ],
  'data-science': [
    'data',
    'du lieu',
    'analytics',
    'statistics',
    'thong ke',
    'xac suat',
    'python',
    'visualization',
    'causal',
    'a/b',
    'bayesian',
  ],
  philosophy: [
    'triet hoc',
    'tu duy phan bien',
    'stoic',
    'khac ky',
    'philosophy',
    'ethics',
    'dao duc',
    'critical thinking',
    'epistemology',
  ],
  'personal-finance': [
    'tai chinh',
    'kinh te',
    'dau tu',
    'finance',
    'economics',
    'money',
    'tien',
    'investing',
    'wealth',
    'index',
  ],
  'cognitive-psychology': [
    'tam ly',
    'tu duy',
    'psychology',
    'thinking',
    'habit',
    'thoi quen',
    'tap trung',
    'focus',
    'hoc tap',
    'ghi nho',
    'ultralearning',
    'zettelkasten',
  ],
  'design-product': [
    'ux',
    'ui',
    'design',
    'thiet ke',
    'giao dien',
    'san pham',
    'product',
    'usability',
    'design system',
  ],
  'science-nature': [
    'khoa hoc',
    'vat ly',
    'sinh hoc',
    'vu tru',
    'science',
    'physics',
    'cosmos',
    'biology',
    'genetics',
    'di truyen',
    'feynman',
  ],
  'history-society': [
    'lich su',
    'xa hoi',
    'history',
    'sapiens',
    'civilization',
    'van minh',
    'nhan loai',
    'chip war',
    'ban dan',
  ],
  'math-communication': [
    'toan',
    'logic',
    'viet',
    'math',
    'writing',
    'nonfiction',
    'hoc thuat',
    'giao tiep',
    'entropy',
  ],
};

export function rankBooksForAdvisorQuery(
  query: string,
  catalog: readonly VerifiedBook[],
  limit = 14,
  trainedWeights?: AdvisorRankingWeights,
): VerifiedBook[] {
  const normQuery = normalizeVietnameseSearchText(query);
  if (!normQuery) {
    return catalog.slice(0, limit);
  }

  const w: AdvisorRankingWeights = trainedWeights ?? {
    semantic: 0.34,
    genreMatch: 0.24,
    diversity: 0.12,
    levelFit: 0.12,
    vnEdition: 0.08,
    catalogTrust: 0.10,
  };

  const tokens = normQuery.split(' ').filter((t) => t.length >= 2);
  const wantsBeginner =
    /\b(co ban|nhap mon|nguoi moi|de doc|beginner|intro|start)\b/.test(
      normQuery,
    );
  const wantsAdvanced =
    /\b(nang cao|chuyen sau|senior|staff|advanced|deep dive)\b/.test(normQuery);
  const wantsVietnamese = /\b(tieng viet|ban dich|vietnamese|vn)\b/.test(
    normQuery,
  );
  const wantsShort = /\b(ngan|mong|short|nhanh|quick)\b/.test(normQuery);

  const genreLabelMap = new Map(
    BOOK_GENRES.map((g) => [
      g.id,
      normalizeVietnameseSearchText(`${g.labelVi} ${g.labelEn}`),
    ]),
  );

  const scored = catalog.map((book) => {
    const normTitle = normalizeVietnameseSearchText(book.title);
    const normViTitle = normalizeVietnameseSearchText(
      book.vietnameseEdition.vietnameseTitle ?? '',
    );
    const normAuthors = normalizeVietnameseSearchText(book.authors.join(' '));
    const normBody = normalizeVietnameseSearchText(
      `${book.subtitle ?? ''} ${book.shortDescriptionVi} ${book.shortDescriptionEn} ${book.matchReasonVi} ${book.roadmapStepReasonVi}`,
    );
    const genreLabel = genreLabelMap.get(book.topicCategory) ?? '';
    const genreHints = GENRE_KEYWORDS[book.topicCategory] ?? [];

    let hintMatches = 0;
    for (const hint of genreHints) {
      if (normQuery.includes(hint)) {
        hintMatches += 1;
      }
    }
    const genreScore = Math.min(1, hintMatches / 2.2);

    let rawSemantic = 0;
    for (const token of tokens) {
      if (normTitle.includes(token)) rawSemantic += 3.0;
      else if (normViTitle && normViTitle.includes(token)) rawSemantic += 3.0;
      else if (normAuthors.includes(token)) rawSemantic += 2.2;
      else if (genreLabel.includes(token)) rawSemantic += 1.8;
      else if (normBody.includes(token)) rawSemantic += 1.1;
    }
    const semanticScore = Math.min(
      1,
      rawSemantic / Math.max(3, tokens.length * 2.5),
    );

    let levelFit = 0.55;
    if (wantsBeginner) {
      levelFit = book.level === 'beginner' ? 1.0 : book.level === 'intermediate' ? 0.45 : 0.15;
    } else if (wantsAdvanced) {
      levelFit = book.level === 'advanced' ? 1.0 : book.level === 'intermediate' ? 0.65 : 0.2;
    }
    if (wantsShort && book.pageCount <= 300) {
      levelFit = Math.min(1, levelFit + 0.25);
    }

    const vnScore = wantsVietnamese
      ? book.vietnameseEdition.available
        ? 1.0
        : 0.1
      : book.vietnameseEdition.available
        ? 0.65
        : 0.35;

    const trustScore = Math.min(
      1,
      (book.verification.matchedSources === 'both' ? 0.5 : 0.3) +
        (book.verification.isbn13 ? 0.25 : 0) +
        book.relevanceScore * 0.25,
    );

    const score =
      semanticScore * w.semantic +
      genreScore * w.genreMatch +
      book.diversityBonus * w.diversity +
      levelFit * w.levelFit +
      vnScore * w.vnEdition +
      trustScore * w.catalogTrust;

    return { book, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((item) => item.book);
}

export function buildAdvisorCatalogPromptContext(
  books: readonly VerifiedBook[],
): string {
  return books
    .map(
      (b) =>
        `- ID: "${b.id}" | Title: "${b.title}"${
          b.vietnameseEdition.vietnameseTitle
            ? ` (VI: "${b.vietnameseEdition.vietnameseTitle}")`
            : ''
        } | Author: ${b.authors.join(', ')} | Genre: ${b.topicCategory} | Level: ${b.level} | Pages: ${b.pageCount} | ISBN: ${b.verification.isbn13 ?? 'N/A'} | OpenLibrary: ${b.verification.openLibraryUrl ?? 'N/A'} | GoogleBooks: ${b.verification.googleBooksUrl ?? 'N/A'}`,
    )
    .join('\n');
}

/**
 * Strictly validates LLM-selected book IDs against the verified catalog (fail-closed).
 * Any ID not present in `catalog` is silently discarded.
 */
export function resolveVerifiedBookSuggestions(
  suggestedIds: readonly string[],
  catalog: readonly VerifiedBook[],
  fallbackQuery: string,
  maxCount = 4,
): SuggestedBookLinkCard[] {
  const byId = new Map(catalog.map((b) => [b.id, b]));
  const picked: VerifiedBook[] = [];
  const seen = new Set<string>();

  for (const rawId of suggestedIds) {
    const cleanId = rawId.trim();
    if (!cleanId || seen.has(cleanId)) continue;
    const verified = byId.get(cleanId);
    if (verified) {
      seen.add(cleanId);
      picked.push(verified);
      if (picked.length >= maxCount) break;
    }
  }

  // If the LLM returned fewer than 2 valid IDs, supplement strictly from top ranked verified catalog books
  if (picked.length === 0) {
    const ranked = rankBooksForAdvisorQuery(fallbackQuery, catalog, maxCount);
    for (const book of ranked) {
      if (!seen.has(book.id)) {
        seen.add(book.id);
        picked.push(book);
      }
      if (picked.length >= Math.min(3, maxCount)) break;
    }
  }

  return picked.map(toSuggestedBookLinkCard);
}
