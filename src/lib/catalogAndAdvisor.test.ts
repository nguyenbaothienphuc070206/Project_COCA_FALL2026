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
import {
  BENCHMARK_EVAL_QUERIES,
  DEFAULT_BASELINE_WEIGHTS,
  evaluateRankingModel,
  trainRankingModelGradientDescent,
} from './aiTrainingEngine';
import { SYSTEM_PAGES_CONTENT } from '../data/publicPagesContent';

test('Catalog contains at least 100 unique verified books across 12 genres with unique ISBN-13s and valid HTTPS links', () => {
  assert.ok(
    MOCK_VERIFIED_BOOKS.length >= 100,
    `Expected >= 100 books, got ${MOCK_VERIFIED_BOOKS.length}`,
  );
  assert.equal(BOOK_GENRES.length, 12, 'Expected 12 curated enterprise book genres');

  const ids = new Set<string>();
  const isbns = new Set<string>();
  const titles = new Set<string>();
  const representedGenres = new Set<string>();

  for (const book of MOCK_VERIFIED_BOOKS) {
    assert.ok(!ids.has(book.id), `Duplicate book id: ${book.id}`);
    ids.add(book.id);

    const normTitle = book.title.trim().toLowerCase();
    assert.ok(!titles.has(normTitle), `Duplicate book title: ${book.title}`);
    titles.add(normTitle);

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
    assert.ok(
      !isbns.has(book.verification.isbn13),
      `Duplicate ISBN-13 ${book.verification.isbn13} on ${book.id}`,
    );
    isbns.add(book.verification.isbn13);
  }

  for (const genre of BOOK_GENRES) {
    assert.ok(
      representedGenres.has(genre.id),
      `Genre ${genre.id} has zero books in catalog`,
    );
  }
});

test('Book Advisor logic supports all 12 genres (including Cybersecurity & Leadership) and strictly rejects hallucinated IDs', () => {
  const cyberRanked = rankBooksForAdvisorQuery(
    'sách kubernetes SRE an ninh mạng mật mã học',
    MOCK_VERIFIED_BOOKS,
    6,
  );
  assert.ok(cyberRanked.length >= 3);
  assert.ok(
    cyberRanked.some((b) => b.topicCategory === 'cybersecurity-cloud'),
    'Expected cybersecurity-cloud books ranked high for Kubernetes/Security query',
  );

  const leadRanked = rankBooksForAdvisorQuery(
    'chiến lược lãnh đạo staff engineer team topologies OKR',
    MOCK_VERIFIED_BOOKS,
    6,
  );
  assert.ok(
    leadRanked.some((b) => b.topicCategory === 'leadership-strategy'),
    'Expected leadership-strategy books ranked high for strategy/leadership query',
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

test('Pairwise RankNet Gradient Descent reduces pairwise loss and computes real IR metrics across all 24 benchmark queries', () => {
  assert.equal(BENCHMARK_EVAL_QUERIES.length, 24);

  const baseline = evaluateRankingModel(
    MOCK_VERIFIED_BOOKS,
    DEFAULT_BASELINE_WEIGHTS,
  );
  assert.equal(baseline.evaluatedQueries, 24);
  assert.ok(baseline.ndcgAt5 > 0.5 && baseline.ndcgAt5 <= 1.0);
  assert.ok(baseline.mrr > 0.5 && baseline.mrr <= 1.0);

  const run = trainRankingModelGradientDescent({
    catalog: MOCK_VERIFIED_BOOKS,
    initialWeights: DEFAULT_BASELINE_WEIGHTS,
    feedbackSignals: [
      {
        bookId: 'ent-cyber-02',
        queryText: 'kubernetes cloud infrastructure',
        signalType: 'save',
      },
      {
        bookId: 'ent-ml-01',
        queryText: 'LLM engineering production RAG',
        signalType: 'helpful',
      },
    ],
    epochs: 16,
    learningRate: 0.3,
    l2Lambda: 0.005,
  });

  assert.equal(run.lossHistory.length, 16);
  assert.ok(run.trainingSamples > 100);
  const firstLoss = run.lossHistory[0].loss;
  const finalLoss = run.lossHistory[run.lossHistory.length - 1].loss;
  assert.ok(
    finalLoss < firstLoss,
    `Expected gradient descent loss to decrease (${firstLoss} -> ${finalLoss})`,
  );

  const weightSum =
    run.weights.semantic +
    run.weights.genreMatch +
    run.weights.diversity +
    run.weights.levelFit +
    run.weights.vnEdition +
    run.weights.catalogTrust;
  assert.ok(
    Math.abs(weightSum - 1.0) < 0.01,
    `Normalized weights must sum to ~1.0, got ${weightSum}`,
  );
  assert.ok(run.trainedMetrics.ndcgAt5 >= baseline.ndcgAt5 - 0.02);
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
