import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { MOCK_VERIFIED_BOOKS } from '../data/mockBooks';
import { BOOK_GENRES } from '../data/extendedCatalogBooks';
import {
  isAllowedBookLinkUrl,
  rankBooksForAdvisorQuery,
  resolveVerifiedBookSuggestions,
} from './bookAdvisorLogic';
import { SYSTEM_PAGES_CONTENT } from '../data/publicPagesContent';

test('Catalog contains at least 40 unique verified books across 10 genres with valid HTTPS catalog links and ISBN-13', () => {
  assert.ok(
    MOCK_VERIFIED_BOOKS.length >= 40,
    `Expected >= 40 books, got ${MOCK_VERIFIED_BOOKS.length}`,
  );
  assert.equal(BOOK_GENRES.length, 10, 'Expected 10 curated book genres');

  const ids = new Set<string>();
  const representedGenres = new Set<string>();

  for (const book of MOCK_VERIFIED_BOOKS) {
    assert.ok(!ids.has(book.id), `Duplicate book id: ${book.id}`);
    ids.add(book.id);
    representedGenres.add(book.topicCategory);

    assert.ok(
      isAllowedBookLinkUrl(book.verification.openLibraryUrl),
      `Invalid Open Library URL for ${book.id}: ${book.verification.openLibraryUrl}`,
    );
    assert.ok(
      isAllowedBookLinkUrl(book.verification.googleBooksUrl),
      `Invalid Google Books URL for ${book.id}: ${book.verification.googleBooksUrl}`,
    );
    assert.ok(
      book.verification.isbn13 && book.verification.isbn13.length >= 10,
      `Missing ISBN-13 for ${book.id}`,
    );
  }

  for (const genre of BOOK_GENRES) {
    assert.ok(
      representedGenres.has(genre.id),
      `Genre ${genre.id} has zero books in catalog`,
    );
  }
});

test('Book Advisor logic strictly rejects hallucinated IDs and returns verified HTTPS links', () => {
  const ranked = rankBooksForAdvisorQuery(
    'sách system design clean code cho lập trình viên',
    MOCK_VERIFIED_BOOKS,
    6,
  );
  assert.ok(ranked.length >= 3);
  assert.ok(
    ranked.some((b) => b.topicCategory === 'distributed-systems'),
    'Expected distributed-systems books ranked high for system design query',
  );

  // Mix hallucinated IDs with one real ID
  const realId = MOCK_VERIFIED_BOOKS[0].id;
  const resolved = resolveVerifiedBookSuggestions(
    ['fake-hallucinated-999', realId, 'invented-book-xyz'],
    MOCK_VERIFIED_BOOKS,
    'machine learning',
    4,
  );
  assert.equal(resolved.length, 1, 'Hallucinated IDs must be strictly dropped');
  assert.equal(resolved[0].id, realId);
  assert.ok(isAllowedBookLinkUrl(resolved[0].openLibraryUrl));
  assert.ok(isAllowedBookLinkUrl(resolved[0].googleBooksUrl));
  assert.equal(resolved[0].internalHref, `#book-${realId}`);

  // When all IDs are hallucinated, fallback strictly picks verified catalog books
  const fallback = resolveVerifiedBookSuggestions(
    ['hallucinated-1', 'hallucinated-2'],
    MOCK_VERIFIED_BOOKS,
    'tâm lý học tư duy',
    3,
  );
  assert.ok(fallback.length >= 2);
  for (const card of fallback) {
    assert.ok(MOCK_VERIFIED_BOOKS.some((b) => b.id === card.id));
    assert.ok(isAllowedBookLinkUrl(card.openLibraryUrl));
    assert.ok(isAllowedBookLinkUrl(card.googleBooksUrl));
  }
});

test('Contact email placeholders no longer contain [FILL IN: contact@yourdomain.edu]', () => {
  assert.equal(
    SYSTEM_PAGES_CONTENT.vi.footer.contactEmailPlaceholder,
    'contact@yourdomain.edu',
  );
  assert.equal(
    SYSTEM_PAGES_CONTENT.en.footer.contactEmailPlaceholder,
    'contact@yourdomain.edu',
  );

  const layoutContent = fs.readFileSync(
    path.join(process.cwd(), 'app', 'layout.tsx'),
    'utf8',
  );
  assert.equal(
    layoutContent.includes('[FILL IN: contact@yourdomain.edu]'),
    false,
    'app/layout.tsx must not contain [FILL IN: contact@yourdomain.edu]',
  );
});
