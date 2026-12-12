'use client';

/**
 * Enterprise AI Model Studio View.
 * Provides live automated Pairwise RankNet Gradient Descent training, Gemini 4 DSPy-style
 * prompt policy distillation, versioned Model Registry (Deploy/Rollback), and Live Catalog
 * Auto-Discovery backed by Cloud SQL PostgreSQL and Open Library verification.
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  BookPlus,
  CheckCircle2,
  Cpu,
  History,
  Loader2,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useTranslation } from '@/src/i18n/useTranslation';
import { BOOK_GENRES } from '@/src/data/extendedCatalogBooks';
import {
  DEFAULT_BASELINE_WEIGHTS,
  type EpochLossPoint,
  type RankingFeatureWeights,
} from '@/src/lib/aiTrainingEngine';
import type { VerifiedBook } from '@/src/types/book';

interface StoredModelVersionDTO {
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

interface GenreStatDTO {
  id: string;
  labelVi: string;
  labelEn: string;
  accentHex: string;
  count: number;
}

interface ModelsApiResponse {
  activeModel: StoredModelVersionDTO;
  versions: StoredModelVersionDTO[];
  feedbackCount: number;
  catalogSize: number;
  genreStats: GenreStatDTO[];
  aiReady: boolean;
  defaultLlmModel: string;
  embeddingModel: string;
}

interface AIModelStudioViewProps {
  onCatalogExpanded?: () => void;
  onInspectBook?: (book: VerifiedBook) => void;
}

const FEATURE_LABELS: Record<
  keyof RankingFeatureWeights,
  { vi: string; en: string }
> = {
  semantic: { vi: 'Ngữ nghĩa', en: 'Semantic' },
  genreMatch: { vi: 'Chuyên ngành', en: 'Genre Fit' },
  diversity: { vi: 'Đa dạng MMR', en: 'Diversity' },
  levelFit: { vi: 'Trình độ', en: 'Level Fit' },
  vnEdition: { vi: 'Bản Việt', en: 'VN Edition' },
  catalogTrust: { vi: 'Độ tin cậy', en: 'Catalog Trust' },
};

export function AIModelStudioView({
  onCatalogExpanded,
  onInspectBook,
}: AIModelStudioViewProps) {
  const { locale } = useTranslation();
  const isVi = locale === 'vi';

  const [studioData, setStudioData] = useState<ModelsApiResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Training controls
  const [epochs, setEpochs] = useState(24);
  const [learningRate, setLearningRate] = useState(0.28);
  const [optimizeLlmPrompt, setOptimizeLlmPrompt] = useState(true);
  const [autoPromote, setAutoPromote] = useState(true);
  const [isTraining, setIsTraining] = useState(false);
  const [trainingBanner, setTrainingBanner] = useState<string | null>(null);
  const [switchingVersionId, setSwitchingVersionId] = useState<number | null>(
    null,
  );

  // Live Catalog Auto-Discovery controls
  const [discoverTopic, setDiscoverTopic] = useState('');
  const [discoverGenre, setDiscoverGenre] = useState<string>(
    'cybersecurity-cloud',
  );
  const [isDiscovering, setIsDiscovering] = useState(false);
  const [discoverResult, setDiscoverResult] = useState<{
    addedBooks: VerifiedBook[];
    rejectedCount: number;
    message: string;
  } | null>(null);

  const loadModels = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const res = await fetch('/api/ai-studio/models', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to load AI model registry');
      }
      setStudioData(data as ModelsApiResponse);
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : isVi
            ? 'Không thể tải dữ liệu AI Studio.'
            : 'Unable to load AI Studio metrics.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [isVi]);

  useEffect(() => {
    void loadModels();
  }, [loadModels]);

  const handleRunTraining = async () => {
    if (isTraining) return;
    setIsTraining(true);
    setTrainingBanner(null);
    try {
      const res = await fetch('/api/ai-studio/train', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          epochs,
          learningRate,
          l2Lambda: 0.008,
          optimizeLlmPrompt,
          autoPromote,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          isVi ? data.error || 'Huấn luyện thất bại.' : data.errorEn || 'Training failed.',
        );
      }
      const saved = data.version as StoredModelVersionDTO;
      const distilled = Boolean(data.distilledWithLlm);
      setTrainingBanner(
        isVi
          ? `Đã huấn luyện thành công ${saved.versionTag} (${saved.epochs} epochs, nDCG@5 = ${(saved.ndcgAt5 * 100).toFixed(1)}%, MRR = ${(saved.mrr * 100).toFixed(1)}%)${distilled ? ' và chưng cất chính sách nhắc Gemini 4.' : '.'}`
          : `Trained ${saved.versionTag} (${saved.epochs} epochs, nDCG@5 = ${(saved.ndcgAt5 * 100).toFixed(1)}%, MRR = ${(saved.mrr * 100).toFixed(1)}%)${distilled ? ' with Gemini 4 prompt distillation.' : '.'}`,
      );
      await loadModels();
    } catch (err) {
      setTrainingBanner(
        err instanceof Error
          ? err.message
          : isVi
            ? 'Không thể hoàn tất huấn luyện.'
            : 'Training run failed.',
      );
    } finally {
      setIsTraining(false);
    }
  };

  const handleActivateVersion = async (versionId: number) => {
    if (switchingVersionId !== null) return;
    setSwitchingVersionId(versionId);
    try {
      const res = await fetch('/api/ai-studio/models', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ versionId }),
      });
      if (res.ok) {
        await loadModels();
      }
    } finally {
      setSwitchingVersionId(null);
    }
  };

  const handleDiscoverBooks = async (e: React.FormEvent) => {
    e.preventDefault();
    const topicTrimmed = discoverTopic.trim();
    if (!topicTrimmed || isDiscovering) return;
    setIsDiscovering(true);
    setDiscoverResult(null);
    try {
      const res = await fetch('/api/catalog/discover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: topicTrimmed,
          genreId: discoverGenre,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setDiscoverResult({
          addedBooks: [],
          rejectedCount: 0,
          message: isVi
            ? data.error || 'Khám phá sách thất bại.'
            : data.errorEn || 'Catalog discovery failed.',
        });
        return;
      }
      const addedBooks = Array.isArray(data.addedBooks)
        ? (data.addedBooks as VerifiedBook[])
        : [];
      const rejectedCount = Array.isArray(data.rejected)
        ? data.rejected.length
        : 0;

      setDiscoverResult({
        addedBooks,
        rejectedCount,
        message: isVi
          ? `Đã xác thực Open Library & lưu ${addedBooks.length} cuốn mới vào kho (${rejectedCount} ứng viên không đạt chuẩn bị loại).`
          : `Open Library verified & saved ${addedBooks.length} new titles (${rejectedCount} unverified candidates filtered out).`,
      });
      if (addedBooks.length > 0) {
        setDiscoverTopic('');
        onCatalogExpanded?.();
        await loadModels();
      }
    } catch {
      setDiscoverResult({
        addedBooks: [],
        rejectedCount: 0,
        message: isVi
          ? 'Lỗi kết nối khi khám phá sách mới.'
          : 'Network error during live catalog discovery.',
      });
    } finally {
      setIsDiscovering(false);
    }
  };

  const activeModel = studioData?.activeModel ?? null;

  const weightChartData = useMemo(() => {
    const weights = activeModel?.weights ?? DEFAULT_BASELINE_WEIGHTS;
    return (Object.keys(FEATURE_LABELS) as (keyof RankingFeatureWeights)[]).map(
      (key) => ({
        feature: isVi ? FEATURE_LABELS[key].vi : FEATURE_LABELS[key].en,
        activePct: Number((weights[key] * 100).toFixed(1)),
        baselinePct: Number((DEFAULT_BASELINE_WEIGHTS[key] * 100).toFixed(1)),
      }),
    );
  }, [activeModel, isVi]);

  const lossChartData = useMemo(() => {
    if (activeModel && activeModel.lossHistory.length > 0) {
      return activeModel.lossHistory.map((pt) => ({
        epoch: `E${pt.epoch}`,
        loss: pt.loss,
        ndcgPct: Number((pt.ndcgAt5 * 100).toFixed(1)),
      }));
    }
    const latestWithHistory = studioData?.versions.find(
      (v) => v.lossHistory.length > 0,
    );
    if (latestWithHistory) {
      return latestWithHistory.lossHistory.map((pt) => ({
        epoch: `E${pt.epoch}`,
        loss: pt.loss,
        ndcgPct: Number((pt.ndcgAt5 * 100).toFixed(1)),
      }));
    }
    return [];
  }, [activeModel, studioData]);

  return (
    <div
      data-testid="ai-model-studio-view"
      className="p-4 sm:p-6 lg:p-8 space-y-6 bg-[#F7F5EE] dark:bg-[#11141C]"
    >
      {/* Header */}
      <header className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[#E2DDD0] dark:border-[#282E3E]">
        <div className="space-y-1.5 max-w-3xl">
          <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#1A1D24] dark:text-[#F5F2EB] flex items-center gap-2.5">
            <Cpu className="w-6 h-6 text-[#C8433C] dark:text-[#DF5A53] shrink-0" aria-hidden="true" />
            <span>
              {isVi
                ? 'Xưởng Huấn Luyện & Tối Ưu Mô Hình AI'
                : 'Enterprise AI Training & Model Studio'}
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-[#524F49] dark:text-[#B8B2A6]">
            {isVi
              ? 'Tự động tối ưu trọng số xếp hạng Pairwise RankNet trên 24 truy vấn chuẩn và phản hồi thực tế, kết hợp chưng cất chính sách Gemini 4 không cần cấu hình khóa API thủ công.'
              : 'Run real Pairwise RankNet gradient descent over 24 bilingual benchmarks and live reader feedback, paired with zero-config Gemini 4 prompt policy distillation.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleRunTraining()}
          disabled={isTraining || isLoading}
          data-testid="run-auto-train-btn"
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#C8433C] dark:bg-[#DF5A53] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 hover:brightness-105 disabled:opacity-50 transition-all cursor-pointer shrink-0"
        >
          {isTraining ? (
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          ) : (
            <Play className="w-4 h-4" aria-hidden="true" />
          )}
          <span>
            {isTraining
              ? isVi
                ? 'Đang huấn luyện & tối ưu...'
                : 'Training & distilling...'
              : isVi
                ? 'Tự động Huấn luyện & Tối ưu AI'
                : 'Auto-Train & Optimize AI'}
          </span>
        </button>
      </header>

      {loadError && (
        <div
          role="alert"
          className="rounded-xl border border-[#C8433C]/40 bg-[#F9E2DF]/70 dark:bg-[#2D1819] px-4 py-3 text-xs text-[#1A1D24] dark:text-[#F5F2EB]"
        >
          {loadError}
        </div>
      )}

      {trainingBanner && (
        <div
          role="status"
          data-testid="training-result-banner"
          className="rounded-xl border border-[#146C43]/35 bg-[#E6F4EC] dark:bg-[#10261B] px-4 py-3 text-xs sm:text-sm text-[#14532D] dark:text-[#86EFAC] flex items-center gap-2.5"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{trainingBanner}</span>
        </div>
      )}

      {/* 4-Metric Flat Hairline KPI Strip */}
      <section
        aria-label={isVi ? 'Chỉ số chất lượng mô hình' : 'Model Quality KPIs'}
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <div className="rounded-2xl border border-[#E2DDD0] dark:border-[#282E3E] bg-[#FDFCF9] dark:bg-[#1E2330] p-4 space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6E6A61] dark:text-[#8E887C]">
            nDCG@5
          </p>
          <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#1A1D24] dark:text-[#F5F2EB]">
            {activeModel ? `${(activeModel.ndcgAt5 * 100).toFixed(1)}%` : '—'}
          </p>
          <p className="text-[11px] text-[#524F49] dark:text-[#B8B2A6]">
            {isVi ? 'Độ chuẩn xếp hạng Top-5' : 'Top-5 Ranking Quality'}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E2DDD0] dark:border-[#282E3E] bg-[#FDFCF9] dark:bg-[#1E2330] p-4 space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6E6A61] dark:text-[#8E887C]">
            MRR · P@5
          </p>
          <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#1A1D24] dark:text-[#F5F2EB]">
            {activeModel ? `${(activeModel.mrr * 100).toFixed(1)}%` : '—'}
          </p>
          <p className="text-[11px] text-[#524F49] dark:text-[#B8B2A6]">
            {activeModel
              ? `P@5 ${(activeModel.precisionAt5 * 100).toFixed(0)}% · Div ${(activeModel.diversityScore * 100).toFixed(0)}%`
              : isVi
                ? 'Thứ hạng kết quả đúng đầu tiên'
                : 'Mean Reciprocal Rank'}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E2DDD0] dark:border-[#282E3E] bg-[#FDFCF9] dark:bg-[#1E2330] p-4 space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6E6A61] dark:text-[#8E887C]">
            {isVi ? 'Kho Sách Kiểm Chứng' : 'Verified Catalog'}
          </p>
          <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#1A1D24] dark:text-[#F5F2EB]">
            {studioData ? studioData.catalogSize : '—'}
          </p>
          <p className="text-[11px] text-[#524F49] dark:text-[#B8B2A6]">
            {isVi
              ? `${BOOK_GENRES.length} lĩnh vực · 100% ISBN thật`
              : `${BOOK_GENRES.length} disciplines · 100% real ISBN`}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E2DDD0] dark:border-[#282E3E] bg-[#FDFCF9] dark:bg-[#1E2330] p-4 space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6E6A61] dark:text-[#8E887C]">
            {isVi ? 'Tín Hiệu Học Từ Người Dùng' : 'Preference Signals'}
          </p>
          <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#1A1D24] dark:text-[#F5F2EB]">
            {studioData ? studioData.feedbackCount : '—'}
          </p>
          <p className="text-[11px] text-[#524F49] dark:text-[#B8B2A6]">
            {activeModel
              ? `${activeModel.versionTag} · ${activeModel.baseLlmModel}`
              : 'Gemini 4'}
          </p>
        </div>
      </section>

      {/* Main Analytics Grid: Convergence Chart + Feature Weights Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Loss & nDCG Convergence Chart */}
        <section className="lg:col-span-7 rounded-2xl border border-[#E2DDD0] dark:border-[#282E3E] bg-[#FDFCF9] dark:bg-[#1E2330] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-serif-display text-lg font-bold text-[#1A1D24] dark:text-[#F5F2EB]">
                {isVi
                  ? 'Đường Cong Hội Tụ Pairwise RankNet'
                  : 'Pairwise RankNet Convergence'}
              </h2>
              <p className="text-xs text-[#6E6A61] dark:text-[#8E887C]">
                {isVi
                  ? 'Hàm mất mát xếp hạng giảm dần theo từng epoch huấn luyện thực tế.'
                  : 'Measured pairwise logistic loss and Top-5 nDCG per training epoch.'}
              </p>
            </div>
            {activeModel && activeModel.trainingSamples > 0 && (
              <span className="text-xs font-mono text-[#524F49] dark:text-[#B8B2A6]">
                {activeModel.trainingSamples} {isVi ? 'cặp mẫu' : 'pairs'} ·{' '}
                {activeModel.epochs} epochs
              </span>
            )}
          </div>

          {lossChartData.length > 0 ? (
            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={lossChartData}
                  margin={{ top: 8, right: 16, left: 0, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2DDD0" />
                  <XAxis
                    dataKey="epoch"
                    tick={{ fontSize: 11, fill: '#6E6A61' }}
                  />
                  <YAxis
                    yAxisId="loss"
                    tick={{ fontSize: 11, fill: '#C8433C' }}
                    domain={['auto', 'auto']}
                  />
                  <YAxis
                    yAxisId="ndcg"
                    orientation="right"
                    tick={{ fontSize: 11, fill: '#146C43' }}
                    domain={[50, 100]}
                  />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Line
                    yAxisId="loss"
                    type="monotone"
                    dataKey="loss"
                    name={isVi ? 'Hàm mất mát (Loss)' : 'Pairwise Loss'}
                    stroke="#C8433C"
                    strokeWidth={2.5}
                    dot={false}
                  />
                  <Line
                    yAxisId="ndcg"
                    type="monotone"
                    dataKey="ndcgPct"
                    name="nDCG@5 (%)"
                    stroke="#146C43"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-[250px] rounded-xl border border-dashed border-[#D8D1C2] dark:border-[#2E3648] bg-[#F7F5EE] dark:bg-[#11141C] flex flex-col items-center justify-center text-center p-6 space-y-2">
              <Sparkles
                className="w-6 h-6 text-[#C8433C] dark:text-[#DF5A53]"
                aria-hidden="true"
              />
              <p className="text-xs sm:text-sm font-semibold text-[#1A1D24] dark:text-[#F5F2EB]">
                {isVi
                  ? 'Chưa có đợt huấn luyện RankNet mới trên phiên bản nền.'
                  : 'Baseline weights active — no gradient descent run recorded yet.'}
              </p>
              <p className="text-xs text-[#6E6A61] dark:text-[#8E887C] max-w-md">
                {isVi
                  ? 'Bấm "Tự động Huấn luyện & Tối ưu AI" ở góc trên để chạy tối ưu Gradient Descent và vẽ biểu đồ hội tụ thực tế.'
                  : 'Click "Auto-Train & Optimize AI" above to run live gradient descent and plot real convergence metrics.'}
              </p>
            </div>
          )}
        </section>

        {/* 6-Feature Weights Chart */}
        <section className="lg:col-span-5 rounded-2xl border border-[#E2DDD0] dark:border-[#282E3E] bg-[#FDFCF9] dark:bg-[#1E2330] p-5 space-y-4">
          <div>
            <h2 className="font-serif-display text-lg font-bold text-[#1A1D24] dark:text-[#F5F2EB]">
              {isVi
                ? 'Trọng Số 6 Đặc Trưng Xếp Hạng'
                : '6-Feature Learned Weights'}
            </h2>
            <p className="text-xs text-[#6E6A61] dark:text-[#8E887C]">
              {isVi
                ? 'So sánh mô hình đang chạy (Production) với trọng số nền tảng.'
                : 'Active production model weights compared against baseline priors.'}
            </p>
          </div>

          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={weightChartData}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 12, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2DDD0" />
                <XAxis
                  type="number"
                  unit="%"
                  tick={{ fontSize: 11, fill: '#6E6A61' }}
                />
                <YAxis
                  dataKey="feature"
                  type="category"
                  width={88}
                  tick={{ fontSize: 11, fill: '#524F49' }}
                />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar
                  dataKey="baselinePct"
                  name={isVi ? 'Nền tảng' : 'Baseline'}
                  fill="#B8B2A6"
                  radius={[0, 4, 4, 0]}
                />
                <Bar
                  dataKey="activePct"
                  name={isVi ? 'Đang chạy' : 'Active Model'}
                  fill="#C8433C"
                  radius={[0, 4, 4, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Hyperparameters + Active Distilled Gemini 4 Prompt Policy + Live Auto-Discovery */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Hyperparameters & Active LLM Policy */}
        <section className="lg:col-span-6 rounded-2xl border border-[#E2DDD0] dark:border-[#282E3E] bg-[#FDFCF9] dark:bg-[#1E2330] p-5 space-y-4">
          <h2 className="font-serif-display text-lg font-bold text-[#1A1D24] dark:text-[#F5F2EB]">
            {isVi
              ? 'Tham Số Huấn Luyện & Chính Sách Gemini 4'
              : 'Training Hyperparameters & Gemini 4 Policy'}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1.5 text-xs font-semibold text-[#524F49] dark:text-[#B8B2A6] block">
              <div className="flex justify-between">
                <span>Epochs</span>
                <span className="font-mono text-[#1A1D24] dark:text-[#F5F2EB]">
                  {epochs}
                </span>
              </div>
              <input
                type="range"
                min={8}
                max={48}
                step={4}
                value={epochs}
                onChange={(e) => setEpochs(Number(e.target.value))}
                className="w-full accent-[#C8433C]"
              />
            </label>

            <label className="space-y-1.5 text-xs font-semibold text-[#524F49] dark:text-[#B8B2A6] block">
              <div className="flex justify-between">
                <span>{isVi ? 'Tốc độ học (LR)' : 'Learning Rate'}</span>
                <span className="font-mono text-[#1A1D24] dark:text-[#F5F2EB]">
                  {learningRate.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min={0.1}
                max={0.6}
                step={0.02}
                value={learningRate}
                onChange={(e) => setLearningRate(Number(e.target.value))}
                className="w-full accent-[#C8433C]"
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-4 pt-1 text-xs text-[#1A1D24] dark:text-[#F5F2EB]">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={optimizeLlmPrompt}
                onChange={(e) => setOptimizeLlmPrompt(e.target.checked)}
                className="accent-[#C8433C]"
              />
              <span>
                {isVi
                  ? 'Chưng cất chính sách Prompt bằng Gemini 4'
                  : 'Distill LLM Prompt Policy with Gemini 4'}
              </span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={autoPromote}
                onChange={(e) => setAutoPromote(e.target.checked)}
                className="accent-[#C8433C]"
              />
              <span>
                {isVi
                  ? 'Tự động phát hành lên Production'
                  : 'Auto-promote checkpoint to Production'}
              </span>
            </label>
          </div>

          {/* Active Prompt Policy Preview */}
          <div className="pt-3 border-t border-[#EFECE3] dark:border-[#282E3E] space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#6E6A61] dark:text-[#8E887C]">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck
                  className="w-3.5 h-3.5 text-[#146C43] dark:text-[#4ADE80]"
                  aria-hidden="true"
                />
                {isVi
                  ? 'Chính sách nhắc hệ thống đang phục vụ Chatbot'
                  : 'Active System Policy Serving Book Advisor'}
              </span>
              <span className="font-mono">
                {activeModel?.baseLlmModel ?? 'gemini-4-hydrogen'}
              </span>
            </div>
            <p className="rounded-xl bg-[#F7F5EE] dark:bg-[#11141C] border border-[#E2DDD0] dark:border-[#282E3E] p-3 text-xs leading-relaxed text-[#524F49] dark:text-[#B8B2A6] whitespace-pre-line max-h-40 overflow-y-auto">
              {activeModel
                ? isVi
                  ? activeModel.optimizedPromptVi
                  : activeModel.optimizedPromptEn
                : '—'}
            </p>
          </div>
        </section>

        {/* Live Catalog Auto-Discovery & Open Library Verification */}
        <section className="lg:col-span-6 rounded-2xl border border-[#E2DDD0] dark:border-[#282E3E] bg-[#FDFCF9] dark:bg-[#1E2330] p-5 space-y-4">
          <div>
            <h2 className="font-serif-display text-lg font-bold text-[#1A1D24] dark:text-[#F5F2EB] flex items-center gap-2">
              <BookPlus
                className="w-5 h-5 text-[#C8433C] dark:text-[#DF5A53]"
                aria-hidden="true"
              />
              <span>
                {isVi
                  ? 'Tự Động Khám Phá & Bổ Sung Sách Mới'
                  : 'Live Catalog Auto-Discovery'}
              </span>
            </h2>
            <p className="text-xs text-[#6E6A61] dark:text-[#8E887C] mt-0.5">
              {isVi
                ? 'Gemini 4 đề xuất đầu sách thật, hệ thống tự đối chiếu tên sách & họ tác giả trên Open Library rồi lưu thẳng vào kho.'
                : 'Gemini 4 proposes real books, verified fail-closed against Open Library before saving to your catalog.'}
            </p>
          </div>

          <form onSubmit={handleDiscoverBooks} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-7">
                <label
                  htmlFor="discover-topic-input"
                  className="block text-[11px] font-semibold text-[#524F49] dark:text-[#B8B2A6] mb-1"
                >
                  {isVi ? 'Chủ đề sách cần mở rộng' : 'Topic to expand'}
                </label>
                <input
                  id="discover-topic-input"
                  type="text"
                  value={discoverTopic}
                  onChange={(e) => setDiscoverTopic(e.target.value)}
                  placeholder={
                    isVi
                      ? 'VD: Rust systems, Zero Trust security, Causal AI...'
                      : 'e.g., Rust systems, Zero Trust security, Causal AI...'
                  }
                  disabled={isDiscovering}
                  className="min-h-[40px] w-full px-3.5 py-2 rounded-xl bg-[#F7F5EE] dark:bg-[#11141C] border border-[#E2DDD0] dark:border-[#282E3E] focus:border-[#C8433C] text-xs sm:text-sm text-[#1A1D24] dark:text-[#F5F2EB]"
                />
              </div>

              <div className="sm:col-span-5">
                <label
                  htmlFor="discover-genre-select"
                  className="block text-[11px] font-semibold text-[#524F49] dark:text-[#B8B2A6] mb-1"
                >
                  {isVi ? 'Gán vào lĩnh vực' : 'Target Discipline'}
                </label>
                <select
                  id="discover-genre-select"
                  value={discoverGenre}
                  onChange={(e) => setDiscoverGenre(e.target.value)}
                  disabled={isDiscovering}
                  className="min-h-[40px] w-full px-3 py-2 rounded-xl bg-[#F7F5EE] dark:bg-[#11141C] border border-[#E2DDD0] dark:border-[#282E3E] text-xs text-[#1A1D24] dark:text-[#F5F2EB]"
                >
                  {BOOK_GENRES.map((g) => (
                    <option key={g.id} value={g.id}>
                      {isVi ? g.labelVi : g.labelEn}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={isDiscovering || !discoverTopic.trim()}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-[#1D212A] dark:bg-[#F5F2EB] text-white dark:text-[#11141C] text-xs font-semibold inline-flex items-center gap-2 hover:opacity-90 disabled:opacity-45 transition-opacity cursor-pointer"
            >
              {isDiscovering ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>
                {isDiscovering
                  ? isVi
                    ? 'Đang đối chiếu Open Library...'
                    : 'Verifying with Open Library...'
                  : isVi
                    ? 'Khám phá & Kiểm chứng sách mới'
                    : 'Discover & Verify New Books'}
              </span>
            </button>
          </form>

          {discoverResult && (
            <div className="rounded-xl border border-[#E2DDD0] dark:border-[#282E3E] bg-[#F7F5EE] dark:bg-[#11141C] p-3.5 space-y-2">
              <p className="text-xs font-semibold text-[#1A1D24] dark:text-[#F5F2EB]">
                {discoverResult.message}
              </p>
              {discoverResult.addedBooks.length > 0 && (
                <ul className="space-y-1.5">
                  {discoverResult.addedBooks.map((book) => (
                    <li
                      key={book.id}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <button
                        type="button"
                        onClick={() => onInspectBook?.(book)}
                        className="text-left font-medium text-[#1A1D24] dark:text-[#F5F2EB] hover:text-[#C8433C] truncate cursor-pointer"
                      >
                        {book.title} — {book.authors[0]}
                      </button>
                      <span className="font-mono text-[11px] text-[#146C43] dark:text-[#4ADE80] shrink-0">
                        {book.verification.isbn13 || 'OL Verified'}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Versioned Model Registry Table (Promote / Rollback) */}
      <section className="rounded-2xl border border-[#E2DDD0] dark:border-[#282E3E] bg-[#FDFCF9] dark:bg-[#1E2330] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-serif-display text-lg font-bold text-[#1A1D24] dark:text-[#F5F2EB] flex items-center gap-2">
              <History
                className="w-5 h-5 text-[#C8433C] dark:text-[#DF5A53]"
                aria-hidden="true"
              />
              <span>
                {isVi
                  ? 'Kho Phiên Bản Mô Hình (Model Registry)'
                  : 'Versioned Model Registry'}
              </span>
            </h2>
            <p className="text-xs text-[#6E6A61] dark:text-[#8E887C]">
              {isVi
                ? 'Triển khai tức thì hoặc khôi phục (rollback) bất kỳ checkpoint nào đã lưu.'
                : 'Promote or roll back any stored ranking & prompt checkpoint with one click.'}
            </p>
          </div>
          <span className="text-xs font-mono text-[#6E6A61] dark:text-[#8E887C]">
            {studioData?.versions.length ?? 0} {isVi ? 'phiên bản' : 'checkpoints'}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E2DDD0] dark:border-[#282E3E] text-[11px] uppercase tracking-wider text-[#6E6A61] dark:text-[#8E887C]">
                <th className="py-2.5 pr-4 font-semibold">
                  {isVi ? 'Phiên bản' : 'Version'}
                </th>
                <th className="py-2.5 px-3 font-semibold">LLM</th>
                <th className="py-2.5 px-3 font-semibold text-right">nDCG@5</th>
                <th className="py-2.5 px-3 font-semibold text-right">MRR</th>
                <th className="py-2.5 px-3 font-semibold text-right">
                  {isVi ? 'Mẫu / Epochs' : 'Samples / Epochs'}
                </th>
                <th className="py-2.5 pl-3 font-semibold text-right">
                  {isVi ? 'Trạng thái' : 'Action'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE3] dark:divide-[#282E3E]">
              {(studioData?.versions ?? []).map((v) => (
                <tr key={v.id} className="hover:bg-[#F7F5EE]/60 dark:hover:bg-[#171B26]/60">
                  <td className="py-3 pr-4 font-mono font-semibold text-[#1A1D24] dark:text-[#F5F2EB] whitespace-nowrap">
                    {v.versionTag}
                  </td>
                  <td className="py-3 px-3 text-[#524F49] dark:text-[#B8B2A6] whitespace-nowrap">
                    {v.baseLlmModel}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-[#1A1D24] dark:text-[#F5F2EB]">
                    {(v.ndcgAt5 * 100).toFixed(1)}%
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-[#524F49] dark:text-[#B8B2A6]">
                    {(v.mrr * 100).toFixed(1)}%
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-[#6E6A61] dark:text-[#8E887C]">
                    {v.trainingSamples} / {v.epochs}
                  </td>
                  <td className="py-3 pl-3 text-right whitespace-nowrap">
                    {v.isActive ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#146C43] dark:text-[#4ADE80]">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Production</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={switchingVersionId !== null}
                        onClick={() => void handleActivateVersion(v.id)}
                        className="min-h-[30px] px-3 py-1 rounded-lg border border-[#D8D1C2] dark:border-[#2E3648] hover:border-[#C8433C] text-[11px] font-semibold text-[#1A1D24] dark:text-[#F5F2EB] inline-flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <RotateCcw className="w-3 h-3" aria-hidden="true" />
                        <span>{isVi ? 'Kích hoạt' : 'Deploy'}</span>
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
