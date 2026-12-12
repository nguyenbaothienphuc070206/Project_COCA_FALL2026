import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI, Type } from '@google/genai';
import { z } from 'zod';
import {
  getActiveModelVersionFromDb,
  listModelVersionsFromDb,
  listRecentFeedbackSignalsFromDb,
  saveTrainedModelVersionInDb,
} from '@/src/db/aiStudioRepository';
import { listCatalogBooksFromDb } from '@/src/db/catalogRepository';
import { MOCK_VERIFIED_BOOKS } from '@/src/data/mockBooks';
import {
  DEFAULT_OPTIMIZED_PROMPT_EN,
  DEFAULT_OPTIMIZED_PROMPT_VI,
  trainRankingModelGradientDescent,
  type RankingFeatureWeights,
} from '@/src/lib/aiTrainingEngine';
import { AI_CONFIG } from '@/src/config/constants';

export const dynamic = 'force-dynamic';

const TrainRequestSchema = z.object({
  epochs: z.number().int().min(4).max(60).default(24),
  learningRate: z.number().min(0.05).max(0.8).default(0.28),
  l2Lambda: z.number().min(0).max(0.2).default(0.008),
  optimizeLlmPrompt: z.boolean().default(true),
  autoPromote: z.boolean().default(true),
});

const PROMPT_DISTILLATION_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    optimizedPromptVi: {
      type: Type.STRING,
      description:
        'Refined fail-closed Vietnamese system instruction for ShelfPath Book Advisor incorporating the learned ranking priorities (under 900 chars).',
    },
    optimizedPromptEn: {
      type: Type.STRING,
      description:
        'Refined fail-closed English system instruction for ShelfPath Book Advisor incorporating the learned ranking priorities (under 900 chars).',
    },
  },
  required: ['optimizedPromptVi', 'optimizedPromptEn'],
};

async function distillPromptPolicyWithGemini(params: {
  weights: RankingFeatureWeights;
  ndcgAt5: number;
  mrr: number;
  catalogSize: number;
  feedbackCount: number;
  currentPromptVi: string;
  currentPromptEn: string;
}): Promise<{
  optimizedPromptVi: string;
  optimizedPromptEn: string;
  usedModel: string;
  distilledWithLlm: boolean;
}> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return {
      optimizedPromptVi: params.currentPromptVi,
      optimizedPromptEn: params.currentPromptEn,
      usedModel: AI_CONFIG.defaultModel,
      distilledWithLlm: false,
    };
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: { 'User-Agent': 'aistudio-build' },
    },
  });

  const sortedWeights = Object.entries(params.weights)
    .sort((a, b) => b[1] - a[1])
    .map(([k, v]) => `${k}=${(v * 100).toFixed(1)}%`)
    .join(', ');

  const distillationPrompt = `You are an enterprise DSPy-style LLM Prompt Policy Optimizer for ShelfPath (a verified self-learning book roadmap advisor).
Our Pairwise RankNet Gradient Descent training just converged on ${params.catalogSize} ISBN-verified books across 12 disciplines and ${params.feedbackCount} real user feedback signals.
Learned feature weights (highest to lowest): ${sortedWeights}.
Measured evaluation metrics: nDCG@5=${params.ndcgAt5.toFixed(4)}, MRR=${params.mrr.toFixed(4)}.

Task: Produce concise, high-precision system instructions (one Vietnamese, one English) for the Book Advisor chatbot that:
1. Enforce strict Fail-Closed grounding (ONLY cite book IDs from the provided VERIFIED CATALOG LIST; never fabricate titles, authors, or links).
2. Reflect the learned ranking priorities (especially top weights) when sequencing 2-4 books from foundational to advanced.
3. Keep each prompt crisp, practical, and under 800 characters.`;

  const modelsToTry = Array.from(
    new Set([AI_CONFIG.defaultModel, 'gemini-3.5-flash']),
  );

  for (const modelName of modelsToTry) {
    try {
      const response = await ai.models.generateContent({
        model: modelName,
        contents: distillationPrompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: PROMPT_DISTILLATION_SCHEMA,
        },
      });
      if (response.text) {
        const parsed = JSON.parse(response.text) as {
          optimizedPromptVi?: string;
          optimizedPromptEn?: string;
        };
        if (
          parsed.optimizedPromptVi &&
          parsed.optimizedPromptVi.trim().length >= 80 &&
          parsed.optimizedPromptEn &&
          parsed.optimizedPromptEn.trim().length >= 80
        ) {
          return {
            optimizedPromptVi: parsed.optimizedPromptVi.trim(),
            optimizedPromptEn: parsed.optimizedPromptEn.trim(),
            usedModel: modelName,
            distilledWithLlm: true,
          };
        }
      }
    } catch (err) {
      console.warn(
        `[api/ai-studio/train] Prompt distillation failed on ${modelName}:`,
        err instanceof Error ? err.message : err,
      );
    }
  }

  return {
    optimizedPromptVi: params.currentPromptVi,
    optimizedPromptEn: params.currentPromptEn,
    usedModel: AI_CONFIG.defaultModel,
    distilledWithLlm: false,
  };
}

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.json().catch(() => ({}));
    const parsed = TrainRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: 'Tham số huấn luyện không hợp lệ.',
          errorEn: 'Invalid training hyperparameters.',
        },
        { status: 400 },
      );
    }

    const { epochs, learningRate, l2Lambda, optimizeLlmPrompt, autoPromote } =
      parsed.data;

    const [catalogRes, activeModel, existingVersions, feedbackRes] =
      await Promise.all([
        listCatalogBooksFromDb().catch(() => ({
          books: [...MOCK_VERIFIED_BOOKS],
          source: 'fallback' as const,
        })),
        getActiveModelVersionFromDb(),
        listModelVersionsFromDb(),
        listRecentFeedbackSignalsFromDb(150),
      ]);

    const catalog =
      catalogRes.books.length > 0 ? catalogRes.books : MOCK_VERIFIED_BOOKS;

    // 1. Run real deterministic Pairwise RankNet Gradient Descent
    const trainingRun = trainRankingModelGradientDescent({
      catalog,
      initialWeights: activeModel.weights,
      feedbackSignals: feedbackRes.signals,
      epochs,
      learningRate,
      l2Lambda,
    });

    // 2. Optionally run Gemini 4 DSPy-style LLM Prompt Policy Distillation
    let optimizedPromptVi =
      activeModel.optimizedPromptVi || DEFAULT_OPTIMIZED_PROMPT_VI;
    let optimizedPromptEn =
      activeModel.optimizedPromptEn || DEFAULT_OPTIMIZED_PROMPT_EN;
    let usedLlmModel: string = AI_CONFIG.defaultModel;
    let distilledWithLlm = false;

    if (optimizeLlmPrompt) {
      const distilled = await distillPromptPolicyWithGemini({
        weights: trainingRun.weights,
        ndcgAt5: trainingRun.trainedMetrics.ndcgAt5,
        mrr: trainingRun.trainedMetrics.mrr,
        catalogSize: catalog.length,
        feedbackCount: feedbackRes.totalCount,
        currentPromptVi: optimizedPromptVi,
        currentPromptEn: optimizedPromptEn,
      });
      optimizedPromptVi = distilled.optimizedPromptVi;
      optimizedPromptEn = distilled.optimizedPromptEn;
      usedLlmModel = distilled.usedModel;
      distilledWithLlm = distilled.distilledWithLlm;
    }

    // 3. Persist versioned checkpoint to Cloud SQL PostgreSQL
    const nextMinor = existingVersions.length;
    const timestampSuffix = Date.now().toString(36).slice(-4);
    const versionTag = `v2.${nextMinor}-ranknet-${timestampSuffix}`;

    const savedVersion = await saveTrainedModelVersionInDb({
      versionTag,
      baseLlmModel: usedLlmModel,
      embeddingModel: AI_CONFIG.embeddingModel,
      weights: trainingRun.weights,
      optimizedPromptVi,
      optimizedPromptEn,
      ndcgAt5: trainingRun.trainedMetrics.ndcgAt5,
      mrr: trainingRun.trainedMetrics.mrr,
      precisionAt5: trainingRun.trainedMetrics.precisionAt5,
      diversityScore: trainingRun.trainedMetrics.diversityScore,
      trainingSamples: trainingRun.trainingSamples,
      epochs: trainingRun.epochs,
      lossHistory: trainingRun.lossHistory,
      autoPromote,
    });

    const updatedVersions = await listModelVersionsFromDb();

    return NextResponse.json(
      {
        version: savedVersion,
        baselineMetrics: trainingRun.baselineMetrics,
        trainedMetrics: trainingRun.trainedMetrics,
        distilledWithLlm,
        feedbackUsed: feedbackRes.totalCount,
        versions: updatedVersions,
      },
      { status: 200 },
    );
  } catch (err) {
    console.error('[api/ai-studio/train][POST] error:', err);
    return NextResponse.json(
      {
        error: 'Quá trình tự động huấn luyện mô hình gặp lỗi. Vui lòng thử lại.',
        errorEn: 'Automated AI training failed. Please retry.',
      },
      { status: 500 },
    );
  }
}
