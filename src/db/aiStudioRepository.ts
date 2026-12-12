/**
 * Cloud SQL PostgreSQL repository for Enterprise AI Model Registry (`ai_model_versions`)
 * and User Preference Feedback Signals (`ai_feedback_signals`).
 */

import { count, desc, eq } from 'drizzle-orm';
import { db, isSqlConfigured } from './index.ts';
import { aiFeedbackSignals, aiModelVersions } from './schema.ts';
import { AI_CONFIG } from '../config/constants';
import { MOCK_VERIFIED_BOOKS } from '../data/mockBooks';
import {
  DEFAULT_BASELINE_WEIGHTS,
  DEFAULT_OPTIMIZED_PROMPT_EN,
  DEFAULT_OPTIMIZED_PROMPT_VI,
  evaluateRankingModel,
  type EpochLossPoint,
  type FeedbackTrainingSignal,
  type RankingFeatureWeights,
} from '../lib/aiTrainingEngine';
import { ensureVerifiedBooksSeeded } from './catalogRepository';

export interface StoredAiModelVersion {
  id: number;
  versionTag: string;
  baseLlmModel: string;
  embeddingModel: string;
  weights: RankingFeatureWeights;
  optimizedPromptVi: string;
  optimizedPromptEn: string;
  ndcgAt5: number;
  mrr: number;
  precisionAt5: number;
  diversityScore: number;
  trainingSamples: number;
  epochs: number;
  lossHistory: EpochLossPoint[];
  isActive: boolean;
  createdAtIso: string;
}

type AiModelRow = typeof aiModelVersions.$inferSelect;

function mapRowToModelVersion(row: AiModelRow): StoredAiModelVersion {
  let weights: RankingFeatureWeights = { ...DEFAULT_BASELINE_WEIGHTS };
  try {
    const parsed = JSON.parse(row.weightsJson);
    if (parsed && typeof parsed.semantic === 'number') {
      weights = parsed as RankingFeatureWeights;
    }
  } catch {
    weights = { ...DEFAULT_BASELINE_WEIGHTS };
  }

  let lossHistory: EpochLossPoint[] = [];
  try {
    const parsed = JSON.parse(row.lossHistoryJson);
    if (Array.isArray(parsed)) {
      lossHistory = parsed as EpochLossPoint[];
    }
  } catch {
    lossHistory = [];
  }

  return {
    id: row.id,
    versionTag: row.versionTag,
    baseLlmModel: row.baseLlmModel,
    embeddingModel: row.embeddingModel,
    weights,
    optimizedPromptVi: row.optimizedPromptVi,
    optimizedPromptEn: row.optimizedPromptEn,
    ndcgAt5: row.ndcgAt5,
    mrr: row.mrr,
    precisionAt5: row.precisionAt5,
    diversityScore: row.diversityScore,
    trainingSamples: row.trainingSamples,
    epochs: row.epochs,
    lossHistory,
    isActive: row.isActive,
    createdAtIso: row.createdAt.toISOString(),
  };
}

function buildFallbackBaselineModel(): StoredAiModelVersion {
  const metrics = evaluateRankingModel(
    MOCK_VERIFIED_BOOKS,
    DEFAULT_BASELINE_WEIGHTS,
  );
  return {
    id: 1,
    versionTag: 'v1.0-baseline',
    baseLlmModel: AI_CONFIG.defaultModel,
    embeddingModel: AI_CONFIG.embeddingModel,
    weights: { ...DEFAULT_BASELINE_WEIGHTS },
    optimizedPromptVi: DEFAULT_OPTIMIZED_PROMPT_VI,
    optimizedPromptEn: DEFAULT_OPTIMIZED_PROMPT_EN,
    ndcgAt5: metrics.ndcgAt5,
    mrr: metrics.mrr,
    precisionAt5: metrics.precisionAt5,
    diversityScore: metrics.diversityScore,
    trainingSamples: 0,
    epochs: 0,
    lossHistory: [],
    isActive: true,
    createdAtIso: '2026-12-11T00:00:00.000Z',
  };
}

let baselineSeeded = false;

export async function ensureBaselineModelSeeded(): Promise<void> {
  if (baselineSeeded || !isSqlConfigured()) return;
  try {
    const existing = await db
      .select({ id: aiModelVersions.id })
      .from(aiModelVersions)
      .limit(1);

    if (existing.length === 0) {
      const metrics = evaluateRankingModel(
        MOCK_VERIFIED_BOOKS,
        DEFAULT_BASELINE_WEIGHTS,
      );
      await db
        .insert(aiModelVersions)
        .values({
          versionTag: 'v1.0-baseline',
          baseLlmModel: AI_CONFIG.defaultModel,
          embeddingModel: AI_CONFIG.embeddingModel,
          weightsJson: JSON.stringify(DEFAULT_BASELINE_WEIGHTS),
          optimizedPromptVi: DEFAULT_OPTIMIZED_PROMPT_VI,
          optimizedPromptEn: DEFAULT_OPTIMIZED_PROMPT_EN,
          ndcgAt5: metrics.ndcgAt5,
          mrr: metrics.mrr,
          precisionAt5: metrics.precisionAt5,
          diversityScore: metrics.diversityScore,
          trainingSamples: 0,
          epochs: 0,
          lossHistoryJson: '[]',
          isActive: true,
        })
        .onConflictDoNothing({ target: aiModelVersions.versionTag });
    }
    baselineSeeded = true;
  } catch (error) {
    console.error('[aiStudioRepository] Baseline seed failed:', error);
    throw new Error('Failed to seed baseline AI model version.', {
      cause: error,
    });
  }
}

export async function listModelVersionsFromDb(): Promise<
  StoredAiModelVersion[]
> {
  if (!isSqlConfigured()) {
    return [buildFallbackBaselineModel()];
  }
  try {
    await ensureBaselineModelSeeded();
    const rows = await db
      .select()
      .from(aiModelVersions)
      .orderBy(desc(aiModelVersions.createdAt), desc(aiModelVersions.id));
    return rows.map(mapRowToModelVersion);
  } catch (error) {
    console.error('[aiStudioRepository] listModelVersions failed:', error);
    throw new Error('Failed to load AI model registry.', { cause: error });
  }
}

export async function getActiveModelVersionFromDb(): Promise<StoredAiModelVersion> {
  if (!isSqlConfigured()) {
    return buildFallbackBaselineModel();
  }
  try {
    await ensureBaselineModelSeeded();
    const rows = await db
      .select()
      .from(aiModelVersions)
      .where(eq(aiModelVersions.isActive, true))
      .orderBy(desc(aiModelVersions.id))
      .limit(1);
    if (rows[0]) {
      return mapRowToModelVersion(rows[0]);
    }
    const latest = await db
      .select()
      .from(aiModelVersions)
      .orderBy(desc(aiModelVersions.id))
      .limit(1);
    return latest[0]
      ? mapRowToModelVersion(latest[0])
      : buildFallbackBaselineModel();
  } catch (error) {
    console.error('[aiStudioRepository] getActiveModelVersion failed:', error);
    return buildFallbackBaselineModel();
  }
}

export async function saveTrainedModelVersionInDb(params: {
  versionTag: string;
  baseLlmModel: string;
  embeddingModel: string;
  weights: RankingFeatureWeights;
  optimizedPromptVi: string;
  optimizedPromptEn: string;
  ndcgAt5: number;
  mrr: number;
  precisionAt5: number;
  diversityScore: number;
  trainingSamples: number;
  epochs: number;
  lossHistory: EpochLossPoint[];
  autoPromote: boolean;
}): Promise<StoredAiModelVersion> {
  if (!isSqlConfigured()) {
    return {
      id: Date.now(),
      versionTag: params.versionTag,
      baseLlmModel: params.baseLlmModel,
      embeddingModel: params.embeddingModel,
      weights: params.weights,
      optimizedPromptVi: params.optimizedPromptVi,
      optimizedPromptEn: params.optimizedPromptEn,
      ndcgAt5: params.ndcgAt5,
      mrr: params.mrr,
      precisionAt5: params.precisionAt5,
      diversityScore: params.diversityScore,
      trainingSamples: params.trainingSamples,
      epochs: params.epochs,
      lossHistory: params.lossHistory,
      isActive: params.autoPromote,
      createdAtIso: new Date().toISOString(),
    };
  }

  try {
    await ensureBaselineModelSeeded();
    if (params.autoPromote) {
      await db.update(aiModelVersions).set({ isActive: false });
    }

    const inserted = await db
      .insert(aiModelVersions)
      .values({
        versionTag: params.versionTag,
        baseLlmModel: params.baseLlmModel,
        embeddingModel: params.embeddingModel,
        weightsJson: JSON.stringify(params.weights),
        optimizedPromptVi: params.optimizedPromptVi,
        optimizedPromptEn: params.optimizedPromptEn,
        ndcgAt5: params.ndcgAt5,
        mrr: params.mrr,
        precisionAt5: params.precisionAt5,
        diversityScore: params.diversityScore,
        trainingSamples: params.trainingSamples,
        epochs: params.epochs,
        lossHistoryJson: JSON.stringify(params.lossHistory),
        isActive: params.autoPromote,
      })
      .returning();

    return mapRowToModelVersion(inserted[0]);
  } catch (error) {
    console.error('[aiStudioRepository] saveTrainedModelVersion failed:', error);
    throw new Error('Failed to save trained AI model checkpoint.', {
      cause: error,
    });
  }
}

export async function activateModelVersionInDb(
  versionId: number,
): Promise<StoredAiModelVersion | null> {
  if (!isSqlConfigured()) {
    return buildFallbackBaselineModel();
  }
  try {
    const target = await db
      .select()
      .from(aiModelVersions)
      .where(eq(aiModelVersions.id, versionId))
      .limit(1);
    if (!target[0]) return null;

    await db.update(aiModelVersions).set({ isActive: false });
    const updated = await db
      .update(aiModelVersions)
      .set({ isActive: true })
      .where(eq(aiModelVersions.id, versionId))
      .returning();

    return updated[0] ? mapRowToModelVersion(updated[0]) : null;
  } catch (error) {
    console.error('[aiStudioRepository] activateModelVersion failed:', error);
    throw new Error('Failed to promote/rollback AI model version.', {
      cause: error,
    });
  }
}

export async function recordFeedbackSignalInDb(params: {
  sessionKey: string;
  bookId: string;
  queryText: string;
  signalType: 'save' | 'dismiss' | 'helpful' | 'unhelpful' | 'inspect';
}): Promise<boolean> {
  if (!isSqlConfigured()) return false;
  try {
    await ensureVerifiedBooksSeeded();
    await db.insert(aiFeedbackSignals).values({
      sessionKey: params.sessionKey,
      bookId: params.bookId,
      queryText: params.queryText.slice(0, 300),
      signalType: params.signalType,
    });
    return true;
  } catch (error) {
    console.error('[aiStudioRepository] recordFeedbackSignal failed:', error);
    return false;
  }
}

export async function listRecentFeedbackSignalsFromDb(limit = 120): Promise<{
  signals: FeedbackTrainingSignal[];
  totalCount: number;
}> {
  if (!isSqlConfigured()) {
    return { signals: [], totalCount: 0 };
  }
  try {
    const [rows, countRows] = await Promise.all([
      db
        .select()
        .from(aiFeedbackSignals)
        .orderBy(desc(aiFeedbackSignals.createdAt))
        .limit(limit),
      db.select({ total: count() }).from(aiFeedbackSignals),
    ]);

    const signals: FeedbackTrainingSignal[] = rows.map((r) => ({
      bookId: r.bookId,
      queryText: r.queryText,
      signalType:
        r.signalType === 'save' ||
        r.signalType === 'dismiss' ||
        r.signalType === 'helpful' ||
        r.signalType === 'unhelpful'
          ? r.signalType
          : 'inspect',
    }));

    return {
      signals,
      totalCount: Number(countRows[0]?.total ?? signals.length),
    };
  } catch (error) {
    console.error('[aiStudioRepository] listRecentFeedbackSignals failed:', error);
    return { signals: [], totalCount: 0 };
  }
}
