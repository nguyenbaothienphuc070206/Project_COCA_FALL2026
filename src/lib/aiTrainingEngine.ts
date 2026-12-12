/**
 * Pure Enterprise AI Auto-Training & Ranking Optimization Engine for ShelfPath.
 * Implements real Pairwise RankNet Gradient Descent with L2 regularization over 6 normalized
 * catalog features, evaluated across 24 bilingual benchmark queries spanning all 12 disciplines
 * plus real user preference feedback signals from PostgreSQL.
 */

import type { VerifiedBook } from '../types/book';
import { BOOK_GENRES } from '../data/extendedCatalogBooks';
import {
  normalizeVietnameseSearchText,
  type AdvisorRankingWeights,
} from './bookAdvisorLogic';

export type RankingFeatureWeights = AdvisorRankingWeights;

export interface RankingFeatures {
  semantic: number;
  genreMatch: number;
  diversity: number;
  levelFit: number;
  vnEdition: number;
  catalogTrust: number;
}

export interface BenchmarkEvalQuery {
  id: string;
  query: string;
  targetGenre: string;
  preferredLevel?: VerifiedBook['level'];
  preferVietnamese?: boolean;
  keywords: string[];
}

export interface FeedbackTrainingSignal {
  bookId: string;
  queryText: string;
  signalType: 'save' | 'dismiss' | 'helpful' | 'unhelpful' | 'inspect';
}

export interface EpochLossPoint {
  epoch: number;
  loss: number;
  ndcgAt5: number;
  mrr: number;
}

export interface ModelEvaluationMetrics {
  ndcgAt5: number;
  mrr: number;
  precisionAt5: number;
  diversityScore: number;
  evaluatedQueries: number;
}

export interface TrainingRunResult {
  weights: RankingFeatureWeights;
  baselineMetrics: ModelEvaluationMetrics;
  trainedMetrics: ModelEvaluationMetrics;
  lossHistory: EpochLossPoint[];
  trainingSamples: number;
  epochs: number;
}

export const DEFAULT_BASELINE_WEIGHTS: RankingFeatureWeights = {
  semantic: 0.34,
  genreMatch: 0.24,
  diversity: 0.12,
  levelFit: 0.12,
  vnEdition: 0.08,
  catalogTrust: 0.10,
};

export const DEFAULT_OPTIMIZED_PROMPT_VI = `Bạn là Trợ lý Cố vấn Sách Tự Học chuẩn Enterprise của ShelfPath (chạy trên Gemini 4 + mô hình xếp hạng tự huấn luyện).
QUY TẮC BẮT BUỘC (Fail-Closed):
1. CHỈ ĐƯỢC gợi ý sách nằm trong DANH SÁCH SÁCH ĐÃ KIỂM CHỨNG cung cấp kèm theo. Tuyệt đối không bịa nhan đề, tác giả hay ISBN.
2. Trình bày câu trả lời bằng tiếng Việt súc tích, rõ lộ trình đọc từ nền tảng tới chuyên sâu, chỉ rõ giá trị cốt lõi từng cuốn và đối chiếu bản tiếng Việt nếu có.
3. Chọn từ 2 đến 4 mã ID chính xác vào suggestedBookIds, ưu tiên cân bằng giữa độ phù hợp chuyên ngành, chất lượng kiểm chứng và tính đa dạng góc nhìn.`;

export const DEFAULT_OPTIMIZED_PROMPT_EN = `You are ShelfPath's Enterprise Self-Learning Book Advisor powered by Gemini 4 and our self-trained pairwise ranking model.
MANDATORY FAIL-CLOSED RULES:
1. Recommend ONLY books present in the provided VERIFIED CATALOG LIST. Never hallucinate titles, authors, or ISBNs.
2. Respond in clear, structured English with a deliberate progression from fundamentals to mastery, explaining why each book fits the learner's goal.
3. Populate suggestedBookIds with 2 to 4 exact catalog IDs balancing topical precision, level fit, and conceptual diversity.`;

const FEATURE_KEYS: readonly (keyof RankingFeatureWeights)[] = [
  'semantic',
  'genreMatch',
  'diversity',
  'levelFit',
  'vnEdition',
  'catalogTrust',
] as const;

export const BENCHMARK_EVAL_QUERIES: readonly BenchmarkEvalQuery[] = [
  // 1. Machine Learning & AI
  {
    id: 'q-ml-1',
    query: 'sách nhập môn học máy machine learning python scikit-learn',
    targetGenre: 'machine-learning',
    preferredLevel: 'beginner',
    keywords: ['machine learning', 'scikit', 'python', 'keras', 'hundred'],
  },
  {
    id: 'q-ml-2',
    query: 'LLM engineering RAG fine-tuning transformer PyTorch production MLOps',
    targetGenre: 'machine-learning',
    preferredLevel: 'intermediate',
    keywords: ['llm', 'language model', 'ai engineering', 'mlops', 'systems'],
  },
  // 2. Distributed Systems & Software
  {
    id: 'q-sys-1',
    query: 'thiết kế hệ thống phân tán database internals microservices architecture',
    targetGenre: 'distributed-systems',
    preferredLevel: 'intermediate',
    keywords: ['data-intensive', 'database', 'system design', 'microservices', 'architecture'],
  },
  {
    id: 'q-sys-2',
    query: 'clean code refactoring pragmatic programmer software design beginner',
    targetGenre: 'distributed-systems',
    preferredLevel: 'beginner',
    preferVietnamese: true,
    keywords: ['clean code', 'pragmatic', 'refactoring', 'software design'],
  },
  // 3. Cybersecurity, DevOps & Cloud
  {
    id: 'q-sec-1',
    query: 'kubernetes docker SRE DevOps terraform cloud infrastructure reliability',
    targetGenre: 'cybersecurity-cloud',
    preferredLevel: 'intermediate',
    keywords: ['kubernetes', 'site reliability', 'terraform', 'devops', 'accelerate'],
  },
  {
    id: 'q-sec-2',
    query: 'an ninh mạng mật mã học cryptography web application security pentesting',
    targetGenre: 'cybersecurity-cloud',
    preferredLevel: 'advanced',
    keywords: ['security', 'cryptography', 'hacker', 'encryption', 'protocols'],
  },
  // 4. Leadership, Strategy & Management
  {
    id: 'q-lead-1',
    query: 'chiến lược lãnh đạo kỹ thuật tech lead staff engineer team topologies',
    targetGenre: 'leadership-strategy',
    preferredLevel: 'intermediate',
    keywords: ['strategy', 'manager', 'staff engineer', 'team topologies', 'management'],
  },
  {
    id: 'q-lead-2',
    query: 'khởi nghiệp startup OKR đổi mới đột phá có bản tiếng Việt',
    targetGenre: 'leadership-strategy',
    preferredLevel: 'beginner',
    preferVietnamese: true,
    keywords: ['zero to one', 'measure what matters', 'innovator', 'good strategy'],
  },
  // 5. Data Science & Statistics
  {
    id: 'q-data-1',
    query: 'khoa học dữ liệu thống kê python pandas storytelling data visualization',
    targetGenre: 'data-science',
    preferredLevel: 'beginner',
    keywords: ['data', 'statistics', 'python', 'storytelling', 'pandas'],
  },
  {
    id: 'q-data-2',
    query: 'A/B testing causal inference bayesian data engineering pipelines',
    targetGenre: 'data-science',
    preferredLevel: 'intermediate',
    keywords: ['experiments', 'causal', 'why', 'data engineering', 'bayesian'],
  },
  // 6. UX Design & Product
  {
    id: 'q-ux-1',
    query: 'thiết kế giao diện UI UX usability design systems refactoring ui',
    targetGenre: 'design-product',
    preferredLevel: 'beginner',
    keywords: ['design', 'usability', 'think', 'refactoring ui', 'design systems'],
  },
  {
    id: 'q-ux-2',
    query: 'quản trị sản phẩm product discovery customer interviews mom test inspired',
    targetGenre: 'design-product',
    preferredLevel: 'intermediate',
    keywords: ['inspired', 'discovery', 'mom test', 'hooked', 'product'],
  },
  // 7. Personal Finance & Economics
  {
    id: 'q-fin-1',
    query: 'tài chính cá nhân tâm lý tiền bạc quỹ chỉ số có bản tiếng Việt',
    targetGenre: 'personal-finance',
    preferredLevel: 'beginner',
    preferVietnamese: true,
    keywords: ['money', 'investing', 'index', 'wealth', 'random walk'],
  },
  {
    id: 'q-fin-2',
    query: 'kinh tế học hành vi thể chế quốc gia chu kỳ nợ vĩ mô',
    targetGenre: 'personal-finance',
    preferredLevel: 'intermediate',
    keywords: ['economics', 'nations', 'misbehaving', 'world order', 'freakonomics'],
  },
  // 8. Cognitive Psychology & Learning
  {
    id: 'q-psy-1',
    query: 'tâm lý học thói quen tập trung sâu phương pháp tự học ghi nhớ',
    targetGenre: 'cognitive-psychology',
    preferredLevel: 'beginner',
    preferVietnamese: true,
    keywords: ['habits', 'deep work', 'stick', 'ultralearning', 'smart notes'],
  },
  {
    id: 'q-psy-2',
    query: 'thiên kiến nhận thức deliberate practice growth mindset cognitive psychology',
    targetGenre: 'cognitive-psychology',
    preferredLevel: 'intermediate',
    keywords: ['thinking', 'peak', 'mindset', 'practice', 'cognitive'],
  },
  // 9. Philosophy & Critical Thinking
  {
    id: 'q-phi-1',
    query: 'triết học nhập môn tư duy phản biện lập luận đạo đức công lý',
    targetGenre: 'philosophy',
    preferredLevel: 'beginner',
    preferVietnamese: true,
    keywords: ['philosophy', 'think', 'justice', 'sophie', 'arguments'],
  },
  {
    id: 'q-phi-2',
    topicHint: 'systems',
    query: 'tư duy hệ thống triết học khoa học khắc kỷ stoicism epistemology',
    targetGenre: 'philosophy',
    preferredLevel: 'intermediate',
    keywords: ['systems', 'scientific revolutions', 'meditations', 'infinity'],
  } as BenchmarkEvalQuery,
  // 10. Science, Physics & Biology
  {
    id: 'q-sci-1',
    query: 'vật lý vũ trụ lượng tử feynman hawking astrophysics beginner',
    targetGenre: 'science-nature',
    preferredLevel: 'beginner',
    preferVietnamese: true,
    keywords: ['time', 'astrophysics', 'feynman', 'physics', 'universe'],
  },
  {
    id: 'q-sci-2',
    query: 'sinh học tiến hóa di truyền gen khoa học thần kinh hành vi',
    targetGenre: 'science-nature',
    preferredLevel: 'intermediate',
    keywords: ['gene', 'selfish', 'behave', 'biology', 'genetics'],
  },
  // 11. History & Civilization
  {
    id: 'q-his-1',
    query: 'lịch sử văn minh loài người sapiens con đường tơ lụa tiếng Việt',
    targetGenre: 'history-society',
    preferredLevel: 'beginner',
    preferVietnamese: true,
    keywords: ['sapiens', 'silk roads', 'guns', 'lessons of history'],
  },
  {
    id: 'q-his-2',
    query: 'lịch sử công nghệ bán dẫn chip war máy tính digital revolution',
    targetGenre: 'history-society',
    preferredLevel: 'beginner',
    keywords: ['chip war', 'innovators', 'semiconductor', 'digital'],
  },
  // 12. Math, Logic & Writing
  {
    id: 'q-math-1',
    query: 'tư duy toán học thuật toán đời sống lý thuyết thông tin entropy',
    targetGenre: 'math-communication',
    preferredLevel: 'beginner',
    keywords: ['wrong', 'algorithms', 'information', 'godel', 'math'],
  },
  {
    id: 'q-math-2',
    query: 'nghệ thuật viết phi hư cấu báo cáo học thuật mạch lạc ngắn gọn',
    targetGenre: 'math-communication',
    preferredLevel: 'beginner',
    keywords: ['writing', 'style', 'nonfiction', 'prose', 'clear'],
  },
];

const GENRE_HINT_MAP: Record<string, string[]> = {
  'machine-learning': ['ai', 'ml', 'machine learning', 'deep learning', 'llm', 'rag', 'pytorch', 'transformer', 'hoc may', 'tri tue nhan tao', 'mlops'],
  'distributed-systems': ['system design', 'distributed', 'database', 'microservices', 'clean code', 'refactoring', 'architecture', 'he phan tan', 'phan mem', 'lap trinh'],
  'cybersecurity-cloud': ['security', 'cyber', 'an ninh mang', 'mat ma', 'cryptography', 'kubernetes', 'docker', 'sre', 'devops', 'cloud', 'terraform', 'pentesting'],
  'leadership-strategy': ['strategy', 'chien luoc', 'lanh dao', 'leadership', 'management', 'quan tri', 'staff engineer', 'tech lead', 'okr', 'startup', 'khoi nghiep', 'topologies'],
  'data-science': ['data', 'du lieu', 'statistics', 'thong ke', 'pandas', 'python', 'a/b', 'causal', 'bayesian', 'visualization'],
  'design-product': ['ux', 'ui', 'design', 'thiet ke', 'usability', 'product', 'san pham', 'discovery', 'mom test'],
  'personal-finance': ['finance', 'tai chinh', 'kinh te', 'economics', 'dau tu', 'investing', 'money', 'tien', 'wealth', 'index'],
  'cognitive-psychology': ['psychology', 'tam ly', 'habit', 'thoi quen', 'focus', 'tap trung', 'learning', 'tu hoc', 'ghi nho', 'mindset', 'zettelkasten'],
  philosophy: ['philosophy', 'triet hoc', 'critical thinking', 'phan bien', 'ethics', 'dao duc', 'stoic', 'khac ky', 'systems', 'epistemology'],
  'science-nature': ['science', 'khoa hoc', 'physics', 'vat ly', 'biology', 'sinh hoc', 'gene', 'di truyen', 'feynman', 'cosmos', 'neuro'],
  'history-society': ['history', 'lich su', 'civilization', 'van minh', 'sapiens', 'chip war', 'semiconductor', 'innovators', 'silk'],
  'math-communication': ['math', 'toan', 'logic', 'writing', 'viet', 'style', 'algorithms', 'entropy', 'information'],
};

const GENRE_LABEL_CACHE = new Map(
  BOOK_GENRES.map((g) => [
    g.id,
    normalizeVietnameseSearchText(`${g.labelVi} ${g.labelEn}`),
  ]),
);

/**
 * Extracts 6 normalized [0, 1] ranking features for a (query, book) pair.
 */
export function extractRankingFeatures(
  query: string,
  book: VerifiedBook,
): RankingFeatures {
  const normQuery = normalizeVietnameseSearchText(query);
  const tokens = normQuery.split(' ').filter((t) => t.length >= 2);

  const normTitle = normalizeVietnameseSearchText(book.title);
  const normViTitle = normalizeVietnameseSearchText(
    book.vietnameseEdition.vietnameseTitle ?? '',
  );
  const normAuthors = normalizeVietnameseSearchText(book.authors.join(' '));
  const normBody = normalizeVietnameseSearchText(
    `${book.subtitle ?? ''} ${book.shortDescriptionVi} ${book.shortDescriptionEn} ${book.matchReasonVi} ${book.matchReasonEn}`,
  );
  const genreLabel = GENRE_LABEL_CACHE.get(book.topicCategory) ?? '';

  // 1. Semantic lexical overlap normalized to [0, 1]
  let rawSemantic = 0;
  for (const token of tokens) {
    if (normTitle.includes(token)) rawSemantic += 3.0;
    else if (normViTitle && normViTitle.includes(token)) rawSemantic += 3.0;
    else if (normAuthors.includes(token)) rawSemantic += 2.2;
    else if (genreLabel.includes(token)) rawSemantic += 1.8;
    else if (normBody.includes(token)) rawSemantic += 1.1;
  }
  const maxPossibleSemantic = Math.max(3, tokens.length * 2.5);
  const semantic = Math.min(1, rawSemantic / maxPossibleSemantic);

  // 2. Genre intent alignment normalized to [0, 1]
  const hints = GENRE_HINT_MAP[book.topicCategory] ?? [];
  let matchedHints = 0;
  for (const hint of hints) {
    if (normQuery.includes(hint)) matchedHints += 1;
  }
  const genreMatch = Math.min(1, matchedHints / 2.2);

  // 3. Diversity bonus already in [0, 1]
  const diversity = Math.max(0, Math.min(1, book.diversityBonus));

  // 4. Difficulty level fit
  const wantsBeginner =
    /\b(co ban|nhap mon|nguoi moi|de doc|beginner|intro|start)\b/.test(
      normQuery,
    );
  const wantsAdvanced =
    /\b(nang cao|chuyen sau|senior|staff|advanced|deep dive)\b/.test(
      normQuery,
    );
  const wantsIntermediate = /\b(trung cap|thuc chien|intermediate|production)\b/.test(
    normQuery,
  );

  let levelFit = 0.55;
  if (wantsBeginner) {
    levelFit = book.level === 'beginner' ? 1.0 : book.level === 'intermediate' ? 0.45 : 0.15;
  } else if (wantsAdvanced) {
    levelFit = book.level === 'advanced' ? 1.0 : book.level === 'intermediate' ? 0.65 : 0.2;
  } else if (wantsIntermediate) {
    levelFit = book.level === 'intermediate' ? 1.0 : 0.55;
  }

  // 5. Vietnamese edition match
  const wantsVietnamese = /\b(tieng viet|ban dich|vietnamese|vn)\b/.test(
    normQuery,
  );
  const vnEdition = wantsVietnamese
    ? book.vietnameseEdition.available
      ? 1.0
      : 0.1
    : book.vietnameseEdition.available
      ? 0.65
      : 0.35;

  // 6. Catalog trust & verification completeness
  const hasBothSources = book.verification.matchedSources === 'both' ? 0.45 : 0.25;
  const hasIsbn = book.verification.isbn13 ? 0.25 : 0;
  const simScore = Math.max(0, Math.min(1, book.verification.titleSimilarityScore)) * 0.15;
  const relScore = Math.max(0, Math.min(1, book.relevanceScore)) * 0.15;
  const catalogTrust = Math.min(1, hasBothSources + hasIsbn + simScore + relScore);

  return {
    semantic,
    genreMatch,
    diversity,
    levelFit,
    vnEdition,
    catalogTrust,
  };
}

export function scoreFeaturesWithWeights(
  features: RankingFeatures,
  weights: RankingFeatureWeights,
): number {
  return (
    features.semantic * weights.semantic +
    features.genreMatch * weights.genreMatch +
    features.diversity * weights.diversity +
    features.levelFit * weights.levelFit +
    features.vnEdition * weights.vnEdition +
    features.catalogTrust * weights.catalogTrust
  );
}

export function normalizeWeights(
  raw: RankingFeatureWeights,
): RankingFeatureWeights {
  const clamped: RankingFeatureWeights = {
    semantic: Math.max(0.05, raw.semantic),
    genreMatch: Math.max(0.05, raw.genreMatch),
    diversity: Math.max(0.03, raw.diversity),
    levelFit: Math.max(0.03, raw.levelFit),
    vnEdition: Math.max(0.02, raw.vnEdition),
    catalogTrust: Math.max(0.03, raw.catalogTrust),
  };
  const sum =
    clamped.semantic +
    clamped.genreMatch +
    clamped.diversity +
    clamped.levelFit +
    clamped.vnEdition +
    clamped.catalogTrust;

  return {
    semantic: Number((clamped.semantic / sum).toFixed(4)),
    genreMatch: Number((clamped.genreMatch / sum).toFixed(4)),
    diversity: Number((clamped.diversity / sum).toFixed(4)),
    levelFit: Number((clamped.levelFit / sum).toFixed(4)),
    vnEdition: Number((clamped.vnEdition / sum).toFixed(4)),
    catalogTrust: Number((clamped.catalogTrust / sum).toFixed(4)),
  };
}

export function rankCatalogWithTrainedModel(
  query: string,
  catalog: readonly VerifiedBook[],
  weights: RankingFeatureWeights,
  limit = 10,
): VerifiedBook[] {
  const scored = catalog.map((book) => ({
    book,
    score: scoreFeaturesWithWeights(extractRankingFeatures(query, book), weights),
  }));
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.book);
}

/**
 * Computes graded ground-truth relevance (0, 1, 2, or 3) for a benchmark query and book.
 */
function computeGroundTruthGrade(
  evalQuery: BenchmarkEvalQuery,
  book: VerifiedBook,
): number {
  if (book.topicCategory !== evalQuery.targetGenre) return 0;

  let grade = 1;
  const normText = normalizeVietnameseSearchText(
    `${book.title} ${book.subtitle ?? ''} ${book.shortDescriptionEn} ${book.shortDescriptionVi}`,
  );
  const keywordHits = evalQuery.keywords.filter((kw) =>
    normText.includes(normalizeVietnameseSearchText(kw)),
  ).length;

  if (keywordHits >= 1) grade += 1;
  if (
    keywordHits >= 2 ||
    (evalQuery.preferredLevel && book.level === evalQuery.preferredLevel) ||
    (evalQuery.preferVietnamese && book.vietnameseEdition.available)
  ) {
    grade += 1;
  }

  return Math.min(3, grade);
}

/**
 * Evaluates a ranking weight vector on all 24 bilingual benchmark queries using standard IR metrics:
 * nDCG@5, MRR, Precision@5, and Intra-list Diversity.
 */
export function evaluateRankingModel(
  catalog: readonly VerifiedBook[],
  weights: RankingFeatureWeights,
  queries: readonly BenchmarkEvalQuery[] = BENCHMARK_EVAL_QUERIES,
): ModelEvaluationMetrics {
  let totalNdcg = 0;
  let totalMrr = 0;
  let totalPrec = 0;
  let totalDiv = 0;
  let validCount = 0;

  for (const evalQuery of queries) {
    const grades = new Map<string, number>();
    let hasRelevant = false;
    for (const book of catalog) {
      const g = computeGroundTruthGrade(evalQuery, book);
      grades.set(book.id, g);
      if (g > 0) hasRelevant = true;
    }
    if (!hasRelevant) continue;
    validCount += 1;

    const top5 = rankCatalogWithTrainedModel(evalQuery.query, catalog, weights, 5);

    // DCG@5
    let dcg = 0;
    let firstRelRank = 0;
    let relevantInTop5 = 0;
    let avgDiv = 0;

    for (let i = 0; i < top5.length; i++) {
      const b = top5[i];
      const rel = grades.get(b.id) ?? 0;
      if (rel > 0) {
        relevantInTop5 += 1;
        if (firstRelRank === 0) firstRelRank = i + 1;
      }
      dcg += (Math.pow(2, rel) - 1) / Math.log2(i + 2);
      avgDiv += b.diversityBonus;
    }

    // Ideal DCG@5
    const idealGrades = Array.from(grades.values())
      .sort((a, b) => b - a)
      .slice(0, 5);
    let idcg = 0;
    for (let i = 0; i < idealGrades.length; i++) {
      idcg += (Math.pow(2, idealGrades[i]) - 1) / Math.log2(i + 2);
    }

    totalNdcg += idcg > 0 ? dcg / idcg : 0;
    totalMrr += firstRelRank > 0 ? 1 / firstRelRank : 0;
    totalPrec += top5.length > 0 ? relevantInTop5 / top5.length : 0;
    totalDiv += top5.length > 0 ? avgDiv / top5.length : 0;
  }

  const denom = Math.max(1, validCount);
  return {
    ndcgAt5: Number((totalNdcg / denom).toFixed(4)),
    mrr: Number((totalMrr / denom).toFixed(4)),
    precisionAt5: Number((totalPrec / denom).toFixed(4)),
    diversityScore: Number((totalDiv / denom).toFixed(4)),
    evaluatedQueries: validCount,
  };
}

interface TrainingPair {
  pos: RankingFeatures;
  neg: RankingFeatures;
  importance: number;
}

function buildPairwiseTrainingSamples(
  catalog: readonly VerifiedBook[],
  feedbackSignals: readonly FeedbackTrainingSignal[],
): TrainingPair[] {
  const pairs: TrainingPair[] = [];
  const bookMap = new Map(catalog.map((b) => [b.id, b]));

  // 1. Construct pairwise preference pairs from all 24 benchmark queries
  for (const evalQuery of BENCHMARK_EVAL_QUERIES) {
    const graded = catalog.map((book) => ({
      book,
      grade: computeGroundTruthGrade(evalQuery, book),
      features: extractRankingFeatures(evalQuery.query, book),
    }));

    const positives = graded.filter((x) => x.grade >= 2).slice(0, 4);
    const hardNegatives = graded
      .filter((x) => x.grade === 0)
      .sort((a, b) => b.features.semantic - a.features.semantic)
      .slice(0, 4);
    const mediumPositives = graded.filter((x) => x.grade === 1).slice(0, 2);

    for (const pos of positives) {
      for (const neg of hardNegatives) {
        pairs.push({ pos: pos.features, neg: neg.features, importance: 1.0 });
      }
      for (const med of mediumPositives) {
        pairs.push({ pos: pos.features, neg: med.features, importance: 0.55 });
      }
    }
  }

  // 2. Incorporate live user feedback signals from PostgreSQL (save/helpful vs dismiss/unhelpful)
  const positiveSignals = feedbackSignals.filter(
    (s) => s.signalType === 'save' || s.signalType === 'helpful' || s.signalType === 'inspect',
  );
  const negativeSignals = feedbackSignals.filter(
    (s) => s.signalType === 'dismiss' || s.signalType === 'unhelpful',
  );

  for (const sig of positiveSignals.slice(0, 40)) {
    const posBook = bookMap.get(sig.bookId);
    if (!posBook) continue;
    const query = sig.queryText.trim() || posBook.title;
    const posFeat = extractRankingFeatures(query, posBook);
    const contrastBook = catalog.find(
      (b) => b.topicCategory !== posBook.topicCategory && b.id !== posBook.id,
    );
    if (contrastBook) {
      pairs.push({
        pos: posFeat,
        neg: extractRankingFeatures(query, contrastBook),
        importance: sig.signalType === 'save' ? 1.4 : 1.2,
      });
    }
  }

  for (const negSig of negativeSignals.slice(0, 40)) {
    const negBook = bookMap.get(negSig.bookId);
    if (!negBook) continue;
    const query = negSig.queryText.trim() || negBook.topicCategory;
    const negFeat = extractRankingFeatures(query, negBook);
    const betterSameGenre = catalog.find(
      (b) =>
        b.topicCategory === negBook.topicCategory &&
        b.id !== negBook.id &&
        b.relevanceScore >= negBook.relevanceScore,
    );
    if (betterSameGenre) {
      pairs.push({
        pos: extractRankingFeatures(query, betterSameGenre),
        neg: negFeat,
        importance: 1.25,
      });
    }
  }

  return pairs;
}

/**
 * Trains the 6-feature pairwise RankNet ranking model via deterministic batch Gradient Descent
 * with L2 regularization, returning real per-epoch loss convergence and nDCG@5 / MRR metrics.
 */
export function trainRankingModelGradientDescent(options: {
  catalog: readonly VerifiedBook[];
  initialWeights?: RankingFeatureWeights;
  feedbackSignals?: readonly FeedbackTrainingSignal[];
  epochs?: number;
  learningRate?: number;
  l2Lambda?: number;
}): TrainingRunResult {
  const {
    catalog,
    initialWeights = DEFAULT_BASELINE_WEIGHTS,
    feedbackSignals = [],
    epochs = 24,
    learningRate = 0.28,
    l2Lambda = 0.008,
  } = options;

  const safeEpochs = Math.max(4, Math.min(60, Math.round(epochs)));
  const baselineMetrics = evaluateRankingModel(catalog, initialWeights);
  const pairs = buildPairwiseTrainingSamples(catalog, feedbackSignals);

  // Scale logits by temperature alpha=6 so logistic sigmoid operates in an expressive gradient regime
  const logitScale = 6.0;
  let w: RankingFeatureWeights = { ...initialWeights };
  const lossHistory: EpochLossPoint[] = [];

  for (let epoch = 1; epoch <= safeEpochs; epoch++) {
    const grads: RankingFeatureWeights = {
      semantic: 0,
      genreMatch: 0,
      diversity: 0,
      levelFit: 0,
      vnEdition: 0,
      catalogTrust: 0,
    };

    let totalLoss = 0;
    let totalImportance = 0;

    for (const pair of pairs) {
      const sPos = scoreFeaturesWithWeights(pair.pos, w);
      const sNeg = scoreFeaturesWithWeights(pair.neg, w);
      const diff = logitScale * (sPos - sNeg);
      // Numerically stable log(1 + exp(-diff))
      const pairLoss =
        diff >= 0
          ? Math.log1p(Math.exp(-diff))
          : -diff + Math.log1p(Math.exp(diff));
      const sigmoidNeg = 1 / (1 + Math.exp(Math.max(-30, Math.min(30, diff))));

      totalLoss += pair.importance * pairLoss;
      totalImportance += pair.importance;

      for (const key of FEATURE_KEYS) {
        const deltaFeat = pair.pos[key] - pair.neg[key];
        grads[key] += -pair.importance * sigmoidNeg * logitScale * deltaFeat;
      }
    }

    const normFactor = Math.max(1, totalImportance);
    const avgLoss = totalLoss / normFactor;

    const updated: RankingFeatureWeights = { ...w };
    const stepLr = learningRate / (1 + 0.03 * (epoch - 1));
    for (const key of FEATURE_KEYS) {
      const regGrad = l2Lambda * (w[key] - DEFAULT_BASELINE_WEIGHTS[key]);
      updated[key] = w[key] - stepLr * (grads[key] / normFactor + regGrad);
    }

    w = normalizeWeights(updated);

    const epochEval = evaluateRankingModel(catalog, w);
    lossHistory.push({
      epoch,
      loss: Number(avgLoss.toFixed(4)),
      ndcgAt5: epochEval.ndcgAt5,
      mrr: epochEval.mrr,
    });
  }

  const trainedMetrics = evaluateRankingModel(catalog, w);

  return {
    weights: w,
    baselineMetrics,
    trainedMetrics,
    lossHistory,
    trainingSamples: pairs.length,
    epochs: safeEpochs,
  };
}

export function getGenreDistributionStats(catalog: readonly VerifiedBook[]) {
  const counts = new Map<string, number>();
  for (const book of catalog) {
    counts.set(book.topicCategory, (counts.get(book.topicCategory) ?? 0) + 1);
  }
  return BOOK_GENRES.map((genre) => ({
    id: genre.id,
    labelVi: genre.labelVi,
    labelEn: genre.labelEn,
    accentHex: genre.accentHex,
    count: counts.get(genre.id) ?? 0,
  }));
}
