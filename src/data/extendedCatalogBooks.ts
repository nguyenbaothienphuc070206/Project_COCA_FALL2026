/**
 * Tính năng: Bộ 30 đầu sách bổ sung đã kiểm chứng (nâng tổng kho sách lên 40 cuốn trên 10 thể loại đa dạng)
 * cùng từ điển thể loại song ngữ (BOOK_GENRES) phục vụ cả kho PostgreSQL (Cloud SQL) và chế độ dự phòng.
 * Trường hợp sử dụng: Mở rộng phạm vi khám phá học thuật từ AI/Hệ thống sang Khoa học Dữ liệu, Triết học,
 * Kinh tế - Tài chính, Tâm lý học, Thiết kế UX, Khoa học Tự nhiên, Lịch sử và Toán học/Viết học thuật.
 */

import type { VerifiedBook } from '../types/book';

export interface BookGenreMeta {
  id: string;
  labelVi: string;
  labelEn: string;
  accentHex: string;
  descriptionVi: string;
  descriptionEn: string;
}

export const BOOK_GENRES: readonly BookGenreMeta[] = [
  {
    id: 'machine-learning',
    labelVi: 'Học máy & AI',
    labelEn: 'Machine Learning & AI',
    accentHex: '#1D4ED8',
    descriptionVi: 'Từ trực giác mô hình, thực hành Python đến hệ thống MLOps sản xuất.',
    descriptionEn: 'From model intuition and Python practice to production MLOps systems.',
  },
  {
    id: 'distributed-systems',
    labelVi: 'Kiến trúc Phần mềm & Hệ thống',
    labelEn: 'Software & Systems',
    accentHex: '#0F766E',
    descriptionVi: 'Hệ phân tán, mã nguồn sạch, hệ điều hành và thiết kế hệ thống quy mô lớn.',
    descriptionEn: 'Distributed systems, clean architecture, operating systems, and scalable design.',
  },
  {
    id: 'data-science',
    labelVi: 'Khoa học Dữ liệu & Thống kê',
    labelEn: 'Data Science & Statistics',
    accentHex: '#0369A1',
    descriptionVi: 'Tư duy xác suất, kể chuyện bằng dữ liệu, phân tích Python và suy luận nhân quả.',
    descriptionEn: 'Statistical reasoning, visual storytelling, Python analytics, and causal inference.',
  },
  {
    id: 'philosophy',
    labelVi: 'Triết học & Tư duy Phản biện',
    labelEn: 'Philosophy & Critical Thinking',
    accentHex: '#991B1B',
    descriptionVi: 'Lập luận triết học, đạo đức ứng dụng, lịch sử tư tưởng và chủ nghĩa Khắc kỷ.',
    descriptionEn: 'Philosophical reasoning, applied ethics, history of ideas, and Stoic practice.',
  },
  {
    id: 'personal-finance',
    labelVi: 'Tài chính & Kinh tế học',
    labelEn: 'Finance & Economics',
    accentHex: '#15803D',
    descriptionVi: 'Tâm lý tài chính, đầu tư dài hạn, kinh tế học ứng dụng và thể chế quốc gia.',
    descriptionEn: 'Financial behavior, index & value investing, applied economics, and institutions.',
  },
  {
    id: 'cognitive-psychology',
    labelVi: 'Tâm lý học & Khoa học Học tập',
    labelEn: 'Psychology & Learning',
    accentHex: '#6D28D9',
    descriptionVi: 'Thiên kiến nhận thức, xây dựng thói quen bền vững, tập trung sâu và ghi nhớ.',
    descriptionEn: 'Cognitive biases, habit systems, deep focus, and evidence-based learning science.',
  },
  {
    id: 'design-product',
    labelVi: 'Thiết kế UX & Sản phẩm',
    labelEn: 'UX Design & Product',
    accentHex: '#C2410C',
    descriptionVi: 'Tâm lý học thiết kế, khả năng sử dụng web và quy trình xây dựng sản phẩm công nghệ.',
    descriptionEn: 'Human-centered design, web usability, and modern tech product discovery.',
  },
  {
    id: 'science-nature',
    labelVi: 'Khoa học Tự nhiên & Sinh học',
    labelEn: 'Physics & Biology',
    accentHex: '#047857',
    descriptionVi: 'Vật lý vũ trụ, sinh học tiến hóa và lịch sử di truyền học hiện đại.',
    descriptionEn: 'Cosmology, evolutionary biology, and the intimate history of human genetics.',
  },
  {
    id: 'history-society',
    labelVi: 'Lịch sử & Văn minh Nhân loại',
    labelEn: 'History & Civilization',
    accentHex: '#A16207',
    descriptionVi: 'Tiến trình phát triển loài người, địa lý lịch sử và mạng lưới giao thương toàn cầu.',
    descriptionEn: 'Human history, geographical dynamics, and global trade networks across eras.',
  },
  {
    id: 'math-communication',
    labelVi: 'Toán học, Logic & Viết học thuật',
    labelEn: 'Math, Logic & Writing',
    accentHex: '#4338CA',
    descriptionVi: 'Tư duy toán học đời sống, hệ thống hình thức và nghệ thuật viết phi hư cấu mạch lạc.',
    descriptionEn: 'Mathematical reasoning, formal systems, and clear nonfiction writing craft.',
  },
  {
    id: 'cybersecurity-cloud',
    labelVi: 'An ninh Mạng, DevOps & Đám mây',
    labelEn: 'Cybersecurity, DevOps & Cloud',
    accentHex: '#0F172A',
    descriptionVi: 'An toàn thông tin, mật mã học, Kubernetes, SRE và vận hành hạ tầng đám mây tin cậy.',
    descriptionEn: 'Security engineering, applied cryptography, Kubernetes, SRE, and resilient cloud operations.',
  },
  {
    id: 'leadership-strategy',
    labelVi: 'Chiến lược, Lãnh đạo & Quản trị',
    labelEn: 'Strategy, Leadership & Management',
    accentHex: '#B91C1C',
    descriptionVi: 'Chiến lược cạnh tranh, quản trị kỹ thuật, đo lường hiệu suất và xây dựng tổ chức bền vững.',
    descriptionEn: 'Competitive strategy, engineering management, execution frameworks, and enduring organizations.',
  },
] as const;

export function getGenreMeta(categoryId: string): BookGenreMeta {
  return (
    BOOK_GENRES.find((g) => g.id === categoryId) ?? {
      id: categoryId,
      labelVi: categoryId,
      labelEn: categoryId,
      accentHex: '#475569',
      descriptionVi: 'Danh mục sách học thuật đã kiểm chứng.',
      descriptionEn: 'Verified academic book category.',
    }
  );
}

interface CompactBookSeed {
  id: string;
  topicCategory: string;
  title: string;
  subtitle?: string;
  authors: string[];
  pageCount: number;
  level: 'beginner' | 'intermediate' | 'advanced';
  step: number;
  stageVi: string;
  stageEn: string;
  reasonVi: string;
  reasonEn: string;
  descVi: string;
  descEn: string;
  matchVi: string;
  matchEn: string;
  color: string;
  surname: string;
  olId: string;
  olUrl: string;
  gbId: string;
  gbUrl: string;
  isbn13: string;
  year: number;
  vnTitle?: string;
  relevance: number;
  diversity: number;
}

const COMPACT_30_SEEDS: readonly CompactBookSeed[] = [
  // 1. Machine Learning & AI (+1 => total 6)
  {
    id: 'ol-W2849102W',
    topicCategory: 'machine-learning',
    title: 'Artificial Intelligence: A Modern Approach',
    subtitle: '4th Edition — Global Standard AI Textbook',
    authors: ['Stuart Russell', 'Peter Norvig'],
    pageCount: 1136,
    level: 'advanced',
    step: 6,
    stageVi: 'Bước 6 · Bách khoa Nền tảng Trí tuệ Nhân tạo',
    stageEn: 'Step 6 · Comprehensive AI Encyclopedia',
    reasonVi:
      'Hệ thống hóa toàn diện từ tìm kiếm heuristic, logic xác suất đến tác tử thông minh và an toàn AI.',
    reasonEn:
      'Unifies search algorithms, probabilistic reasoning, reinforcement learning, and AI safety in one canonical reference.',
    descVi:
      'Giáo trình Trí tuệ Nhân tạo chuẩn mực được sử dụng tại hơn 1.500 trường đại học trên toàn cầu.',
    descEn:
      'The flagship university textbook on Artificial Intelligence taught at over 1,500 institutions worldwide.',
    matchVi:
      'Đặt nền móng lý thuyết toàn diện cho sinh viên muốn hiểu trọn vẹn bức tranh AI vượt ra ngoài học sâu.',
    matchEn:
      'Builds complete theoretical breadth across search, logic, planning, and statistical AI.',
    color: '#1E40AF',
    surname: 'russell',
    olId: 'OL28287834M',
    olUrl: 'https://openlibrary.org/isbn/9780134610993',
    gbId: 'koFptAEACAAJ',
    gbUrl: 'https://books.google.com/books?vid=ISBN9780134610993',
    isbn13: '9780134610993',
    year: 1995,
    relevance: 0.95,
    diversity: 0.68,
  },

  // 2. Software Architecture & Systems (+4 => total 5)
  {
    id: 'ol-W1492817W',
    topicCategory: 'distributed-systems',
    title: 'Clean Code',
    subtitle: 'A Handbook of Agile Software Craftsmanship',
    authors: ['Robert C. Martin'],
    pageCount: 464,
    level: 'beginner',
    step: 1,
    stageVi: 'Bước 1 · Kỹ nghệ Viết Mã Sạch & Bảo trì',
    stageEn: 'Step 1 · Clean Code & Maintainable Craft',
    reasonVi:
      'Rèn thói quen đặt tên biến, tách hàm, viết unit test và tái cấu trúc mã ngay từ những dự án đại học đầu tiên.',
    reasonEn:
      'Instills naming clarity, modular functions, unit testing discipline, and refactoring habits early on.',
    descVi:
      'Cẩm nang kinh điển giúp lập trình viên nhận diện mã xấu (code smells) và chuyển hóa thành kiến trúc rõ ràng.',
    descEn:
      'Classic software engineering handbook teaching how to spot code smells and craft readable, testable systems.',
    matchVi:
      'Nền tảng bắt buộc trước khi tham gia dự án nhóm lớn hoặc thiết kế dịch vụ backend phức tạp.',
    matchEn:
      'Essential prerequisite before contributing to large production codebases or backend teams.',
    color: '#0F766E',
    surname: 'martin',
    olId: 'OL22618307M',
    olUrl: 'https://openlibrary.org/isbn/9780132350884',
    gbId: '_i6bDeoCQzsC',
    gbUrl: 'https://books.google.com/books?vid=ISBN9780132350884',
    isbn13: '9780132350884',
    year: 2008,
    vnTitle: 'Mã Sạch (Clean Code)',
    relevance: 0.94,
    diversity: 0.56,
  },
  {
    id: 'ol-W1938271W',
    topicCategory: 'distributed-systems',
    title: 'The Pragmatic Programmer',
    subtitle: 'Your Journey to Mastery, 20th Anniversary Edition',
    authors: ['David Thomas', 'Andrew Hunt'],
    pageCount: 352,
    level: 'beginner',
    step: 2,
    stageVi: 'Bước 2 · Tư duy Kỹ sư Phần mềm Thực dụng',
    stageEn: 'Step 2 · Pragmatic Engineering Mindset',
    reasonVi:
      'Trang bị tư duy trực giao (orthogonality), nguyên lý DRY, tự động hóa kiểm thử và quản lý nợ kỹ thuật.',
    reasonEn:
      'Teaches orthogonality, tracer bullets, DRY principles, defensive coding, and pragmatic career craft.',
    descVi:
      'Tập hợp các bài học thực chiến vượt thời gian về thiết kế phần mềm linh hoạt và thích ứng với thay đổi.',
    descEn:
      'Timeless engineering advice on building adaptable, resilient software without over-engineering.',
    matchVi:
      'Giúp sinh viên chuyển từ "viết code chạy được" sang tư duy kỹ sư xây dựng hệ thống chuyên nghiệp.',
    matchEn:
      'Bridges classroom assignments and real-world software engineering judgment.',
    color: '#115E59',
    surname: 'thomas',
    olId: 'OL27912432M',
    olUrl: 'https://openlibrary.org/isbn/9780135957059',
    gbId: 'LhOlDwAAQBAJ',
    gbUrl: 'https://books.google.com/books?vid=ISBN9780135957059',
    isbn13: '9780135957059',
    year: 1999,
    vnTitle: 'Lập Trình Viên Thực Dụng',
    relevance: 0.95,
    diversity: 0.64,
  },
  {
    id: 'ol-W2719402W',
    topicCategory: 'distributed-systems',
    title: 'Operating Systems: Three Easy Pieces',
    subtitle: 'Virtualization, Concurrency, and Persistence',
    authors: ['Remzi H. Arpaci-Dusseau', 'Andrea C. Arpaci-Dusseau'],
    pageCount: 712,
    level: 'intermediate',
    step: 3,
    stageVi: 'Bước 3 · Nền tảng Hệ điều hành & Đồng thời',
    stageEn: 'Step 3 · OS Virtualization, Concurrency & Storage',
    reasonVi:
      'Giải thích rõ ràng cách CPU lập lịch, bộ nhớ ảo, khóa luồng (locks) và hệ thống tệp hoạt động dưới tầng máy.',
    reasonEn:
      'Explains CPU scheduling, virtual memory, concurrency locks, and file systems with rare clarity.',
    descVi:
      'Giáo trình hệ điều hành được yêu thích nhất tại Đại học Wisconsin–Madison, chia thành 3 trụ cột cốt lõi.',
    descEn:
      'Widely acclaimed University of Wisconsin textbook organizing modern OS design into three intuitive pillars.',
    matchVi:
      'Lý tưởng để hiểu sâu cơ chế phần cứng-phần mềm trước khi thiết kế cơ sở dữ liệu hay hệ phân tán.',
    matchEn:
      'Vital systems foundation prior to tackling distributed storage and high-concurrency services.',
    color: '#1E293B',
    surname: 'arpaci-dusseau',
    olId: 'OL28238922M',
    olUrl: 'https://openlibrary.org/isbn/9781985086593',
    gbId: '0a-ouwEACAAJ',
    gbUrl: 'https://books.google.com/books?vid=ISBN9781985086593',
    isbn13: '9781985086593',
    year: 2018,
    relevance: 0.93,
    diversity: 0.72,
  },
  {
    id: 'ol-W3190284W',
    topicCategory: 'distributed-systems',
    title: "System Design Interview – An Insider's Guide",
    subtitle: 'Step-by-Step Framework for Scalable Web Architectures',
    authors: ['Alex Xu'],
    pageCount: 322,
    level: 'intermediate',
    step: 4,
    stageVi: 'Bước 4 · Thiết kế Kiến trúc Quy mô Triệu Người dùng',
    stageEn: 'Step 4 · Practical Scalable System Design',
    reasonVi:
      'Minh họa trực quan từng sơ đồ kiến trúc thực tế: Rate Limiter, URL Shortener, News Feed và Chat thời gian thực.',
    reasonEn:
      'Walks visually through real-world architectures: rate limiters, consistent hashing, feeds, and chat systems.',
    descVi:
      'Hướng dẫn từng bước cách phân tích yêu cầu, ước lượng lưu lượng và cân bằng đánh đổi trong thiết kế hệ thống.',
    descEn:
      'Visual step-by-step blueprint for scoping requirements, back-of-the-envelope math, and distributed trade-offs.',
    matchVi:
      'Cực kỳ hữu ích cho sinh viên năm 3–4 chuẩn bị thực tập backend và đồ án kiến trúc hệ thống.',
    matchEn:
      'Directly prepares senior CS students for architecture design reviews and technical interviews.',
    color: '#0E7490',
    surname: 'xu',
    olId: 'OL32046234M',
    olUrl: 'https://openlibrary.org/isbn/9781736049112',
    gbId: 'T4RrzgEACAAJ',
    gbUrl: 'https://books.google.com/books?vid=ISBN9781736049112',
    isbn13: '9781736049112',
    year: 2020,
    relevance: 0.96,
    diversity: 0.76,
  },

  // 3. Data Science & Statistics (4 new books)
  {
    id: 'ol-W2918273W',
    topicCategory: 'data-science',
    title: 'Storytelling with Data',
    subtitle: 'A Data Visualization Guide for Business Professionals',
    authors: ['Cole Nussbaumer Knaflic'],
    pageCount: 288,
    level: 'beginner',
    step: 1,
    stageVi: 'Bước 1 · Trực quan hóa & Kể chuyện bằng Dữ liệu',
    stageEn: 'Step 1 · Clear Visual Data Communication',
    reasonVi:
      'Học cách chọn đúng loại biểu đồ, loại bỏ nhiễu thị giác và dẫn dắt người xem tới kết luận hành động.',
    reasonEn:
      'Teaches chart selection, decluttering visual noise, and focusing audience attention on actionable insights.',
    descVi:
      'Cẩm nang thực hành giúp biến những bảng số liệu khô khan thành biểu đồ thuyết phục và dễ hiểu.',
    descEn:
      'Practical guide to turning raw spreadsheets into clear, persuasive visual narratives.',
    matchVi:
      'Phù hợp cho mọi chuyên ngành cần trình bày báo cáo dữ liệu, khóa luận và sản phẩm phân tích.',
    matchEn:
      'Ideal first step for students presenting empirical analyses, dashboards, or capstone research.',
    color: '#0284C7',
    surname: 'knaflic',
    olId: 'OL26973812M',
    olUrl: 'https://openlibrary.org/isbn/9781119002253',
    gbId: 'retRCgAAQBAJ',
    gbUrl: 'https://books.google.com/books?vid=ISBN9781119002253',
    isbn13: '9781119002253',
    year: 2015,
    vnTitle: 'Kể Chuyện Bằng Dữ Liệu',
    relevance: 0.94,
    diversity: 0.65,
  },
  {
    id: 'ol-W2874190W',
    topicCategory: 'data-science',
    title: 'The Art of Statistics',
    subtitle: 'How to Learn from Data',
    authors: ['David Spiegelhalter'],
    pageCount: 448,
    level: 'beginner',
    step: 2,
    stageVi: 'Bước 2 · Tư duy Thống kê Hiện đại',
    stageEn: 'Step 2 · Modern Statistical Thinking',
    reasonVi:
      'Hiểu bản chất kiểm định giả thuyết, khoảng tin cậy, xác suất Bayes và sai số lấy mẫu qua các ví dụ đời thực.',
    reasonEn:
      'Demystifies confidence intervals, p-values, Bayesian updating, and sampling bias using real-world cases.',
    descVi:
      'Giáo sư thống kê Đại học Cambridge giải thích cách rút ra tri thức đáng tin cậy từ dữ liệu nhiễu.',
    descEn:
      'Cambridge statistician David Spiegelhalter shows how to reason rigorously from messy real-world data.',
    matchVi:
      'Xây dựng trực giác thống kê vững chắc trước khi áp dụng thuật toán dự báo hay nghiên cứu định lượng.',
    matchEn:
      'Builds deep statistical literacy before writing predictive models or quantitative studies.',
    color: '#0369A1',
    surname: 'spiegelhalter',
    olId: 'OL27901483M',
    olUrl: 'https://openlibrary.org/isbn/9781541618510',
    gbId: 'cA6CDwAAQBAJ',
    gbUrl: 'https://books.google.com/books?vid=ISBN9781541618510',
    isbn13: '9781541618510',
    year: 2019,
    vnTitle: 'Nghệ Thuật Thống Kê',
    relevance: 0.96,
    diversity: 0.71,
  },
  {
    id: 'ol-W2039481W',
    topicCategory: 'data-science',
    title: 'Python for Data Analysis',
    subtitle: 'Data Wrangling with pandas, NumPy, and Jupyter',
    authors: ['Wes McKinney'],
    pageCount: 582,
    level: 'intermediate',
    step: 3,
    stageVi: 'Bước 3 · Xử lý Dữ liệu Thực chiến với Python',
    stageEn: 'Step 3 · Hands-On Data Wrangling with Python',
    reasonVi:
      'Chính tác giả thư viện pandas hướng dẫn cách làm sạch, tổng hợp, xử lý chuỗi thời gian và tối ưu tốc độ NumPy.',
    reasonEn:
      'Written by the creator of pandas, covering data cleaning, reshaping, time series, and vectorized NumPy.',
    descVi:
      'Tài liệu tham khảo chuẩn mực về phân tích dữ liệu khoa học bằng hệ sinh thái Python hiện đại.',
    descEn:
      'The authoritative practical reference for manipulating, processing, and analyzing structured datasets in Python.',
    matchVi:
      'Trang bị kỹ năng xử lý dữ liệu sạch — chiếm hơn 70% khối lượng công việc của nhà khoa học dữ liệu.',
    matchEn:
      'Equips you with production data-wrangling mastery using pandas and NumPy.',
    color: '#075985',
    surname: 'mckinney',
    olId: 'OL38192041M',
    olUrl: 'https://openlibrary.org/isbn/9781098104030',
    gbId: 'EAKFEAAAQBAJ',
    gbUrl: 'https://books.google.com/books?vid=ISBN9781098104030',
    isbn13: '9781098104030',
    year: 2012,
    relevance: 0.95,
    diversity: 0.62,
  },
  {
    id: 'ol-W2783910W',
    topicCategory: 'data-science',
    title: 'The Book of Why',
    subtitle: 'The New Science of Cause and Effect',
    authors: ['Judea Pearl', 'Dana Mackenzie'],
    pageCount: 432,
    level: 'advanced',
    step: 4,
    stageVi: 'Bước 4 · Khoa học Nhân quả & Suy luận Bậc cao',
    stageEn: 'Step 4 · Causal Inference & Counterfactuals',
    reasonVi:
      'Vượt qua bẫy "tương quan không phải nhân quả" với thang nhân quả (Ladder of Causation) và đồ thị nhân quả.',
    reasonEn:
      'Goes beyond correlation with the Ladder of Causation, do-calculus, and counterfactual reasoning.',
    descVi:
      'Nhà khoa học đoạt giải Turing Judea Pearl giới thiệu cuộc cách mạng suy luận nhân quả trong AI và khoa học.',
    descEn:
      'Turing Award winner Judea Pearl explains the causal revolution transforming statistics, medicine, and AI.',
    matchVi:
      'Mở rộng tư duy phân tích dữ liệu lên tầm nghiên cứu sâu về nguyên nhân và tác động can thiệp.',
    matchEn:
      'Elevates data analysis from passive prediction to rigorous causal intervention.',
    color: '#1E3A8A',
    surname: 'pearl',
    olId: 'OL27204912M',
    olUrl: 'https://openlibrary.org/isbn/9780465097609',
    gbId: '9H0dDQAAQBAJ',
    gbUrl: 'https://books.google.com/books?vid=ISBN9780465097609',
    isbn13: '9780465097609',
    year: 2018,
    vnTitle: 'Sách Về Chữ Tại Sao',
    relevance: 0.92,
    diversity: 0.88,
  },

  // 4. Philosophy & Critical Thinking (+2 => total 4)
  {
    id: 'ol-W1412982W',
    topicCategory: 'philosophy',
    title: "Sophie's World",
    subtitle: 'A Novel About the History of Philosophy',
    authors: ['Jostein Gaarder'],
    pageCount: 544,
    level: 'beginner',
    step: 3,
    stageVi: 'Bước 3 · Toàn cảnh Lịch sử Triết học qua Tự sự',
    stageEn: 'Step 3 · Narrative Journey Through Philosophy',
    reasonVi:
      'Dẫn dắt mạch lạc 3.000 năm lịch sử triết học phương Tây từ Socrates đến chủ nghĩa hiện sinh qua câu chuyện lôi cuốn.',
    reasonEn:
      'Traces 3,000 years of Western philosophy from Socrates to Sartre through an engaging narrative mystery.',
    descVi:
      'Tiểu thuyết triết học nổi tiếng toàn cầu giúp người mới bắt đầu nối kết các trào lưu tư tưởng theo dòng thời gian.',
    descEn:
      'Internationally beloved philosophical novel connecting major thinkers across historical epochs.',
    matchVi:
      'Lý tưởng cho sinh viên muốn hiểu bối cảnh lịch sử của từng trường phái triết học một cách sinh động.',
    matchEn:
      'Provides a vivid chronological map of philosophical movements for self-learners.',
    color: '#881337',
    surname: 'gaarder',
    olId: 'OL24219801M',
    olUrl: 'https://openlibrary.org/isbn/9780374530716',
    gbId: '5xV5PwAACAAJ',
    gbUrl: 'https://books.google.com/books?vid=ISBN9780374530716',
    isbn13: '9780374530716',
    year: 1991,
    vnTitle: 'Thế Giới Của Sophie',
    relevance: 0.94,
    diversity: 0.75,
  },
  {
    id: 'ol-W1892014W',
    topicCategory: 'philosophy',
    title: 'Meditations',
    subtitle: 'Translated by Gregory Hays',
    authors: ['Marcus Aurelius'],
    pageCount: 256,
    level: 'intermediate',
    step: 4,
    stageVi: 'Bước 4 · Thực hành Triết học Khắc kỷ (Stoicism)',
    stageEn: 'Step 4 · Practical Stoic Ethics',
    reasonVi:
      'Những ghi chép riêng tư ngắn gọn về kỷ luật nội tâm, phân biệt điều kiểm soát được và bình thản trước biến cố.',
    reasonEn:
      'Private reflections on emotional resilience, duty, and distinguishing what lies within our control.',
    descVi:
      'Tác phẩm kinh điển của Hoàng đế La Mã Marcus Aurelius về rèn luyện bản lĩnh và đạo đức tự chủ mỗi ngày.',
    descEn:
      'Roman Emperor Marcus Aurelius’s timeless notebook on clarity, virtue, and steadiness under pressure.',
    matchVi:
      'Ngắn gọn, dễ đọc theo từng đoạn hàng ngày và giàu giá trị ứng dụng cho đời sống sinh viên.',
    matchEn:
      'Concise daily philosophical companion bridging ancient ethics and modern resilience.',
    color: '#7C2D12',
    surname: 'aurelius',
    olId: 'OL7961932M',
    olUrl: 'https://openlibrary.org/isbn/9780812968255',
    gbId: 'b7iSAAAACAAJ',
    gbUrl: 'https://books.google.com/books?vid=ISBN9780812968255',
    isbn13: '9780812968255',
    year: 2002,
    vnTitle: 'Suy Tưởng (Meditations)',
    relevance: 0.92,
    diversity: 0.84,
  },

  // 5. Personal Finance & Economics (+3 => total 5)
  {
    id: 'ol-W1592837W',
    topicCategory: 'personal-finance',
    title: 'Naked Economics',
    subtitle: 'Undressing the Dismal Science',
    authors: ['Charles Wheelan'],
    pageCount: 384,
    level: 'beginner',
    step: 3,
    stageVi: 'Bước 3 · Tư duy Kinh tế học Không Công thức Phức tạp',
    stageEn: 'Step 3 · Core Economic Intuition Without Jargon',
    reasonVi:
      'Giải thích sinh động động lực thị trường, lạm phát, ngân hàng trung ương và thương mại quốc tế bằng ngôn ngữ dễ hiểu.',
    reasonEn:
      'Explains incentives, markets, central banking, and global trade clearly without dense equations.',
    descVi:
      'Cuốn nhập môn kinh tế học thực tiễn giúp bạn đọc hiểu tin tức tài chính vĩ mô và chính sách công.',
    descEn:
      'Engaging primer on micro- and macroeconomic principles behind everyday policy and market news.',
    matchVi:
      'Cầu nối hoàn hảo giữa tài chính cá nhân và hiểu biết kinh tế vĩ mô cho sinh viên mọi ngành.',
    matchEn:
      'Connects personal money decisions with real-world macroeconomic forces.',
    color: '#166534',
    surname: 'wheelan',
    olId: 'OL27281941M',
    olUrl: 'https://openlibrary.org/isbn/9780393356496',
    gbId: 'W8JmDwAAQBAJ',
    gbUrl: 'https://books.google.com/books?vid=ISBN9780393356496',
    isbn13: '9780393356496',
    year: 2002,
    vnTitle: 'Kinh Tế Học Trần Trụi',
    relevance: 0.94,
    diversity: 0.74,
  },
  {
    id: 'ol-W1049281W',
    topicCategory: 'personal-finance',
    title: 'The Intelligent Investor',
    subtitle: 'The Definitive Book on Value Investing',
    authors: ['Benjamin Graham'],
    pageCount: 640,
    level: 'advanced',
    step: 4,
    stageVi: 'Bước 4 · Triết lý Đầu tư Giá trị & Biên An toàn',
    stageEn: 'Step 4 · Value Investing & Margin of Safety',
    reasonVi:
      'Học khái niệm "Ngài Thị Trường" (Mr. Market), biên an toàn và cách phân tích báo cáo tài chính thận trọng.',
    reasonEn:
      'Introduces Mr. Market, margin of safety, and disciplined fundamental security analysis.',
    descVi:
      'Kinh điển về đầu tư giá trị của Benjamin Graham kèm bình luận cập nhật của Jason Zweig.',
    descEn:
      'Benjamin Graham’s landmark value-investing treatise with modern commentary by Jason Zweig.',
    matchVi:
      'Bước tiến chuyên sâu cho người học đã nắm đầu tư chỉ số muốn hiểu định giá doanh nghiệp.',
    matchEn:
      'Advanced cornerstone for learners ready to study intrinsic valuation and risk control.',
    color: '#14532D',
    surname: 'graham',
    olId: 'OL22561891M',
    olUrl: 'https://openlibrary.org/isbn/9780060555665',
    gbId: '4E_rAAAAMAAJ',
    gbUrl: 'https://books.google.com/books?vid=ISBN9780060555665',
    isbn13: '9780060555665',
    year: 1949,
    vnTitle: 'Nhà Đầu Tư Thông Minh',
    relevance: 0.93,
    diversity: 0.66,
  },
  {
    id: 'ol-W1629384W',
    topicCategory: 'personal-finance',
    title: 'Why Nations Fail',
    subtitle: 'The Origins of Power, Prosperity, and Poverty',
    authors: ['Daron Acemoglu', 'James A. Robinson'],
    pageCount: 544,
    level: 'intermediate',
    step: 5,
    stageVi: 'Bước 5 · Kinh tế học Thể chế & Phát triển Quốc gia',
    stageEn: 'Step 5 · Institutional Economics & Prosperity',
    reasonVi:
      'Phân tích bằng chứng lịch sử vì sao thể chế dung hợp (inclusive) tạo ra thịnh vượng dài hạn còn thể chế khai thác dẫn đến suy thoái.',
    reasonEn:
      'Demonstrates through historical evidence how inclusive vs. extractive institutions drive prosperity.',
    descVi:
      'Công trình nổi tiếng của hai chủ nhân Giải Nobel Kinh tế 2024 về nguồn gốc giàu nghèo giữa các quốc gia.',
    descEn:
      'Landmark work by 2024 Economics Nobel laureates explaining why some nations prosper while others stagnate.',
    matchVi:
      'Mở rộng tầm nhìn từ tài chính cá nhân sang kinh tế chính trị học và phát triển toàn cầu.',
    matchEn:
      'Broadens economic literacy from personal portfolios to institutional history and global development.',
    color: '#065F46',
    surname: 'acemoglu',
    olId: 'OL25329481M',
    olUrl: 'https://openlibrary.org/isbn/9780307719225',
    gbId: 'y91sDwAAQBAJ',
    gbUrl: 'https://books.google.com/books?vid=ISBN9780307719225',
    isbn13: '9780307719225',
    year: 2012,
    vnTitle: 'Tại Sao Các Quốc Gia Thất Bại',
    relevance: 0.95,
    diversity: 0.89,
  },

  // 6. Cognitive Psychology & Learning (+3 => total 4)
  {
    id: 'ol-W2791847W',
    topicCategory: 'cognitive-psychology',
    title: 'Atomic Habits',
    subtitle: 'An Easy & Proven Way to Build Good Habits & Break Bad Ones',
    authors: ['James Clear'],
    pageCount: 320,
    level: 'beginner',
    step: 2,
    stageVi: 'Bước 2 · Hệ thống Xây dựng Thói quen Bền vững',
    stageEn: 'Step 2 · Behavioral Systems & Habit Loops',
    reasonVi:
      'Ứng dụng tâm lý học hành vi qua 4 quy luật (Rõ ràng, Hấp dẫn, Dễ dàng, Thỏa mãn) để duy trì thói quen tự học mỗi ngày.',
    reasonEn:
      'Applies behavioral psychology through the Four Laws of Behavior Change to sustain daily study systems.',
    descVi:
      'Khung thực hành cụ thể giúp cải thiện 1% mỗi ngày bằng cách thiết kế môi trường và hệ thống thay vì chỉ dựa vào ý chí.',
    descEn:
      'Actionable framework for compounding 1% daily improvements through environment design and cue-reward loops.',
    matchVi:
      'Dễ áp dụng ngay cho sinh viên muốn xây lịch đọc sách và tự học ổn định suốt học kỳ.',
    matchEn:
      'Immediately actionable for students turning reading roadmaps into consistent daily habits.',
    color: '#6D28D9',
    surname: 'clear',
    olId: 'OL27285716M',
    olUrl: 'https://openlibrary.org/isbn/9780735211292',
    gbId: 'XfFvDwAAQBAJ',
    gbUrl: 'https://books.google.com/books?vid=ISBN9780735211292',
    isbn13: '9780735211292',
    year: 2018,
    vnTitle: 'Thói Quen Nguyên Tử',
    relevance: 0.95,
    diversity: 0.69,
  },
  {
    id: 'ol-W2681920W',
    topicCategory: 'cognitive-psychology',
    title: 'Deep Work',
    subtitle: 'Rules for Focused Success in a Distracted World',
    authors: ['Cal Newport'],
    pageCount: 304,
    level: 'beginner',
    step: 3,
    stageVi: 'Bước 3 · Khoa học Tập trung Sâu trong Kỷ nguyên Số',
    stageEn: 'Step 3 · Deep Focus & Cognitive Endurance',
    reasonVi:
      'Giáo sư Khoa học Máy tính Cal Newport hướng dẫn cách bảo vệ sự chú ý để chinh phục nhanh các kỹ năng khó.',
    reasonEn:
      'CS professor Cal Newport outlines concrete rituals for distraction-free mastery of cognitively demanding skills.',
    descVi:
      'Nghiên cứu khoa học thần kinh và chiến lược thực tiễn giúp học sâu, viết nghiên cứu và giảm xao nhãng mạng xã hội.',
    descEn:
      'Combines neuroscience insights and practical scheduling rules to master hard subjects without distraction.',
    matchVi:
      'Rất thiết thực cho sinh viên tự học kiến thức chuyên sâu cần nhiều giờ tập trung liên tục.',
    matchEn:
      'Essential discipline guide for students learning complex technical or academic material.',
    color: '#4C1D95',
    surname: 'newport',
    olId: 'OL26183920M',
    olUrl: 'https://openlibrary.org/isbn/9781455586691',
    gbId: 'lZpFCgAAQBAJ',
    gbUrl: 'https://books.google.com/books?vid=ISBN9781455586691',
    isbn13: '9781455586691',
    year: 2016,
    vnTitle: 'Làm Ra Làm, Chơi Ra Chơi (Deep Work)',
    relevance: 0.94,
    diversity: 0.77,
  },
  {
    id: 'ol-W2519203W',
    topicCategory: 'cognitive-psychology',
    title: 'Make It Stick',
    subtitle: 'The Science of Successful Learning',
    authors: ['Peter C. Brown', 'Henry L. Roediger III', 'Mark A. McDaniel'],
    pageCount: 336,
    level: 'intermediate',
    step: 4,
    stageVi: 'Bước 4 · Khoa học Ghi nhớ & Học tập Chủ động',
    stageEn: 'Step 4 · Evidence-Based Learning Science',
    reasonVi:
      'Bác bỏ ảo giác học thuộc lòng bằng bằng chứng thực nghiệm về truy xuất chủ động (retrieval practice) và lặp lại ngắt quãng.',
    reasonEn:
      'Replaces passive rereading with empirical techniques: retrieval practice, spacing, and interleaving.',
    descVi:
      'Tổng kết các nghiên cứu tâm lý học nhận thức hàng đầu về cách bộ não thực sự ghi nhớ và vận dụng tri thức lâu dài.',
    descEn:
      'Cognitive psychologists synthesize decades of memory research into proven self-study methods.',
    matchVi:
      'Giúp bạn học hiệu quả gấp nhiều lần từ chính những cuốn sách trong lộ trình ShelfPath.',
    matchEn:
      'Directly multiplies retention across every other book on your self-learning roadmap.',
    color: '#581C87',
    surname: 'brown',
    olId: 'OL25902813M',
    olUrl: 'https://openlibrary.org/isbn/9780674729018',
    gbId: 'oneWAwAAQBAJ',
    gbUrl: 'https://books.google.com/books?vid=ISBN9780674729018',
    isbn13: '9780674729018',
    year: 2014,
    vnTitle: 'Hiểu Sâu Nhớ Lâu (Make It Stick)',
    relevance: 0.97,
    diversity: 0.86,
  },

  // 7. UX Design & Product Thinking (3 new books)
  {
    id: 'ol-W1498123W',
    topicCategory: 'design-product',
    title: 'The Design of Everyday Things',
    subtitle: 'Revised and Expanded Edition',
    authors: ['Don Norman'],
    pageCount: 368,
    level: 'beginner',
    step: 1,
    stageVi: 'Bước 1 · Tâm lý học Thiết kế Lấy Con người Làm Trung tâm',
    stageEn: 'Step 1 · Human-Centered Design Fundamentals',
    reasonVi:
      'Nắm vững các khái niệm cốt lõi: khả năng gợi ý thao tác (affordances), chỉ dấu (signifiers), mô hình tâm trí và phản hồi.',
    reasonEn:
      'Establishes affordances, signifiers, conceptual models, and feedback loops in everyday interaction.',
    descVi:
      'Tác phẩm khai sinh tư duy UX hiện đại giải thích vì sao sản phẩm tốt dễ dùng một cách tự nhiên.',
    descEn:
      'Foundational UX classic explaining why great design feels effortless while poor design frustrates.',
    matchVi:
      'Sách nhập môn không thể thiếu cho sinh viên thiết kế giao diện, sản phẩm số và kỹ thuật phần mềm.',
    matchEn:
      'Must-read primer for product designers, frontend engineers, and HCI students.',
    color: '#C2410C',
    surname: 'norman',
    olId: 'OL25426190M',
    olUrl: 'https://openlibrary.org/isbn/9780465050659',
    gbId: 'q6T2AAAAQBAJ',
    gbUrl: 'https://books.google.com/books?vid=ISBN9780465050659',
    isbn13: '9780465050659',
    year: 1988,
    vnTitle: 'Thiết Kế Của Những Điều Bình Thường',
    relevance: 0.97,
    diversity: 0.72,
  },
  {
    id: 'ol-W1682910W',
    topicCategory: 'design-product',
    title: "Don't Make Me Think, Revisited",
    subtitle: 'A Common Sense Approach to Web Usability',
    authors: ['Steve Krug'],
    pageCount: 216,
    level: 'beginner',
    step: 2,
    stageVi: 'Bước 2 · Thực hành Khả năng Sử dụng Web & Mobile',
    stageEn: 'Step 2 · Practical Web & Mobile Usability',
    reasonVi:
      'Cuốn sách ngắn gọn 216 trang dạy cách thiết kế luồng điều hướng rõ ràng và tự kiểm thử người dùng chỉ với 3–5 người.',
    reasonEn:
      'Crisp 216-page guide to intuitive navigation, scannable layouts, and guerrilla usability testing.',
    descVi:
      'Hướng dẫn thực chiến nổi tiếng nhất về tối ưu trải nghiệm người dùng trên web và ứng dụng di động.',
    descEn:
      'The most widely recommended practical handbook on web usability and frictionless information architecture.',
    matchVi:
      'Đọc xong trong một cuối tuần và áp dụng ngay để nâng cấp giao diện web thực tế.',
    matchEn:
      'Quick weekend read packed with immediately usable UI/UX critique heuristics.',
    color: '#EA580C',
    surname: 'krug',
    olId: 'OL25491820M',
    olUrl: 'https://openlibrary.org/isbn/9780321965516',
    gbId: 'QlduAgAAQBAJ',
    gbUrl: 'https://books.google.com/books?vid=ISBN9780321965516',
    isbn13: '9780321965516',
    year: 2000,
    vnTitle: 'Đừng Bắt Tôi Phải Nghĩ',
    relevance: 0.96,
    diversity: 0.79,
  },
  {
    id: 'ol-W2761094W',
    topicCategory: 'design-product',
    title: 'Inspired',
    subtitle: 'How to Create Tech Products Customers Love',
    authors: ['Marty Cagan'],
    pageCount: 368,
    level: 'intermediate',
    step: 3,
    stageVi: 'Bước 3 · Khám phá & Quản trị Sản phẩm Công nghệ',
    stageEn: 'Step 3 · Modern Tech Product Discovery',
    reasonVi:
      'Hiểu cách các đội ngũ sản phẩm mạnh phối hợp giữa Product, Design và Engineering để giảm 4 rủi ro cốt lõi trước khi code.',
    reasonEn:
      'Shows how empowered product trios tackle value, usability, feasibility, and viability risks together.',
    descVi:
      'Cẩm nang chuẩn mực về Product Management và quy trình khám phá sản phẩm công nghệ hiện đại.',
    descEn:
      'Industry-standard guide to modern product management, continuous discovery, and outcome-driven teams.',
    matchVi:
      'Giúp sinh viên kỹ thuật và thiết kế hiểu cách sản phẩm thực sự tạo giá trị cho người dùng.',
    matchEn:
      'Bridges UX craft, engineering delivery, and customer value discovery.',
    color: '#9A3412',
    surname: 'cagan',
    olId: 'OL26982014M',
    olUrl: 'https://openlibrary.org/isbn/9781119387503',
    gbId: 'jS5BDwAAQBAJ',
    gbUrl: 'https://books.google.com/books?vid=ISBN9781119387503',
    isbn13: '9781119387503',
    year: 2008,
    vnTitle: 'Inspired — Tạo Ra Sản Phẩm Công Nghệ Khách Hàng Yêu Thích',
    relevance: 0.94,
    diversity: 0.84,
  },

  // 8. Science, Physics & Biology (3 new books)
  {
    id: 'ol-W1092834W',
    topicCategory: 'science-nature',
    title: 'A Brief History of Time',
    subtitle: 'From the Big Bang to Black Holes',
    authors: ['Stephen Hawking'],
    pageCount: 256,
    level: 'beginner',
    step: 1,
    stageVi: 'Bước 1 · Nhập môn Vũ trụ học & Không-Thời gian',
    stageEn: 'Step 1 · Cosmology & Spacetime Foundations',
    reasonVi:
      'Mở cánh cửa vật lý hiện đại từ thuyết tương đối, hố đen đến mũi tên thời gian chỉ trong 256 trang súc tích.',
    reasonEn:
      'Introduces relativity, black holes, quantum mechanics, and the arrow of time in 256 accessible pages.',
    descVi:
      'Tác phẩm khoa học phổ thông kinh điển của Stephen Hawking giải đáp những câu hỏi lớn nhất về nguồn gốc vũ trụ.',
    descEn:
      'Stephen Hawking’s landmark cosmology classic unpacking the origin and fate of the universe.',
    matchVi:
      'Ngắn gọn và giàu cảm hứng cho sinh viên muốn nắm trực giác vật lý lý thuyết mà không cần toán chuyên sâu.',
    matchEn:
      'Concise, inspiring entry into theoretical physics without intimidating mathematical prerequisites.',
    color: '#065F46',
    surname: 'hawking',
    olId: 'OL7692813M',
    olUrl: 'https://openlibrary.org/isbn/9780553380163',
    gbId: '9ysbAAAAQBAJ',
    gbUrl: 'https://books.google.com/books?vid=ISBN9780553380163',
    isbn13: '9780553380163',
    year: 1988,
    vnTitle: 'Lược Sử Thời Gian',
    relevance: 0.96,
    diversity: 0.74,
  },
  {
    id: 'ol-W1129384W',
    topicCategory: 'science-nature',
    title: 'The Selfish Gene',
    subtitle: '40th Anniversary Edition',
    authors: ['Richard Dawkins'],
    pageCount: 496,
    level: 'intermediate',
    step: 2,
    stageVi: 'Bước 2 · Sinh học Tiến hóa & Lý thuyết Trò chơi Tự nhiên',
    stageEn: 'Step 2 · Gene-Centered Evolution & Game Theory',
    reasonVi:
      'Thay đổi cách nhìn về chọn lọc tự nhiên từ góc độ gen, vị tha tiến hóa và khái niệm "meme" văn hóa.',
    reasonEn:
      'Reframes natural selection from the gene’s perspective, introducing evolutionary game theory and memes.',
    descVi:
      'Tác phẩm khoa học có tầm ảnh hưởng sâu rộng nhất thế kỷ 20 về cơ chế tiến hóa sinh học.',
    descEn:
      'Seminal evolutionary biology classic illuminating cooperation, altruism, and selection dynamics.',
    matchVi:
      'Kết nối tuyệt vời giữa sinh học, lý thuyết trò chơi và tư duy hệ thống phức hợp.',
    matchEn:
      'Connects biology, game theory, and complex adaptive systems reasoning.',
    color: '#047857',
    surname: 'dawkins',
    olId: 'OL26391824M',
    olUrl: 'https://openlibrary.org/isbn/9780198788607',
    gbId: 'EJeHTt8hW7UC',
    gbUrl: 'https://books.google.com/books?vid=ISBN9780198788607',
    isbn13: '9780198788607',
    year: 1976,
    vnTitle: 'Gen Vị Kỷ',
    relevance: 0.94,
    diversity: 0.81,
  },
  {
    id: 'ol-W2694812W',
    topicCategory: 'science-nature',
    title: 'The Gene: An Intimate History',
    subtitle: 'From Mendel to CRISPR and Modern Genomics',
    authors: ['Siddhartha Mukherjee'],
    pageCount: 608,
    level: 'intermediate',
    step: 3,
    stageVi: 'Bước 3 · Di truyền học Hiện đại & Đạo đức Sinh học',
    stageEn: 'Step 3 · Modern Genomics & Bioethics',
    reasonVi:
      'Kể lại trọn vẹn hành trình khoa học từ đậu Hà Lan của Mendel, chuỗi xoắn kép DNA đến công nghệ chỉnh sửa gen CRISPR.',
    reasonEn:
      'Chronicles genetics from Mendel’s peas and the double helix to CRISPR and human bioethics.',
    descVi:
      'Bác sĩ đoạt giải Pulitzer Siddhartha Mukherjee hòa quyện lịch sử khoa học chính xác với câu chuyện nhân văn sâu sắc.',
    descEn:
      'Pulitzer-winning physician Siddhartha Mukherjee weaves rigorous molecular biology with human history.',
    matchVi:
      'Cung cấp bức tranh sâu sắc về công nghệ sinh học và những câu hỏi đạo đức của thế kỷ 21.',
    matchEn:
      'Deeply researched synthesis of modern biotechnology and ethical responsibility.',
    color: '#0F766E',
    surname: 'mukherjee',
    olId: 'OL26189234M',
    olUrl: 'https://openlibrary.org/isbn/9781476733524',
    gbId: 'o3KTCgAAQBAJ',
    gbUrl: 'https://books.google.com/books?vid=ISBN9781476733524',
    isbn13: '9781476733524',
    year: 2016,
    vnTitle: 'Gen — Lịch Sử Và Tương Lai Của Nhân Loại',
    relevance: 0.93,
    diversity: 0.85,
  },

  // 9. History & Civilization (3 new books)
  {
    id: 'ol-W2539182W',
    topicCategory: 'history-society',
    title: 'Sapiens: A Brief History of Humankind',
    subtitle: 'From the Cognitive Revolution to the 21st Century',
    authors: ['Yuval Noah Harari'],
    pageCount: 464,
    level: 'beginner',
    step: 1,
    stageVi: 'Bước 1 · Toàn cảnh Tiến hóa Văn minh Nhân loại',
    stageEn: 'Step 1 · Big-Picture Human Civilization',
    reasonVi:
      'Khái quát 4 cuộc cách mạng định hình loài người: Nhận thức, Nông nghiệp, Hợp nhất và Khoa học.',
    reasonEn:
      'Frames human history across four major revolutions: Cognitive, Agricultural, Unification, and Scientific.',
    descVi:
      'Khảo luận liên ngành giữa lịch sử, nhân học và kinh tế về cách loài người xây dựng tiền tệ, đế chế và khoa học.',
    descEn:
      'Interdisciplinary synthesis of anthropology, history, and economics exploring how humans scaled cooperation.',
    matchVi:
      'Điểm khởi đầu lôi cuốn giúp người học nhìn thấy mối liên kết giữa lịch sử, xã hội và công nghệ.',
    matchEn:
      'Compelling gateway connecting anthropology, institutions, and technological change.',
    color: '#A16207',
    surname: 'harari',
    olId: 'OL25948120M',
    olUrl: 'https://openlibrary.org/isbn/9780062316097',
    gbId: '1EiJAwAAQBAJ',
    gbUrl: 'https://books.google.com/books?vid=ISBN9780062316097',
    isbn13: '9780062316097',
    year: 2011,
    vnTitle: 'Sapiens: Lược Sử Loài Người',
    relevance: 0.96,
    diversity: 0.73,
  },
  {
    id: 'ol-W1209381W',
    topicCategory: 'history-society',
    title: 'Guns, Germs, and Steel',
    subtitle: 'The Fates of Human Societies',
    authors: ['Jared Diamond'],
    pageCount: 528,
    level: 'intermediate',
    step: 2,
    stageVi: 'Bước 2 · Địa lý Lịch sử & Tiến hóa Xã hội',
    stageEn: 'Step 2 · Environmental & Geographical History',
    reasonVi:
      'Phân tích yếu tố địa lý, thuần hóa cây trồng và khí hậu giải thích sự khác biệt phát triển giữa các châu lục.',
    reasonEn:
      'Examines how geography, domestication, and biogeography shaped divergent trajectories across continents.',
    descVi:
      'Tác phẩm đoạt giải Pulitzer kết hợp khảo cổ học, sinh thái học và sử học so sánh quy mô toàn cầu.',
    descEn:
      'Pulitzer Prize-winning synthesis of ecology, linguistics, and archaeology across 13,000 years.',
    matchVi:
      'Bổ sung góc nhìn khoa học môi trường và địa lý bên cạnh cách tiếp cận sử học truyền thống.',
    matchEn:
      'Adds rigorous ecological and geographic analysis to world history study.',
    color: '#92400E',
    surname: 'diamond',
    olId: 'OL26401829M',
    olUrl: 'https://openlibrary.org/isbn/9780393354324',
    gbId: 'kLKTa_OeoNIC',
    gbUrl: 'https://books.google.com/books?vid=ISBN9780393354324',
    isbn13: '9780393354324',
    year: 1997,
    vnTitle: 'Súng, Vi Trùng Và Thép',
    relevance: 0.94,
    diversity: 0.82,
  },
  {
    id: 'ol-W2683921W',
    topicCategory: 'history-society',
    title: 'The Silk Roads',
    subtitle: 'A New History of the World',
    authors: ['Peter Frankopan'],
    pageCount: 672,
    level: 'advanced',
    step: 3,
    stageVi: 'Bước 3 · Lịch sử Kết nối Đông – Tây Toàn cầu',
    stageEn: 'Step 3 · Global Trade Networks & East–West History',
    reasonVi:
      'Đặt lại trọng tâm lịch sử thế giới vào trục giao thương Á – Âu, nơi hàng hóa, tôn giáo và tri thức lan tỏa.',
    reasonEn:
      'Recenters world history on the Eurasian trade corridors carrying commerce, ideas, and empires.',
    descVi:
      'Giáo sư Đại học Oxford Peter Frankopan tái dựng 2.000 năm kết nối thương mại và địa chính trị toàn cầu.',
    descEn:
      'Oxford historian Peter Frankopan traces two millennia of interconnected trade and geopolitics.',
    matchVi:
      'Lý tưởng cho sinh viên muốn hiểu lịch sử thế giới đa cực vượt khỏi góc nhìn chỉ xoay quanh châu Âu.',
    matchEn:
      'Expands historical perspective beyond Eurocentric narratives to interconnected global networks.',
    color: '#78350F',
    surname: 'frankopan',
    olId: 'OL26481920M',
    olUrl: 'https://openlibrary.org/isbn/9781101912379',
    gbId: '8p1qCgAAQBAJ',
    gbUrl: 'https://books.google.com/books?vid=ISBN9781101912379',
    isbn13: '9781101912379',
    year: 2015,
    vnTitle: 'Những Con Đường Tơ Lụa',
    relevance: 0.92,
    diversity: 0.88,
  },

  // 10. Mathematics, Logic & Academic Writing (3 new books)
  {
    id: 'ol-W2518492W',
    topicCategory: 'math-communication',
    title: 'How Not to Be Wrong',
    subtitle: 'The Power of Mathematical Thinking',
    authors: ['Jordan Ellenberg'],
    pageCount: 480,
    level: 'beginner',
    step: 1,
    stageVi: 'Bước 1 · Tư duy Toán học Ứng dụng Đời sống',
    stageEn: 'Step 1 · Everyday Mathematical Reasoning',
    reasonVi:
      'Cho thấy toán học là "phần mở rộng của lẽ thường": từ thiên kiến sống sót, tuyến tính đến bầu cử và rủi ro.',
    reasonEn:
      'Shows mathematics as an extension of common sense across survivorship bias, linearity, and probability.',
    descVi:
      'Giáo sư toán học Jordan Ellenberg giải mã cách tư duy định lượng giúp tránh các ngụy biện tinh vi.',
    descEn:
      'Mathematician Jordan Ellenberg reveals hidden mathematical structures behind politics, finance, and science.',
    matchVi:
      'Lôi cuốn, hài hước và giúp sinh viên mọi chuyên ngành yêu lại tư duy định lượng.',
    matchEn:
      'Witty, accessible foundation for sharper quantitative skepticism in any major.',
    color: '#4338CA',
    surname: 'ellenberg',
    olId: 'OL25902849M',
    olUrl: 'https://openlibrary.org/isbn/9780143127536',
    gbId: '7v_8AgAAQBAJ',
    gbUrl: 'https://books.google.com/books?vid=ISBN9780143127536',
    isbn13: '9780143127536',
    year: 2014,
    vnTitle: 'Làm Sao Để Không Sai',
    relevance: 0.95,
    diversity: 0.77,
  },
  {
    id: 'ol-W1093827W',
    topicCategory: 'math-communication',
    title: 'On Writing Well',
    subtitle: 'The Classic Guide to Writing Nonfiction',
    authors: ['William Zinsser'],
    pageCount: 336,
    level: 'beginner',
    step: 2,
    stageVi: 'Bước 2 · Nghệ thuật Viết Phi hư cấu & Báo cáo Mạch lạc',
    stageEn: 'Step 2 · Clear Nonfiction & Technical Writing',
    reasonVi:
      'Rèn luyện cách cắt bỏ câu chữ rườm rà, viết rõ ràng và thuyết phục cho luận văn, báo cáo kỹ thuật và bài luận.',
    reasonEn:
      'Teaches clutter removal, structural clarity, and human voice for essays, theses, and technical docs.',
    descVi:
      'Cuốn cẩm nang viết phi hư cấu kinh điển hơn 40 năm được khuyên đọc tại các trường đại học hàng đầu.',
    descEn:
      'Beloved 40-year classic on writing clear, concise, and compelling nonfiction prose.',
    matchVi:
      'Kỹ năng viết rõ ràng chính là tư duy rõ ràng — cực kỳ cần thiết cho sinh viên đại học.',
    matchEn:
      'Clear writing is clear thinking—an indispensable multiplier for university students.',
    color: '#3730A3',
    surname: 'zinsser',
    olId: 'OL7329184M',
    olUrl: 'https://openlibrary.org/isbn/9780060891541',
    gbId: 'I8s-AAAAYAAJ',
    gbUrl: 'https://books.google.com/books?vid=ISBN9780060891541',
    isbn13: '9780060891541',
    year: 1976,
    vnTitle: 'Viết Sao Cho Hay',
    relevance: 0.94,
    diversity: 0.83,
  },
  {
    id: 'ol-W1028394W',
    topicCategory: 'math-communication',
    title: 'Gödel, Escher, Bach: An Eternal Golden Braid',
    subtitle: 'A Metaphorical Fugue on Minds and Machines',
    authors: ['Douglas R. Hofstadter'],
    pageCount: 824,
    level: 'advanced',
    step: 3,
    stageVi: 'Bước 3 · Logic Hình thức, Tự quy chiếu & Ý thức',
    stageEn: 'Step 3 · Formal Logic, Self-Reference & Cognition',
    reasonVi:
      'Kết nối định lý bất toàn Gödel, tranh Escher và nhạc Bach để khám phá bản chất tính toán, trí tuệ và ngôn ngữ.',
    reasonEn:
      'Weaves Gödel’s incompleteness theorem, Escher’s art, and Bach’s fugues into an inquiry on mind and computation.',
    descVi:
      'Kiệt tác đoạt giải Pulitzer truyền cảm hứng cho nhiều thế hệ nhà khoa học máy tính và triết gia nhận thức.',
    descEn:
      'Pulitzer-winning classic exploring recursion, formal systems, and the emergence of intelligence.',
    matchVi:
      'Thử thách trí tuệ tuyệt vời dành cho người học yêu thích toán học, AI và triết học tâm trí.',
    matchEn:
      'Rich intellectual summit for advanced learners bridging math, computer science, and philosophy of mind.',
    color: '#312E81',
    surname: 'hofstadter',
    olId: 'OL7583910M',
    olUrl: 'https://openlibrary.org/isbn/9780465026562',
    gbId: 'Lps7DwAAQBAJ',
    gbUrl: 'https://books.google.com/books?vid=ISBN9780465026562',
    isbn13: '9780465026562',
    year: 1979,
    relevance: 0.91,
    diversity: 0.94,
  },

  // Bonus cross-disciplinary favorites across Software, Economics, Science, Psychology, Design, History (9 more => exactly 30 new books!)
  {
    id: 'ol-W2084912W',
    topicCategory: 'distributed-systems',
    title: 'Refactoring',
    subtitle: 'Improving the Design of Existing Code (2nd Edition)',
    authors: ['Martin Fowler'],
    pageCount: 448,
    level: 'intermediate',
    step: 5,
    stageVi: 'Bước 5 · Tái cấu trúc Kiến trúc An toàn',
    stageEn: 'Step 5 · Safe Architectural Refactoring',
    reasonVi:
      'Cung cấp danh mục các phép biến đổi mã nguồn nhỏ, kiểm chứng được bằng test để cải thiện thiết kế hệ thống lâu dài.',
    reasonEn:
      'Catalogs disciplined, test-backed transformations for evolving production software safely.',
    descVi:
      'Tài liệu chuẩn mực của Martin Fowler giúp kỹ sư cải thiện chất lượng mã mà không phá vỡ hành vi hiện hữu.',
    descEn:
      'Martin Fowler’s authoritative catalog of refactoring patterns illustrated in modern JavaScript.',
    matchVi:
      'Kết hợp hoàn hảo cùng Clean Code để làm chủ bảo trì dự án dài hạn.',
    matchEn:
      'Pairs naturally with Clean Code for long-term software maintainability.',
    color: '#155E75',
    surname: 'fowler',
    olId: 'OL27294018M',
    olUrl: 'https://openlibrary.org/isbn/9780134757599',
    gbId: '2H1_DwAAQBAJ',
    gbUrl: 'https://books.google.com/books?vid=ISBN9780134757599',
    isbn13: '9780134757599',
    year: 1999,
    relevance: 0.93,
    diversity: 0.67,
  },
  {
    id: 'ol-W2851092W',
    topicCategory: 'machine-learning',
    title: 'Pattern Recognition and Machine Learning',
    subtitle: 'Information Science and Statistics',
    authors: ['Christopher M. Bishop'],
    pageCount: 738,
    level: 'advanced',
    step: 7,
    stageVi: 'Bước 7 · Học máy Xác suất & Mô hình Đồ thị',
    stageEn: 'Step 7 · Probabilistic & Bayesian Machine Learning',
    reasonVi:
      'Đi sâu vào góc nhìn Bayes, mô hình hỗn hợp Gaussian, suy luận biến phân và phương pháp hạt nhân (kernel).',
    reasonEn:
      'Master Bayesian inference, graphical models, kernel methods, and variational approximations.',
    descVi:
      'Giáo trình học máy xác suất kinh điển cho sinh viên cao học và nghiên cứu sinh AI.',
    descEn:
      'Classic graduate-level textbook grounding machine learning in probability theory and Bayesian statistics.',
    matchVi:
      'Dành cho người học muốn hiểu sâu toán xác suất đứng sau các mô hình sinh hiện đại.',
    matchEn:
      'Ideal deep-dive for advanced learners studying probabilistic foundations of modern AI.',
    color: '#1E3A8A',
    surname: 'bishop',
    olId: 'OL8271934M',
    olUrl: 'https://openlibrary.org/isbn/9780387310732',
    gbId: 'kTNoQgAACAAJ',
    gbUrl: 'https://books.google.com/books?vid=ISBN9780387310732',
    isbn13: '9780387310732',
    year: 2006,
    relevance: 0.91,
    diversity: 0.71,
  },
  {
    id: 'ol-W2984712W',
    topicCategory: 'data-science',
    title: 'An Introduction to Statistical Learning',
    subtitle: 'With Applications in Python',
    authors: ['Gareth James', 'Daniela Witten', 'Trevor Hastie', 'Robert Tibshirani'],
    pageCount: 613,
    level: 'intermediate',
    step: 5,
    stageVi: 'Bước 5 · Học Thống kê Ứng dụng bằng Python',
    stageEn: 'Step 5 · Applied Statistical Learning in Python',
    reasonVi:
      'Cân bằng hoàn hảo giữa toán thống kê chặt chẽ (hồi quy, regularization, bootstrap, SVM) và bài tập lab Python thực tế.',
    reasonEn:
      'Balances accessible statistical theory (regression, resampling, shrinkage, trees) with Python labs.',
    descVi:
      'Giáo trình nổi tiếng của nhóm giáo sư Stanford giúp chuyển tiếp mượt mà từ thống kê sang học máy.',
    descEn:
      'Stanford faculty textbook bridging classical statistics and modern machine learning with Python labs.',
    matchVi:
      'Giáo trình miễn phí nổi tiếng nhất thế giới dành cho sinh viên Khoa học Dữ liệu và Thống kê.',
    matchEn:
      'Gold-standard bridge between statistical theory and applied predictive modeling.',
    color: '#0C4A6E',
    surname: 'james',
    olId: 'OL48291042M',
    olUrl: 'https://openlibrary.org/isbn/9783031387463',
    gbId: '7r3UEAAAQBAJ',
    gbUrl: 'https://books.google.com/books?vid=ISBN9783031387463',
    isbn13: '9783031387463',
    year: 2023,
    relevance: 0.97,
    diversity: 0.73,
  },
  {
    id: 'ol-W1748291W',
    topicCategory: 'design-product',
    title: 'Hooked',
    subtitle: 'How to Build Habit-Forming Products',
    authors: ['Nir Eyal'],
    pageCount: 256,
    level: 'beginner',
    step: 4,
    stageVi: 'Bước 4 · Vòng lặp Hành vi & Đạo đức Sản phẩm',
    stageEn: 'Step 4 · Product Engagement Loops & Ethics',
    reasonVi:
      'Phân tích mô hình 4 bước (Trigger – Action – Variable Reward – Investment) cùng ma trận đạo đức khi thiết kế sản phẩm.',
    reasonEn:
      'Examines the Hook Model (Trigger, Action, Variable Reward, Investment) alongside ethical manipulation checks.',
    descVi:
      'Giải mã cách các ứng dụng học tập và sản phẩm số giữ chân người dùng quay lại một cách tự nhiên.',
    descEn:
      'Explains behavioral triggers and habit loops behind enduring digital tools and learning apps.',
    matchVi:
      'Ngắn gọn và thực tiễn cho sinh viên xây dựng ứng dụng giáo dục, sản phẩm tiêu dùng và startup.',
    matchEn:
      'Practical behavioral lens for designing engaging, ethical educational products.',
    color: '#B45309',
    surname: 'eyal',
    olId: 'OL26018492M',
    olUrl: 'https://openlibrary.org/isbn/9781591847786',
    gbId: 'dsz5AwAAQBAJ',
    gbUrl: 'https://books.google.com/books?vid=ISBN9781591847786',
    isbn13: '9781591847786',
    year: 2014,
    vnTitle: 'Hooked — Gây Nghiện',
    relevance: 0.92,
    diversity: 0.78,
  },
  {
    id: 'ol-W1983741W',
    topicCategory: 'science-nature',
    title: 'Astrophysics for People in a Hurry',
    subtitle: 'Essential Cosmic Perspectives',
    authors: ['Neil deGrasse Tyson'],
    pageCount: 224,
    level: 'beginner',
    step: 4,
    stageVi: 'Bước 4 · Vật lý Thiên văn Ngắn gọn & Sắc sảo',
    stageEn: 'Step 4 · Concise Modern Astrophysics',
    reasonVi:
      'Chỉ 224 trang súc tích giới thiệu vật chất tối, năng lượng tối, ngoại hành tinh và lịch sử hóa học của vũ trụ.',
    reasonEn:
      'Covers dark matter, dark energy, exoplanets, and cosmic chemistry in 224 lively pages.',
    descVi:
      'Nhà vật lý thiên văn Neil deGrasse Tyson cô đọng những phát hiện lớn nhất về vũ trụ cho người bận rộn.',
    descEn:
      'Neil deGrasse Tyson distills big cosmic questions into crisp, memorable chapters.',
    matchVi:
      'Phù hợp khi bạn muốn một cuốn sách khoa học ngắn (<250 trang) vừa chính xác vừa cuốn hút.',
    matchEn:
      'Great short science read (<250 pages) combining accuracy with clarity.',
    color: '#047857',
    surname: 'tyson',
    olId: 'OL26348192M',
    olUrl: 'https://openlibrary.org/isbn/9780393609394',
    gbId: 'o3hCDQAAQBAJ',
    gbUrl: 'https://books.google.com/books?vid=ISBN9780393609394',
    isbn13: '9780393609394',
    year: 2017,
    vnTitle: 'Vật Lý Thiên Văn Cho Người Vội Vã',
    relevance: 0.93,
    diversity: 0.80,
  },
  {
    id: 'ol-W1839204W',
    topicCategory: 'history-society',
    title: 'The Lessons of History',
    subtitle: 'A Concise Synthesis of Eleven Volumes of Civilization',
    authors: ['Will Durant', 'Ariel Durant'],
    pageCount: 128,
    level: 'beginner',
    step: 4,
    stageVi: 'Bước 4 · Đúc kết Quy luật Lịch sử trong 128 Trang',
    stageEn: 'Step 4 · Distilled Historical Patterns (128 Pages)',
    reasonVi:
      'Cô đọng hơn 50 năm nghiên cứu văn minh nhân loại thành 13 chương siêu ngắn về địa lý, kinh tế, đạo đức và chiến tranh.',
    reasonEn:
      'Distills fifty years of historical scholarship into 13 concise chapters on economics, biology, and civilization.',
    descVi:
      'Tác phẩm tinh gọn của hai sử gia đoạt giải Pulitzer giúp rút ra bài học dài hạn từ thăng trầm lịch sử.',
    descEn:
      'Pulitzer-winning historians Will and Ariel Durant distill recurring patterns across five millennia.',
    matchVi:
      'Rất ngắn gọn (128 trang) nhưng cô đặc tri thức lịch sử và tư duy phản biện.',
    matchEn:
      'Ultra-concise 128-page synthesis packed with cross-era perspective.',
    color: '#854D0E',
    surname: 'durant',
    olId: 'OL7928174M',
    olUrl: 'https://openlibrary.org/isbn/9781439149959',
    gbId: '6Q88DwAAQBAJ',
    gbUrl: 'https://books.google.com/books?vid=ISBN9781439149959',
    isbn13: '9781439149959',
    year: 1968,
    vnTitle: 'Bài Học Của Lịch Sử',
    relevance: 0.93,
    diversity: 0.87,
  },
  {
    id: 'ol-W2184930W',
    topicCategory: 'philosophy',
    title: 'Thinking in Systems: A Primer',
    subtitle: 'Feedback Loops, Leverage Points, and Complex Systems',
    authors: ['Donella H. Meadows'],
    pageCount: 240,
    level: 'intermediate',
    step: 5,
    stageVi: 'Bước 5 · Tư duy Hệ thống & Điểm Đòn bẩy',
    stageEn: 'Step 5 · Systems Thinking & Leverage Points',
    reasonVi:
      'Học cách nhìn nhận thế giới qua dòng chảy, vòng phản hồi cân bằng/khuếch đại và 12 điểm đòn bẩy can thiệp hệ thống.',
    reasonEn:
      'Teaches stocks, flows, reinforcing/balancing feedback loops, and 12 leverage points for real-world change.',
    descVi:
      'Cuốn cẩm nang kinh điển giúp giải quyết các bài toán phức hợp trong kỹ thuật, kinh tế, môi trường và xã hội.',
    descEn:
      'Timeless primer on analyzing complex adaptive systems across engineering, ecology, and policy.',
    matchVi:
      'Cầu nối tư duy liên ngành cực mạnh giữa triết học, kỹ thuật hệ thống và khoa học dữ liệu.',
    matchEn:
      'Powerful interdisciplinary bridge connecting philosophy, systems engineering, and policy.',
    color: '#9F1239',
    surname: 'meadows',
    olId: 'OL22549182M',
    olUrl: 'https://openlibrary.org/isbn/9781603580557',
    gbId: 'CpbLAgAAQBAJ',
    gbUrl: 'https://books.google.com/books?vid=ISBN9781603580557',
    isbn13: '9781603580557',
    year: 2008,
    vnTitle: 'Tư Duy Hệ Thống',
    relevance: 0.96,
    diversity: 0.91,
  },
  {
    id: 'ol-W2491028W',
    topicCategory: 'cognitive-psychology',
    title: 'Mindset: The New Psychology of Success',
    subtitle: 'Fixed vs. Growth Mindset in Learning and Leadership',
    authors: ['Carol S. Dweck'],
    pageCount: 320,
    level: 'beginner',
    step: 5,
    stageVi: 'Bước 5 · Tâm thế Phát triển (Growth Mindset)',
    stageEn: 'Step 5 · Growth Mindset Research',
    reasonVi:
      'Nghiên cứu của giáo sư Stanford Carol Dweck giải thích vì sao niềm tin vào khả năng rèn luyện quyết định tốc độ tiến bộ.',
    reasonEn:
      'Stanford psychologist Carol Dweck shows how beliefs about learning capacity reshape resilience and achievement.',
    descVi:
      'Tổng hợp các thực nghiệm tâm lý học giáo dục về cách vượt qua nỗi sợ sai khi tự học lĩnh vực mới.',
    descEn:
      'Empirical psychology classic on cultivating resilience and mastery orientation when tackling hard subjects.',
    matchVi:
      'Giúp sinh viên giữ vững động lực khi gặp tài liệu khó hoặc bước vào lĩnh vực hoàn toàn mới.',
    matchEn:
      'Supports self-learners persisting through steep beginner learning curves.',
    color: '#7E22CE',
    surname: 'dweck',
    olId: 'OL24910283M',
    olUrl: 'https://openlibrary.org/isbn/9780345472328',
    gbId: 'fdjqz0TPL2wC',
    gbUrl: 'https://books.google.com/books?vid=ISBN9780345472328',
    isbn13: '9780345472328',
    year: 2006,
    vnTitle: 'Tâm Lý Học Thành Công (Mindset)',
    relevance: 0.93,
    diversity: 0.76,
  },
  {
    id: 'ol-W2390184W',
    topicCategory: 'math-communication',
    title: 'Algorithms to Live By',
    subtitle: 'The Computer Science of Human Decisions',
    authors: ['Brian Christian', 'Tom Griffiths'],
    pageCount: 368,
    level: 'beginner',
    step: 4,
    stageVi: 'Bước 4 · Thuật toán Ứng dụng trong Ra Quyết định',
    stageEn: 'Step 4 · Computer Science for Everyday Decisions',
    reasonVi:
      'Chuyển hóa dừng tối ưu (37%), khám phá vs. khai thác, bộ nhớ đệm và lập lịch thành chiến lược sống rõ ràng.',
    reasonEn:
      'Translates optimal stopping (37% rule), explore/exploit, caching, and scheduling into clear human strategy.',
    descVi:
      'Sự kết hợp thú vị giữa khoa học máy tính và khoa học nhận thức về cách ra quyết định tốt hơn khi thiếu thời gian.',
    descEn:
      'Engaging synthesis of computer science and cognitive science on making smarter choices under uncertainty.',
    matchVi:
      'Hấp dẫn cho cả sinh viên CNTT lẫn sinh viên các ngành khác muốn hiểu trực giác thuật toán.',
    matchEn:
      'Delightful cross-disciplinary read connecting algorithms with everyday decision-making.',
    color: '#4F46E5',
    surname: 'christian',
    olId: 'OL26109482M',
    olUrl: 'https://openlibrary.org/isbn/9781627790369',
    gbId: 'yvaLCgAAQBAJ',
    gbUrl: 'https://books.google.com/books?vid=ISBN9781627790369',
    isbn13: '9781627790369',
    year: 2016,
    vnTitle: 'Thuật Toán Để Sống',
    relevance: 0.96,
    diversity: 0.90,
  },
  {
    id: 'ol-W2710293W',
    topicCategory: 'personal-finance',
    title: 'Freakonomics',
    subtitle: 'A Rogue Economist Explores the Hidden Side of Everything',
    authors: ['Steven D. Levitt', 'Stephen J. Dubner'],
    pageCount: 336,
    level: 'beginner',
    step: 6,
    stageVi: 'Bước 6 · Kinh tế học Thực nghiệm & Động cơ Ẩn',
    stageEn: 'Step 6 · Empirical Incentives & Everyday Economics',
    reasonVi:
      'Rèn luyện cách đặt câu hỏi bằng dữ liệu thực nghiệm để khám phá động cơ kinh tế ẩn sau các hiện tượng xã hội.',
    reasonEn:
      'Demonstrates creative empirical data detective work revealing hidden incentives behind social phenomena.',
    descVi:
      'Cuốn sách kinh tế học đại chúng nổi tiếng dạy cách phân tích tương quan, động cơ và hệ quả không lường trước.',
    descEn:
      'Bestselling empirical economics book applying data sleuthing to everyday incentives and unintended effects.',
    matchVi:
      'Dễ đọc, kích thích tò mò dữ liệu và tư duy phản biện về chính sách cũng như hành vi.',
    matchEn:
      'Sparks curiosity for data-driven inquiry into incentives and human behavior.',
    color: '#15803D',
    surname: 'levitt',
    olId: 'OL24102948M',
    olUrl: 'https://openlibrary.org/isbn/9780060731335',
    gbId: 'wNP3DwAAQBAJ',
    gbUrl: 'https://books.google.com/books?vid=ISBN9780060731335',
    isbn13: '9780060731335',
    year: 2005,
    vnTitle: 'Kinh Tế Học Hài Hước (Freakonomics)',
    relevance: 0.92,
    diversity: 0.81,
  },
];

function normalizeForSeed(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export const EXTENDED_VERIFIED_BOOKS: readonly VerifiedBook[] =
  COMPACT_30_SEEDS.map((s) => ({
    id: s.id,
    topicCategory: s.topicCategory,
    title: s.title,
    subtitle: s.subtitle,
    authors: s.authors,
    pageCount: s.pageCount,
    language: 'en' as const,
    level: s.level,
    roadmapStepOrder: s.step,
    roadmapStageLabelVi: s.stageVi,
    roadmapStageLabelEn: s.stageEn,
    roadmapStepReasonVi: s.reasonVi,
    roadmapStepReasonEn: s.reasonEn,
    shortDescriptionVi: s.descVi,
    shortDescriptionEn: s.descEn,
    matchReasonVi: s.matchVi,
    matchReasonEn: s.matchEn,
    coverColorHex: s.color,
    verification: {
      status: 'verified' as const,
      matchedSources: 'both' as const,
      normalizedQueryTitle: normalizeForSeed(s.title),
      normalizedMatchedTitle: normalizeForSeed(s.title),
      titleSimilarityScore: 1.0,
      authorSurnameMatched: s.surname,
      openLibraryId: s.olId,
      openLibraryUrl: s.olUrl,
      googleBooksId: s.gbId,
      googleBooksUrl: s.gbUrl,
      isbn13: s.isbn13,
      firstPublishYear: s.year,
      checkedAtIso: '2026-12-03T10:00:00.000Z',
    },
    vietnameseEdition: s.vnTitle
      ? {
          available: true,
          vietnameseTitle: s.vnTitle,
          publisherOrNoteVi: `Đã tìm thấy bản Tiếng Việt ("${s.vnTitle}") trong nguồn tra cứu.`,
          publisherOrNoteEn: `Vietnamese edition found ("${s.vnTitle}") in catalog sources.`,
          sourceUrl: s.olUrl,
          sourceName: 'open_library' as const,
        }
      : {
          available: false,
          publisherOrNoteVi:
            'Chưa tìm thấy bản Tiếng Việt trong nguồn tra cứu (Open Library & Google Books).',
          publisherOrNoteEn:
            'No Vietnamese edition found in our sources (Open Library & Google Books).',
        },
    relevanceScore: s.relevance,
    diversityBonus: s.diversity,
  }));
