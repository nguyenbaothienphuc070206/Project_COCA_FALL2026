/**
 * Tính năng: Định nghĩa lược đồ cơ sở dữ liệu PostgreSQL (Cloud SQL + Drizzle ORM) cho ShelfPath.
 * Trường hợp sử dụng:
 * - Lưu trữ người dùng (Firebase Auth UID), danh mục sách đã kiểm chứng (40+ đầu sách đa thể loại),
 *   kệ sách cá nhân (user_shelf_items) và lịch sử hội thoại trợ lý gợi ý sách LLM (chat_messages).
 */

import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  pgTable,
  real,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const verifiedBooks = pgTable('verified_books', {
  id: text('id').primaryKey(),
  topicCategory: text('topic_category').notNull(),
  genreLabelVi: text('genre_label_vi').notNull(),
  genreLabelEn: text('genre_label_en').notNull(),
  title: text('title').notNull(),
  subtitle: text('subtitle'),
  authorsJson: text('authors_json').notNull(),
  pageCount: integer('page_count').notNull(),
  language: text('language').notNull(),
  level: text('level').notNull(),
  roadmapStepOrder: integer('roadmap_step_order').notNull(),
  roadmapStageLabelVi: text('roadmap_stage_label_vi').notNull(),
  roadmapStageLabelEn: text('roadmap_stage_label_en').notNull(),
  roadmapStepReasonVi: text('roadmap_step_reason_vi').notNull(),
  roadmapStepReasonEn: text('roadmap_step_reason_en').notNull(),
  shortDescriptionVi: text('short_description_vi').notNull(),
  shortDescriptionEn: text('short_description_en').notNull(),
  matchReasonVi: text('match_reason_vi').notNull(),
  matchReasonEn: text('match_reason_en').notNull(),
  coverColorHex: text('cover_color_hex').notNull(),
  matchedSources: text('matched_sources').notNull().default('both'),
  titleSimilarityScore: real('title_similarity_score').notNull().default(1.0),
  authorSurnameMatched: text('author_surname_matched').notNull(),
  openLibraryId: text('open_library_id'),
  openLibraryUrl: text('open_library_url'),
  googleBooksId: text('google_books_id'),
  googleBooksUrl: text('google_books_url'),
  isbn13: text('isbn13'),
  firstPublishYear: integer('first_publish_year'),
  vietnameseAvailable: boolean('vietnamese_available').notNull().default(false),
  vietnameseTitle: text('vietnamese_title'),
  vietnameseNoteVi: text('vietnamese_note_vi'),
  vietnameseNoteEn: text('vietnamese_note_en'),
  vietnameseSourceUrl: text('vietnamese_source_url'),
  vietnameseSourceName: text('vietnamese_source_name'),
  relevanceScore: real('relevance_score').notNull().default(0.9),
  diversityBonus: real('diversity_bonus').notNull().default(0.6),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const userShelfItems = pgTable(
  'user_shelf_items',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    bookId: text('book_id')
      .references(() => verifiedBooks.id, { onDelete: 'cascade' })
      .notNull(),
    status: text('status').notNull().default('to_read'),
    savedAt: timestamp('saved_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('user_shelf_items_user_book_idx').on(
      table.userId,
      table.bookId,
    ),
  ],
);

export const chatMessages = pgTable('chat_messages', {
  id: serial('id').primaryKey(),
  sessionKey: text('session_key').notNull(),
  userUid: text('user_uid'),
  role: text('role').notNull(),
  content: text('content').notNull(),
  suggestedBookIdsJson: text('suggested_book_ids_json').notNull().default('[]'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const aiModelVersions = pgTable('ai_model_versions', {
  id: serial('id').primaryKey(),
  versionTag: text('version_tag').notNull().unique(),
  baseLlmModel: text('base_llm_model').notNull().default('gemini-4-hydrogen'),
  embeddingModel: text('embedding_model').notNull().default('gemini-embedding-2'),
  weightsJson: text('weights_json').notNull(),
  optimizedPromptVi: text('optimized_prompt_vi').notNull(),
  optimizedPromptEn: text('optimized_prompt_en').notNull(),
  ndcgAt5: real('ndcg_at_5').notNull(),
  mrr: real('mrr').notNull(),
  precisionAt5: real('precision_at_5').notNull(),
  diversityScore: real('diversity_score').notNull(),
  trainingSamples: integer('training_samples').notNull().default(0),
  epochs: integer('epochs').notNull().default(0),
  lossHistoryJson: text('loss_history_json').notNull().default('[]'),
  isActive: boolean('is_active').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const aiFeedbackSignals = pgTable('ai_feedback_signals', {
  id: serial('id').primaryKey(),
  sessionKey: text('session_key').notNull(),
  bookId: text('book_id')
    .references(() => verifiedBooks.id, { onDelete: 'cascade' })
    .notNull(),
  queryText: text('query_text').notNull().default(''),
  signalType: text('signal_type').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  shelfItems: many(userShelfItems),
}));

export const verifiedBooksRelations = relations(verifiedBooks, ({ many }) => ({
  shelfItems: many(userShelfItems),
  feedbackSignals: many(aiFeedbackSignals),
}));

export const userShelfItemsRelations = relations(userShelfItems, ({ one }) => ({
  user: one(users, {
    fields: [userShelfItems.userId],
    references: [users.id],
  }),
  book: one(verifiedBooks, {
    fields: [userShelfItems.bookId],
    references: [verifiedBooks.id],
  }),
}));

export const aiFeedbackSignalsRelations = relations(
  aiFeedbackSignals,
  ({ one }) => ({
    book: one(verifiedBooks, {
      fields: [aiFeedbackSignals.bookId],
      references: [verifiedBooks.id],
    }),
  }),
);
