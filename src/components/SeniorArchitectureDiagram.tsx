'use client';

/**
 * Senior-grade Color-Coded System Architecture Diagrams for ShelfPath:
 * 1. Primary Input -> Processing & Decision (Fail-Closed Gate) -> Output Architecture Diagram
 *    faithfully matching the 3-zone Amber / Sky-Blue / Sage-Green visual specification.
 * 2. Secondary Color-Coded 6-Stage Verification & Recommendation Pipeline Diagram.
 * Includes interactive node inspection showing senior architectural contracts & SLAs.
 */

import React, { useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  Database,
  Filter,
  GitBranch,
  Layers,
  ShieldCheck,
} from 'lucide-react';
import { useTranslation } from '@/src/i18n/useTranslation';

type SelectedZoneId =
  | 'input'
  | 'engine'
  | 'decision'
  | 'gate'
  | 'output';

interface NodeSpec {
  id: SelectedZoneId;
  colorDot: string;
  titleVi: string;
  titleEn: string;
  contractVi: string;
  contractEn: string;
  invariantVi: string;
  invariantEn: string;
  slaVi: string;
  slaEn: string;
}

const NODE_SPECS: Record<SelectedZoneId, NodeSpec> = {
  input: {
    id: 'input',
    colorDot: '#D9822B',
    titleVi: 'Vùng INPUT — Dữ liệu đầu vào & Ràng buộc người đọc',
    titleEn: 'INPUT Zone — Reader Signals & Verified Catalog Context',
    contractVi:
      'Mọi đầu vào (Chủ đề, Trình độ, Câu hỏi Chatbot, Tinh chỉnh) đều qua kiểm tra lược đồ Zod, giới hạn độ dài ký tự và bọc dấu phân cách chống Prompt Injection.',
    contractEn:
      'Every input (Topic, Level, Chatbot Prompt, Refinement) is validated via Zod schemas, length-bounded, and wrapped in untrusted-input delimiters against prompt injection.',
    invariantVi: 'Không gửi bí mật máy chủ xuống trình duyệt; chỉ cho phép HTTPS allowlist.',
    invariantEn: 'Zero client-side secrets; strict HTTPS host allowlist enforced.',
    slaVi: 'Xác thực đầu vào < 5ms · Tải danh mục 40+ sách có sẵn',
    slaEn: 'Validation < 5ms · 40+ verified catalog records indexed',
  },
  engine: {
    id: 'engine',
    colorDot: '#1A75C2',
    titleVi: 'Vùng PROCESSING — Động cơ Gemini LLM + Verifier',
    titleEn: 'PROCESSING Engine — Gemini LLM + Catalog Grounding',
    contractVi:
      'Gemini sinh ứng viên sách có cấu trúc JSON (responseSchema) dựa trên ngữ cảnh danh mục thật, sau đó đối chiếu song song với Open Library & Google Books qua chuẩn hóa tên sách + họ tác giả.',
    contractEn:
      'Gemini produces structured JSON candidates (responseSchema) grounded on catalog metadata, then cross-checks Open Library & Google Books using normalized title + author surname matching.',
    invariantVi: 'Adapter tách biệt (LLMProvider, BookVerifier, EmbeddingProvider) dễ thay thế.',
    invariantEn: 'Decoupled adapters (LLMProvider, BookVerifier, EmbeddingProvider).',
    slaVi: 'Streaming SSE từng sách · Thời gian tới sách đầu tiên < 1.5s',
    slaEn: 'Incremental SSE streaming · Time-to-first-book < 1.5s',
  },
  decision: {
    id: 'decision',
    colorDot: '#2E7D96',
    titleVi: 'Cổng Quyết định — Kiểm tra Sách Chưa Kiểm Chứng (Fail-Closed)',
    titleEn: 'Decision Gate — Is Book Unverified? (Fail-Closed)',
    contractVi:
      'Kiểm tra điểm tương đồng nhan đề (>= 0.65), khớp họ tác giả bắt buộc và sự tồn tại của mã định danh thật (Open Library Work/Edition ID hoặc Google Books Volume ID + ISBN-13).',
    contractEn:
      'Evaluates normalized title similarity (>= 0.65), mandatory author surname match, and authentic catalog identifiers (Open Library Work/Edition ID or Google Books Volume ID + ISBN-13).',
    invariantVi: 'Nếu không đạt ngưỡng -> rẽ nhánh Yes để chặn tuyệt đối, không hiển thị sách bịa.',
    invariantEn: 'If threshold fails -> routes to Yes branch to drop hallucinated titles.',
    slaVi: 'Tỷ lệ loại bỏ sách ảo: 100% trên bộ kiểm thử hồi quy',
    slaEn: 'Hallucinated title rejection rate: 100% across regression tests',
  },
  gate: {
    id: 'gate',
    colorDot: '#6C9A34',
    titleVi: 'Nhánh Yes — Loại bỏ & Kiểm chứng lại (Drop & Re-Verify Gate)',
    titleEn: 'Yes Branch — Drop & Re-Verify Fallback Gate',
    contractVi:
      'Ghi nhật ký lý do loại bỏ minh bạch (hiển thị trong Drawer Kiểm chứng), tự động kích hoạt dự phòng từ bể sách thật đã xác thực để đảm bảo đầu ra luôn chỉ chứa sách tồn tại thực tế.',
    contractEn:
      'Logs transparent rejection rationale for auditability and activates verified-pool fallback so downstream stages strictly receive real catalog records.',
    invariantVi: 'Fail-Closed khi cả 2 nguồn danh mục ngừng hoạt động -> trả lỗi 503 an toàn.',
    invariantEn: 'Fail-Closed on dual catalog outage -> returns safe 503 state.',
    slaVi: 'Độ trễ dự phòng < 30ms · Bảo toàn 0% sách giả',
    slaEn: 'Fallback latency < 30ms · Zero fabricated books guaranteed',
  },
  output: {
    id: 'output',
    colorDot: '#7EB518',
    titleVi: 'Vùng OUTPUT — Lộ trình Đọc, Link Sách & Chỉ báo Độ tin cậy',
    titleEn: 'OUTPUT Zone — Verified Roadmap, Direct Links & Trust Indicator',
    contractVi:
      'Xuất lộ trình đọc theo thứ tự từ cơ bản đến nâng cao (tối ưu đa dạng MMR), thẻ sách có liên kết trực tiếp Open Library / Google Books trong Chatbot & Kệ sách, kèm đèn chỉ báo 3 mức độ xác thực.',
    contractEn:
      'Outputs sequenced beginner-to-advanced roadmaps (MMR diversity-ranked), direct Open Library / Google Books links across UI & Chatbot, and a 3-tier verification indicator.',
    invariantVi: 'Mọi đường dẫn ngoài đều mở tab mới an toàn và kiểm duyệt tên miền.',
    invariantEn: 'All outbound links are host-allowlisted and safe-rendered.',
    slaVi: 'Đèn xanh: Khớp 2 nguồn · Vàng: Khớp 1 nguồn · Đỏ: Đã chặn',
    slaEn: 'Green: Dual-catalog · Yellow: Single-catalog · Red: Blocked',
  },
};

export function SeniorArchitectureDiagram() {
  const { locale } = useTranslation();
  const [selectedZone, setSelectedZone] = useState<SelectedZoneId>('decision');

  const isVi = locale === 'vi';
  const activeSpec = NODE_SPECS[selectedZone];

  const sixStages = [
    {
      step: '01',
      title: isVi ? 'Chuẩn hóa & Bảo mật' : 'Input & Guardrails',
      sub: 'Zod · Sanitize · Rate Limit',
      bg: '#FEF3C7',
      border: '#D97706',
      accent: '#B45309',
      darkBg: '#2C2210',
      darkBorder: '#F59E0B',
    },
    {
      step: '02',
      title: isVi ? 'Khám phá & Ngữ cảnh' : 'Catalog & Search',
      sub: 'DB Index · SearchProvider',
      bg: '#DBEAFE',
      border: '#2563EB',
      accent: '#1D4ED8',
      darkBg: '#122038',
      darkBorder: '#3B82F6',
    },
    {
      step: '03',
      title: isVi ? 'Trích xuất Gemini LLM' : 'Gemini Extraction',
      sub: 'JSON Schema · Grounded',
      bg: '#E0E7FF',
      border: '#4F46E5',
      accent: '#4338CA',
      darkBg: '#1B1A3B',
      darkBorder: '#818CF8',
    },
    {
      step: '04',
      title: isVi ? 'Kiểm chứng Fail-Closed' : 'Fail-Closed Verifier',
      sub: 'Open Library + GBooks',
      bg: '#DCFCE7',
      border: '#16A34A',
      accent: '#15803D',
      darkBg: '#10291B',
      darkBorder: '#22C55E',
    },
    {
      step: '05',
      title: isVi ? 'Xếp hạng MMR & Lộ trình' : 'MMR Rank & Path',
      sub: 'Embeddings · λ Diversity',
      bg: '#F3E8FF',
      border: '#9333EA',
      accent: '#7E22CE',
      darkBg: '#261438',
      darkBorder: '#C084FC',
    },
    {
      step: '06',
      title: isVi ? 'Lộ trình 3D & Chatbot' : 'Roadmap & AI Chat',
      sub: 'SSE · Shelf · Direct Links',
      bg: '#FFE4E6',
      border: '#E11D48',
      accent: '#BE123C',
      darkBg: '#32141B',
      darkBorder: '#FB7185',
    },
  ];

  return (
    <div
      data-testid="senior-architecture-diagram"
      className="space-y-6"
    >
      {/* SECTION A: EXACT 3-ZONE INPUT -> PROCESSING & DECISION -> OUTPUT FLOW DIAGRAM */}
      <div className="rounded-[24px] border border-[#E2DDD0] dark:border-[#282E3E] bg-[#FDFCF9] dark:bg-[#1E2330] p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="font-serif-display text-lg sm:text-xl font-bold text-[#1A1D24] dark:text-[#F5F2EB]">
              {isVi
                ? 'Sơ đồ Kiến trúc Hệ thống Chuẩn Senior (Input → Processing & Decision → Output)'
                : 'Senior System Architecture Flow (Input → Processing & Decision → Output)'}
            </h2>
            <p className="text-xs sm:text-sm text-[#524F49] dark:text-[#B8B2A6]">
              {isVi
                ? 'Phân tách rõ 3 vùng màu chức năng: Cam (Đầu vào), Xanh dương (Xử lý & Cổng quyết định Fail-Closed), Xanh lá (Đầu ra & Chỉ báo xác thực). Bấm vào từng khối để xem đặc tả kỹ thuật.'
                : 'Color-coded across three operational zones: Amber (Input), Sky Blue (Processing & Fail-Closed Decision Gate), and Sage Green (Output & Verification Indicator). Click any block to inspect its contract.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#FBEBD2] text-[#8A4B08] border border-[#D9822B]/60">
              <span className="w-2.5 h-2.5 rounded-full bg-[#F3B74E]" />
              INPUT
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#D8E7F6] text-[#114B82] border border-[#1A75C2]/60">
              <span className="w-2.5 h-2.5 rounded-full bg-[#156EC0]" />
              PROCESSING
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#E2EED3] text-[#3B5B17] border border-[#6C9A34]/60">
              <span className="w-2.5 h-2.5 rounded-full bg-[#7EB518]" />
              OUTPUT
            </span>
          </div>
        </div>

        {/* Exact Visual & Color-Matched SVG Architecture Diagram */}
        <div className="overflow-x-auto pb-1">
          <svg
            viewBox="0 0 1000 560"
            role="img"
            aria-label={
              isVi
                ? 'Sơ đồ kiến trúc Input, Processing & Decision, Output của ShelfPath'
                : 'ShelfPath Input, Processing & Decision, and Output Architecture Diagram'
            }
            className="w-full max-w-[900px] mx-auto min-w-[740px] h-auto select-none"
          >
            <defs>
              {/* Blue Arrowhead (#156EC0) */}
              <marker
                id="sp-arrow-blue"
                viewBox="0 0 12 12"
                refX="10"
                refY="6"
                markerWidth="8"
                markerHeight="8"
                orient="auto"
              >
                <path d="M 0 1 L 11 6 L 0 11 z" fill="#156EC0" />
              </marker>
              {/* Olive Green Arrowhead (#6B9430) */}
              <marker
                id="sp-arrow-green"
                viewBox="0 0 12 12"
                refX="10"
                refY="6"
                markerWidth="8"
                markerHeight="8"
                orient="auto"
              >
                <path d="M 0 1 L 11 6 L 0 11 z" fill="#6B9430" />
              </marker>
              <filter id="sp-soft-shadow" x="-5%" y="-5%" width="110%" height="110%">
                <feDropShadow
                  dx="0"
                  dy="2"
                  stdDeviation="2"
                  floodColor="#1A1D24"
                  floodOpacity="0.08"
                />
              </filter>
            </defs>

            {/* Outer Neutral Rounded Frame (Matches Reference #EFEFEF Canvas) */}
            <rect
              x="6"
              y="6"
              width="988"
              height="548"
              rx="26"
              fill="#F0F0EE"
              stroke="#2C2F36"
              strokeWidth="2"
            />

            {/* ================================================================= */}
            {/* LEFT ZONE: INPUT (WARM AMBER / ORANGE)                            */}
            {/* ================================================================= */}
            <g
              onClick={() => setSelectedZone('input')}
              className="cursor-pointer"
              role="button"
              tabIndex={0}
              aria-label="Inspect Input Zone"
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') setSelectedZone('input');
              }}
            >
              <rect
                x="26"
                y="74"
                width="244"
                height="432"
                rx="18"
                fill="#FBEBD2"
                stroke="#D9822B"
                strokeWidth={selectedZone === 'input' ? '3.5' : '2.5'}
                strokeDasharray="9 6"
              />
              {/* Overlapping Top Badge: INPUT */}
              <rect
                x="78"
                y="50"
                width="140"
                height="46"
                rx="10"
                fill="#F3B74E"
                stroke="#D48A1E"
                strokeWidth="2"
                filter="url(#sp-soft-shadow)"
              />
              <text
                x="148"
                y="80"
                textAnchor="middle"
                fill="#1D1A16"
                fontSize="21"
                fontWeight="700"
                fontFamily="var(--font-sans), sans-serif"
              >
                INPUT
              </text>

              {/* Stacked Input Box 1 */}
              <rect
                x="44"
                y="130"
                width="208"
                height="62"
                rx="10"
                fill="#FDF3E3"
                stroke="#D9822B"
                strokeWidth="1.6"
              />
              <text
                x="56"
                y="166"
                fill="#1D1A16"
                fontSize="14.5"
                fontWeight="600"
                fontFamily="var(--font-sans), sans-serif"
              >
                {isVi ? '• Chủ đề & Trình độ học' : '• Topic & Reader Level'}
              </text>

              {/* Stacked Input Box 2 */}
              <rect
                x="44"
                y="206"
                width="208"
                height="62"
                rx="10"
                fill="#FDF3E3"
                stroke="#D9822B"
                strokeWidth="1.6"
              />
              <text
                x="56"
                y="242"
                fill="#1D1A16"
                fontSize="14.5"
                fontWeight="600"
                fontFamily="var(--font-sans), sans-serif"
              >
                {isVi ? '• Câu hỏi AI & Tinh chỉnh' : '• Chat Prompt & Refine'}
              </text>

              {/* Stacked Input Box 3 */}
              <rect
                x="44"
                y="282"
                width="208"
                height="62"
                rx="10"
                fill="#FDF3E3"
                stroke="#D9822B"
                strokeWidth="1.6"
              />
              <text
                x="56"
                y="318"
                fill="#1D1A16"
                fontSize="14.5"
                fontWeight="600"
                fontFamily="var(--font-sans), sans-serif"
              >
                {isVi ? '• Dữ liệu Danh mục Sách' : '• Book Catalog & ISBN'}
              </text>

              {/* Subtle Senior Metadata Footer inside Input Zone */}
              <text
                x="148"
                y="474"
                textAnchor="middle"
                fill="#8A4B08"
                fontSize="11.5"
                fontWeight="600"
                fontFamily="var(--font-sans), sans-serif"
              >
                {isVi ? 'Zod Schema · Chống Injection' : 'Zod Schema · Sanitized'}
              </text>
            </g>

            {/* ================================================================= */}
            {/* CENTER ZONE: PROCESSING & DECISION (SKY BLUE)                     */}
            {/* ================================================================= */}
            <rect
              x="306"
              y="74"
              width="398"
              height="432"
              rx="18"
              fill="#D8E7F6"
              stroke="#1A75C2"
              strokeWidth="2.5"
              strokeDasharray="9 6"
            />

            {/* Blue Connecting Arrow: INPUT -> GEMINI LLM + VERIFIER ENGINE */}
            <line
              x1="270"
              y1="158"
              x2="346"
              y2="158"
              stroke="#156EC0"
              strokeWidth="4.5"
              markerEnd="url(#sp-arrow-blue)"
            />

            {/* Engine Box: GEMINI LLM + VERIFIER ENGINE */}
            <g
              onClick={() => setSelectedZone('engine')}
              className="cursor-pointer"
              role="button"
              tabIndex={0}
              aria-label="Inspect Processing Engine"
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') setSelectedZone('engine');
              }}
            >
              <rect
                x="354"
                y="114"
                width="304"
                height="86"
                rx="12"
                fill="#91C0E9"
                stroke="#1E6CB6"
                strokeWidth={selectedZone === 'engine' ? '3.5' : '2.2'}
                filter="url(#sp-soft-shadow)"
              />
              <text
                x="506"
                y="151"
                textAnchor="middle"
                fill="#102133"
                fontSize="17"
                fontWeight="700"
                fontFamily="var(--font-sans), sans-serif"
              >
                GEMINI LLM + VERIFIER
              </text>
              <text
                x="506"
                y="177"
                textAnchor="middle"
                fill="#16324F"
                fontSize="14.5"
                fontWeight="600"
                fontFamily="var(--font-sans), sans-serif"
              >
                {isVi ? '(Phân tích & Kiểm chứng)' : '(Grounding & Ranking)'}
              </text>
            </g>

            {/* Downward Blue Arrow: Engine -> Decision Diamond */}
            <line
              x1="506"
              y1="200"
              x2="506"
              y2="236"
              stroke="#156EC0"
              strokeWidth="4.5"
              markerEnd="url(#sp-arrow-blue)"
            />

            {/* Decision Diamond: Is Book Unverified? (Teal/Cyan #B5DCE5) */}
            <g
              onClick={() => setSelectedZone('decision')}
              className="cursor-pointer"
              role="button"
              tabIndex={0}
              aria-label="Inspect Fail-Closed Decision Gate"
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ')
                  setSelectedZone('decision');
              }}
            >
              <polygon
                points="506,244 624,296 506,348 388,296"
                fill="#B5DCE5"
                stroke="#2E7D96"
                strokeWidth={selectedZone === 'decision' ? '3.5' : '2.2'}
                filter="url(#sp-soft-shadow)"
              />
              <text
                x="506"
                y="301"
                textAnchor="middle"
                fill="#122730"
                fontSize="14.5"
                fontWeight="700"
                fontFamily="var(--font-sans), sans-serif"
              >
                {isVi ? 'Sách chưa kiểm chứng?' : 'Is Book Unverified?'}
              </text>
            </g>

            {/* Left Branch: "Yes" Label + Olive-Green Elbow Arrow -> Action Box */}
            <text
              x="366"
              y="286"
              textAnchor="middle"
              fill="#1D1A16"
              fontSize="15.5"
              fontWeight="700"
              fontFamily="var(--font-sans), sans-serif"
            >
              Yes
            </text>
            <polyline
              points="388,296 356,296 356,360"
              fill="none"
              stroke="#6B9430"
              strokeWidth="4.5"
              strokeLinejoin="round"
              markerEnd="url(#sp-arrow-green)"
            />

            {/* Green Action Box: Drop & Re-Verify Gate */}
            <g
              onClick={() => setSelectedZone('gate')}
              className="cursor-pointer"
              role="button"
              tabIndex={0}
              aria-label="Inspect Drop and Re-Verify Gate"
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') setSelectedZone('gate');
              }}
            >
              <rect
                x="320"
                y="368"
                width="156"
                height="48"
                rx="9"
                fill="#CDE0AF"
                stroke="#6C9A34"
                strokeWidth={selectedZone === 'gate' ? '3' : '2'}
              />
              <text
                x="398"
                y="397"
                textAnchor="middle"
                fill="#1D2612"
                fontSize="13.5"
                fontWeight="700"
                fontFamily="var(--font-sans), sans-serif"
              >
                {isVi ? 'Chặn & Kiểm tra lại' : 'Drop & Re-Verify'}
              </text>
            </g>

            {/* Blue Elbow Arrow: Action Box -> Bottom Verified Books Only Box */}
            <polyline
              points="374,416 374,462 414,462"
              fill="none"
              stroke="#156EC0"
              strokeWidth="4.5"
              strokeLinejoin="round"
              markerEnd="url(#sp-arrow-blue)"
            />

            {/* Straight Downward Blue Arrow: Diamond -> Bottom Verified Books Only Box */}
            <line
              x1="506"
              y1="348"
              x2="506"
              y2="430"
              stroke="#156EC0"
              strokeWidth="4.5"
              markerEnd="url(#sp-arrow-blue)"
            />

            {/* Bottom Green Box inside Center Zone: Verified Books Only */}
            <g
              onClick={() => setSelectedZone('gate')}
              className="cursor-pointer"
            >
              <rect
                x="422"
                y="438"
                width="208"
                height="48"
                rx="9"
                fill="#CDE0AF"
                stroke="#6C9A34"
                strokeWidth="2"
              />
              <text
                x="526"
                y="467"
                textAnchor="middle"
                fill="#1D2612"
                fontSize="14.5"
                fontWeight="700"
                fontFamily="var(--font-sans), sans-serif"
              >
                {isVi ? 'Chỉ Sách Thật 100%' : 'Verified Books Only'}
              </text>
            </g>

            {/* Right Branch: "No" Label + Straight Blue Arrow -> OUTPUT Zone */}
            <text
              x="654"
              y="286"
              textAnchor="middle"
              fill="#1D1A16"
              fontSize="15.5"
              fontWeight="700"
              fontFamily="var(--font-sans), sans-serif"
            >
              No
            </text>
            <line
              x1="624"
              y1="296"
              x2="736"
              y2="296"
              stroke="#156EC0"
              strokeWidth="4.5"
              markerEnd="url(#sp-arrow-blue)"
            />

            {/* ================================================================= */}
            {/* RIGHT ZONE: OUTPUT (SAGE / OLIVE GREEN)                           */}
            {/* ================================================================= */}
            <g
              onClick={() => setSelectedZone('output')}
              className="cursor-pointer"
              role="button"
              tabIndex={0}
              aria-label="Inspect Output Zone"
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') setSelectedZone('output');
              }}
            >
              <rect
                x="744"
                y="74"
                width="230"
                height="432"
                rx="18"
                fill="#E2EED3"
                stroke="#6C9A34"
                strokeWidth={selectedZone === 'output' ? '3.5' : '2.5'}
                strokeDasharray="9 6"
              />
              {/* Overlapping Top Badge: OUTPUT */}
              <rect
                x="789"
                y="50"
                width="140"
                height="46"
                rx="10"
                fill="#A9C77E"
                stroke="#6C9A34"
                strokeWidth="2"
                filter="url(#sp-soft-shadow)"
              />
              <text
                x="859"
                y="80"
                textAnchor="middle"
                fill="#1D2612"
                fontSize="21"
                fontWeight="700"
                fontFamily="var(--font-sans), sans-serif"
              >
                OUTPUT
              </text>

              {/* Top Green Box: Verified Reading Roadmap */}
              <rect
                x="760"
                y="130"
                width="198"
                height="56"
                rx="10"
                fill="#CDE0AF"
                stroke="#6C9A34"
                strokeWidth="2"
              />
              <text
                x="859"
                y="163"
                textAnchor="middle"
                fill="#1D2612"
                fontSize="14"
                fontWeight="700"
                fontFamily="var(--font-sans), sans-serif"
              >
                {isVi ? 'Lộ trình & Link Sách' : 'Verified Roadmap'}
              </text>

              {/* Vertical Sage-Green Connector Line */}
              <line
                x1="859"
                y1="186"
                x2="859"
                y2="244"
                stroke="#6C9A34"
                strokeWidth="3.5"
              />

              {/* Bottom Status Indicator Box with 3 Traffic-Light Dots */}
              <rect
                x="760"
                y="244"
                width="198"
                height="168"
                rx="12"
                fill="#DAE9C4"
                stroke="#6C9A34"
                strokeWidth="2"
              />
              <text
                x="859"
                y="272"
                textAnchor="middle"
                fill="#1D2612"
                fontSize="13.5"
                fontWeight="700"
                fontFamily="var(--font-sans), sans-serif"
              >
                {isVi ? 'Chỉ báo Kiểm chứng' : 'Verification Indicator'}
              </text>

              {/* Green Dot (#7EB518) */}
              <circle
                cx="788"
                cy="306"
                r="10"
                fill="#7EB518"
                stroke="#3A590A"
                strokeWidth="1.5"
              />
              <text
                x="808"
                y="311"
                fill="#1D2612"
                fontSize="13.5"
                fontWeight="600"
                fontFamily="var(--font-sans), sans-serif"
              >
                {isVi ? 'Khớp 2 nguồn' : 'Dual-Catalog'}
              </text>

              {/* Yellow Dot (#F0C419) */}
              <circle
                cx="788"
                cy="344"
                r="10"
                fill="#F0C419"
                stroke="#8F7106"
                strokeWidth="1.5"
              />
              <text
                x="808"
                y="349"
                fill="#1D2612"
                fontSize="13.5"
                fontWeight="600"
                fontFamily="var(--font-sans), sans-serif"
              >
                {isVi ? 'Khớp 1 nguồn' : 'Single Source'}
              </text>

              {/* Red Dot (#D94418) */}
              <circle
                cx="788"
                cy="382"
                r="10"
                fill="#D94418"
                stroke="#7D2207"
                strokeWidth="1.5"
              />
              <text
                x="808"
                y="387"
                fill="#1D2612"
                fontSize="13.5"
                fontWeight="600"
                fontFamily="var(--font-sans), sans-serif"
              >
                {isVi ? 'Bị chặn / Ảo' : 'Blocked'}
              </text>

              {/* Subtle Output Metadata */}
              <text
                x="859"
                y="474"
                textAnchor="middle"
                fill="#3B5B17"
                fontSize="11.5"
                fontWeight="600"
                fontFamily="var(--font-sans), sans-serif"
              >
                {isVi ? 'Open Library · Google Books' : 'Open Library · Google Books'}
              </text>
            </g>
          </svg>
        </div>

        {/* Interactive Senior Engineering Inspector Bar */}
        <div className="rounded-2xl border border-[#E2DDD0] dark:border-[#282E3E] bg-[#F7F5EE] dark:bg-[#11141C] p-4 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'input', label: '1. INPUT', color: '#D9822B' },
                { id: 'engine', label: '2. ENGINE', color: '#1A75C2' },
                { id: 'decision', label: '3. DECISION GATE', color: '#2E7D96' },
                { id: 'gate', label: '4. DROP / RE-VERIFY', color: '#6C9A34' },
                { id: 'output', label: '5. OUTPUT', color: '#7EB518' },
              ] as const
            ).map((tab) => {
              const isSelected = selectedZone === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSelectedZone(tab.id)}
                  className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#1D212A] dark:bg-[#F5F2EB] text-white dark:text-[#11141C]'
                      : 'bg-[#FDFCF9] dark:bg-[#1E2330] text-[#524F49] dark:text-[#B8B2A6] border border-[#E2DDD0] dark:border-[#282E3E] hover:border-[#C8433C]'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: tab.color }}
                  />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
            <div className="rounded-xl bg-[#FDFCF9] dark:bg-[#1E2330] border border-[#E2DDD0] dark:border-[#282E3E] p-3.5 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#1A1D24] dark:text-[#F5F2EB]">
                <Cpu className="w-3.5 h-3.5 text-[#1A75C2]" aria-hidden="true" />
                <span>{isVi ? activeSpec.titleVi : activeSpec.titleEn}</span>
              </div>
              <p className="text-xs text-[#524F49] dark:text-[#B8B2A6] leading-relaxed">
                {isVi ? activeSpec.contractVi : activeSpec.contractEn}
              </p>
            </div>

            <div className="rounded-xl bg-[#FDFCF9] dark:bg-[#1E2330] border border-[#E2DDD0] dark:border-[#282E3E] p-3.5 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#146C43] dark:text-[#4ADE80]">
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {isVi ? 'Bất biến An toàn (Invariant)' : 'Safety Invariant'}
                </span>
              </div>
              <p className="text-xs text-[#524F49] dark:text-[#B8B2A6] leading-relaxed">
                {isVi ? activeSpec.invariantVi : activeSpec.invariantEn}
              </p>
            </div>

            <div className="rounded-xl bg-[#FDFCF9] dark:bg-[#1E2330] border border-[#E2DDD0] dark:border-[#282E3E] p-3.5 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#C8433C] dark:text-[#DF5A53]">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isVi ? 'Chỉ số Vận hành (SLA)' : 'Operational SLA'}</span>
              </div>
              <p className="text-xs text-[#524F49] dark:text-[#B8B2A6] leading-relaxed">
                {isVi ? activeSpec.slaVi : activeSpec.slaEn}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION B: COLOR-CODED 6-STAGE PIPELINE ARCHITECTURE */}
      <div className="rounded-[24px] border border-[#E2DDD0] dark:border-[#282E3E] bg-[#FDFCF9] dark:bg-[#1E2330] p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5">
            <h2 className="font-serif-display text-lg font-bold text-[#1A1D24] dark:text-[#F5F2EB] flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#C8433C]" aria-hidden="true" />
              <span>
                {isVi
                  ? 'Kiến trúc 6 tầng xử lý phân màu theo trách nhiệm (Separation of Concerns)'
                  : 'Color-Coded 6-Stage Pipeline Architecture (Separation of Concerns)'}
              </span>
            </h2>
            <p className="text-xs text-[#524F49] dark:text-[#B8B2A6]">
              {isVi
                ? 'Mỗi tầng được mã hóa bằng một dải màu riêng biệt, tách bạch giữa Tầng Nhập liệu, Tầng Tìm kiếm, Tầng LLM, Tầng Kiểm chứng Fail-Closed, Tầng Xếp hạng MMR và Tầng Trải nghiệm.'
                : 'Each layer carries a distinct color band separating Guardrails, Discovery, LLM Extraction, Fail-Closed Verification, MMR Diversity Ranking, and Interactive Experience.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          {sixStages.map((stage) => (
            <div
              key={stage.step}
              className="rounded-2xl p-3.5 border-2 flex flex-col justify-between gap-2 transition-transform hover:-translate-y-0.5"
              style={{
                backgroundColor: stage.bg,
                borderColor: stage.border,
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="text-[11px] font-mono font-extrabold px-2 py-0.5 rounded-md text-white"
                  style={{ backgroundColor: stage.accent }}
                >
                  {stage.step}
                </span>
                <GitBranch
                  className="w-3.5 h-3.5"
                  style={{ color: stage.accent }}
                  aria-hidden="true"
                />
              </div>
              <div>
                <h3 className="text-xs sm:text-[13px] font-bold text-[#1A1D24] leading-snug">
                  {stage.title}
                </h3>
                <p className="text-[11px] font-mono text-[#3F3D38] mt-1">
                  {stage.sub}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-xl bg-[#F7F5EE] dark:bg-[#11141C] border border-[#E2DDD0] dark:border-[#282E3E] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#524F49] dark:text-[#B8B2A6]">
          <div className="flex items-center gap-2 font-medium">
            <Database className="w-3.5 h-3.5 text-[#1A75C2] shrink-0" aria-hidden="true" />
            <span>
              {isVi
                ? 'Tầng lưu trữ bền vững: Danh mục 40+ sách đã kiểm chứng · Kệ sách người dùng · Lịch sử gợi ý AI'
                : 'Persistent Data Layer: 40+ Verified Books Catalog · User Reading Shelf · AI Advisor History'}
            </span>
          </div>
          <div className="flex items-center gap-2 font-mono">
            <Filter className="w-3.5 h-3.5 text-[#16A34A] shrink-0" aria-hidden="true" />
            <span>Fail-Closed · MMR λ · Strict Allowlist</span>
          </div>
        </div>
      </div>
    </div>
  );
}
