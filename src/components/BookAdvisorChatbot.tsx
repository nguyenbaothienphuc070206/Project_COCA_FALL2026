'use client';

/**
 * Interactive Gemini LLM Book Advisor Chatbot Drawer.
 * Suggests catalog-verified books with direct clickable links to inspect in-app
 * (TrustDrawer), save to shelf, and open verified Open Library / Google Books pages.
 */

import React, { useEffect, useRef, useState } from 'react';
import Markdown from 'react-markdown';
import {
  Bookmark,
  BookOpen,
  Check,
  ExternalLink,
  MessageSquare,
  Send,
  ShieldCheck,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  X,
} from 'lucide-react';
import { useTranslation } from '@/src/i18n/useTranslation';
import type { SuggestedBookLinkCard } from '@/src/lib/bookAdvisorLogic';
import type { VerifiedBook } from '@/src/types/book';

interface ChatTurn {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  queryContext?: string;
  suggestedBooks?: SuggestedBookLinkCard[];
  followUpPrompts?: string[];
  isError?: boolean;
}

interface BookAdvisorChatbotProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  catalogBooks: readonly VerifiedBook[];
  savedBookIds: ReadonlySet<string>;
  onInspectBook: (book: VerifiedBook) => void;
  onToggleSaveBook: (book: VerifiedBook) => void;
  getAuthToken?: () => Promise<string | null>;
  queuedPrompt?: string | null;
  onConsumeQueuedPrompt?: () => void;
}

const STARTER_PROMPTS = {
  vi: [
    'Gợi ý 3 sách nhập môn AI & Machine Learning có bản tiếng Việt',
    'Sách hay nhất về System Design & Clean Code cho lập trình viên',
    'Sách tâm lý học, tài chính cá nhân và triết học dễ đọc cho người mới',
    'Tư vấn lộ trình đọc sách UX Design và chiến lược sản phẩm',
  ],
  en: [
    'Suggest 3 verified books to start learning AI & Machine Learning',
    'Best books on System Design and Clean Software Architecture',
    'Beginner-friendly books on behavioral psychology and personal finance',
    'Recommend a reading order for UX Design and product strategy',
  ],
} as const;

export function BookAdvisorChatbot({
  isOpen,
  onOpenChange,
  catalogBooks,
  savedBookIds,
  onInspectBook,
  onToggleSaveBook,
  getAuthToken,
  queuedPrompt,
  onConsumeQueuedPrompt,
}: BookAdvisorChatbotProps) {
  const { locale } = useTranslation();
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [activeModelVersion, setActiveModelVersion] = useState<string>('v1.0-baseline');
  const [feedbackGiven, setFeedbackGiven] = useState<Record<string, 'helpful' | 'unhelpful'>>({});
  const [sessionKey] = useState(
    () => `sp_${Math.random().toString(36).slice(2, 10)}_${Date.now()}`,
  );
  const [messages, setMessages] = useState<ChatTurn[]>(() => [
    {
      id: 'welcome',
      role: 'assistant',
      content:
        locale === 'vi'
          ? 'Chào bạn! Mình là **Trợ lý AI gợi ý sách** của ShelfPath. Hãy cho mình biết chủ đề, trình độ hoặc mục tiêu học tập của bạn — mình sẽ đề xuất sách thật đã kiểm chứng kèm đường dẫn trực tiếp tới từng cuốn.'
          : 'Hello! I am ShelfPath’s **AI Book Advisor**. Tell me your topic, level, or learning goal and I will recommend catalog-verified books with direct links to each book.',
      followUpPrompts: [...STARTER_PROMPTS[locale]],
    },
  ]);

  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      window.setTimeout(() => inputRef.current?.focus(), 160);
    }
  }, [isOpen, messages.length]);

  const bookLookupMap = React.useMemo(
    () => new Map(catalogBooks.map((b) => [b.id, b])),
    [catalogBooks],
  );

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isSending) return;

    const userTurn: ChatTurn = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: trimmed,
    };

    const nextHistory = [...messages, userTurn]
      .filter((m) => m.id !== 'welcome' && !m.isError)
      .slice(-8)
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, userTurn]);
    setInput('');
    setIsSending(true);

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (getAuthToken) {
        const token = await getAuthToken();
        if (token) {
          headers.Authorization = `Bearer ${token}`;
        }
      }

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          message: trimmed,
          locale,
          sessionKey,
          history: nextHistory.slice(0, -1),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        const errText =
          locale === 'vi'
            ? data.error || 'Không thể kết nối tới Trợ lý AI lúc này.'
            : data.errorEn || data.error || 'Unable to reach AI Advisor right now.';
        setMessages((prev) => [
          ...prev,
          {
            id: `e_${Date.now()}`,
            role: 'assistant',
            content: errText,
            suggestedBooks: Array.isArray(data.suggestedBooks)
              ? data.suggestedBooks
              : undefined,
            isError: true,
          },
        ]);
        return;
      }

      if (typeof data.activeModelVersion === 'string') {
        setActiveModelVersion(data.activeModelVersion);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          content: data.reply,
          queryContext: trimmed,
          suggestedBooks: Array.isArray(data.suggestedBooks)
            ? data.suggestedBooks
            : [],
          followUpPrompts: Array.isArray(data.followUpPrompts)
            ? data.followUpPrompts
            : [],
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `net_${Date.now()}`,
          role: 'assistant',
          content:
            locale === 'vi'
              ? 'Lỗi kết nối mạng khi gọi Trợ lý AI. Vui lòng kiểm tra kết nối và thử lại.'
              : 'Network error contacting the AI Book Advisor. Please retry.',
          isError: true,
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  useEffect(() => {
    if (!isOpen || !queuedPrompt || isSending) return;
    const promptToSend = queuedPrompt;
    const timer = window.setTimeout(() => {
      onConsumeQueuedPrompt?.();
      void sendMessage(promptToSend);
    }, 0);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, queuedPrompt]);

  const sendBookFeedback = async (
    bookId: string,
    signalType: 'helpful' | 'unhelpful',
    queryText: string,
  ) => {
    setFeedbackGiven((prev) => ({ ...prev, [bookId]: signalType }));
    try {
      await fetch('/api/ai-studio/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionKey,
          bookId,
          queryText,
          signalType,
        }),
      });
    } catch {
      // Non-blocking feedback signal
    }
  };

  return (
    <>
      {/* Floating Launcher Button (bottom-right) */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => onOpenChange(true)}
          data-testid="open-book-advisor-btn"
          aria-label={
            locale === 'vi'
              ? 'Mở Trợ lý AI gợi ý sách'
              : 'Open AI Book Advisor Chatbot'
          }
          className="fixed bottom-20 md:bottom-6 right-5 z-40 min-h-[52px] px-5 py-3 rounded-full bg-[#C8433C] dark:bg-[#DF5A53] text-white shadow-[0_14px_34px_-8px_rgba(200,67,60,0.6)] hover:brightness-105 active:scale-[0.98] transition-all inline-flex items-center gap-2.5 cursor-pointer no-print"
        >
          <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="text-xs sm:text-sm font-bold whitespace-nowrap">
            {locale === 'vi' ? 'Trợ lý AI Gợi ý Sách' : 'AI Book Advisor'}
          </span>
        </button>
      )}

      {/* Docked Chat Panel */}
      {isOpen && (
        <aside
          role="dialog"
          aria-modal="false"
          aria-label={
            locale === 'vi'
              ? 'Trợ lý AI Gợi ý Sách Đã Kiểm Chứng'
              : 'Verified AI Book Advisor'
          }
          data-testid="book-advisor-drawer"
          className="fixed bottom-4 right-4 left-4 sm:left-auto sm:w-[440px] md:w-[470px] h-[min(78vh,680px)] z-50 rounded-[24px] border border-[#D8D1C2] dark:border-[#2E3648] bg-[#FDFCF9] dark:bg-[#151923] shadow-[0_28px_70px_-14px_rgba(20,18,16,0.38)] flex flex-col overflow-hidden no-print"
        >
          {/* Header */}
          <div className="px-5 py-4 border-b border-[#E2DDD0] dark:border-[#282E3E] bg-[#1D212A] dark:bg-[#0E1118] text-white flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-full bg-[#C8433C] flex items-center justify-center shrink-0">
                <MessageSquare className="w-4 h-4 text-white" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="font-serif-display text-sm sm:text-base font-bold leading-tight truncate">
                  {locale === 'vi'
                    ? 'Trợ lý AI Gợi ý Sách'
                    : 'AI Book Advisor'}
                </h2>
                <p className="text-[11px] text-white/75 flex items-center gap-1 truncate">
                  <ShieldCheck className="w-3 h-3 text-[#4ADE80] shrink-0" aria-hidden="true" />
                  <span>
                    {locale === 'vi'
                      ? `${catalogBooks.length} sách kiểm chứng · ${activeModelVersion}`
                      : `${catalogBooks.length} verified books · ${activeModelVersion}`}
                  </span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onOpenChange(false)}
              aria-label={locale === 'vi' ? 'Đóng trợ lý AI' : 'Close AI advisor'}
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4 text-white" aria-hidden="true" />
            </button>
          </div>

          {/* Messages Stream */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 bg-[#F7F5EE] dark:bg-[#11141C]">
            {messages.map((turn) => (
              <div
                key={turn.id}
                className={`flex flex-col gap-2.5 ${
                  turn.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[90%] rounded-2xl px-4 py-3 text-xs sm:text-[13px] leading-relaxed ${
                    turn.role === 'user'
                      ? 'bg-[#C8433C] dark:bg-[#DF5A53] text-white rounded-br-sm'
                      : turn.isError
                        ? 'bg-[#F9E2DF] dark:bg-[#2D1819] border border-[#C8433C]/40 text-[#1A1D24] dark:text-[#F5F2EB] rounded-bl-sm'
                        : 'bg-[#FDFCF9] dark:bg-[#1E2330] border border-[#E2DDD0] dark:border-[#282E3E] text-[#1A1D24] dark:text-[#F5F2EB] rounded-bl-sm'
                  }`}
                >
                  <div className="prose prose-xs dark:prose-invert max-w-none [&>p]:my-1 [&>ul]:my-1.5 [&>ol]:my-1.5 [&>ul]:pl-4 [&>ol]:pl-4">
                    <Markdown>{turn.content}</Markdown>
                  </div>
                </div>

                {/* Clickable Verified Book Cards with Direct Links */}
                {turn.suggestedBooks && turn.suggestedBooks.length > 0 && (
                  <div className="w-full space-y-2.5">
                    {turn.suggestedBooks.map((item) => {
                      const fullBook = bookLookupMap.get(item.id);
                      const isSaved = savedBookIds.has(item.id);
                      return (
                        <div
                          key={item.id}
                          data-testid={`advisor-book-card-${item.id}`}
                          className="rounded-2xl border border-[#E2DDD0] dark:border-[#282E3E] bg-[#FDFCF9] dark:bg-[#1E2330] p-3.5 space-y-2 shadow-xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() => {
                                  if (fullBook) onInspectBook(fullBook);
                                }}
                                className="text-left font-serif-display text-sm font-bold text-[#1A1D24] dark:text-[#F5F2EB] hover:text-[#C8433C] dark:hover:text-[#DF5A53] transition-colors cursor-pointer"
                              >
                                {item.title}
                              </button>
                              {item.vietnameseTitle && (
                                <p className="text-[11px] font-medium text-[#146C43] dark:text-[#4ADE80]">
                                  VN: {item.vietnameseTitle}
                                </p>
                              )}
                              <p className="text-[11px] text-[#6E6A61] dark:text-[#8E887C] mt-0.5">
                                {item.authors.join(', ')} · {item.pageCount}{' '}
                                {locale === 'vi' ? 'trang' : 'pages'}
                                {item.isbn13 ? ` · ISBN ${item.isbn13}` : ''}
                              </p>
                            </div>

                            {fullBook && (
                              <button
                                type="button"
                                onClick={() => onToggleSaveBook(fullBook)}
                                aria-label={
                                  isSaved
                                    ? locale === 'vi'
                                      ? 'Đã lưu vào kệ'
                                      : 'Saved to shelf'
                                    : locale === 'vi'
                                      ? 'Lưu vào kệ'
                                      : 'Save to shelf'
                                }
                                className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 transition-colors cursor-pointer ${
                                  isSaved
                                    ? 'bg-[#146C43] text-white'
                                    : 'bg-[#EFECE3] dark:bg-[#171B26] text-[#1A1D24] dark:text-[#F5F2EB] hover:border-[#C8433C]'
                                }`}
                              >
                                {isSaved ? (
                                  <Check className="w-3 h-3" aria-hidden="true" />
                                ) : (
                                  <Bookmark className="w-3 h-3" aria-hidden="true" />
                                )}
                                <span>
                                  {isSaved
                                    ? locale === 'vi'
                                      ? 'Đã lưu'
                                      : 'Saved'
                                    : locale === 'vi'
                                      ? 'Lưu'
                                      : 'Save'}
                                </span>
                              </button>
                            )}
                          </div>

                          <p className="text-[11px] text-[#524F49] dark:text-[#B8B2A6] line-clamp-2">
                            {locale === 'vi' ? item.whyVi : item.whyEn}
                          </p>

                          {/* Direct Clickable Book Links Row */}
                          <div className="pt-1 flex flex-wrap items-center gap-2 border-t border-[#EFECE3] dark:border-[#282E3E]">
                            {fullBook && (
                              <button
                                type="button"
                                onClick={() => onInspectBook(fullBook)}
                                className="min-h-[30px] px-2.5 py-1 rounded-lg bg-[#1D212A] dark:bg-[#F5F2EB] text-white dark:text-[#11141C] text-[11px] font-semibold inline-flex items-center gap-1 hover:opacity-90 cursor-pointer"
                              >
                                <BookOpen className="w-3 h-3" aria-hidden="true" />
                                <span>
                                  {locale === 'vi'
                                    ? 'Xem sách trong app'
                                    : 'Inspect in app'}
                                </span>
                              </button>
                            )}

                            <a
                              href={item.openLibraryUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="min-h-[30px] px-2.5 py-1 rounded-lg border border-[#D8D1C2] dark:border-[#2E3648] bg-[#F7F5EE] dark:bg-[#11141C] text-[11px] font-semibold text-[#1A1D24] dark:text-[#F5F2EB] hover:border-[#C8433C] inline-flex items-center gap-1 transition-colors"
                            >
                              <span>Open Library</span>
                              <ExternalLink className="w-3 h-3" aria-hidden="true" />
                            </a>

                            <a
                              href={item.googleBooksUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="min-h-[30px] px-2.5 py-1 rounded-lg border border-[#D8D1C2] dark:border-[#2E3648] bg-[#F7F5EE] dark:bg-[#11141C] text-[11px] font-semibold text-[#1A1D24] dark:text-[#F5F2EB] hover:border-[#C8433C] inline-flex items-center gap-1 transition-colors"
                            >
                              <span>Google Books</span>
                              <ExternalLink className="w-3 h-3" aria-hidden="true" />
                            </a>

                            <div className="ml-auto inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  void sendBookFeedback(
                                    item.id,
                                    'helpful',
                                    turn.queryContext ?? '',
                                  )
                                }
                                aria-label={
                                  locale === 'vi'
                                    ? `Đánh giá gợi ý ${item.title} hữu ích`
                                    : `Mark ${item.title} helpful`
                                }
                                className={`min-h-[28px] min-w-[28px] rounded-md border flex items-center justify-center transition-colors cursor-pointer ${
                                  feedbackGiven[item.id] === 'helpful'
                                    ? 'bg-[#146C43] border-[#146C43] text-white'
                                    : 'border-[#E2DDD0] dark:border-[#282E3E] text-[#6E6A61] hover:text-[#146C43]'
                                }`}
                              >
                                <ThumbsUp className="w-3 h-3" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  void sendBookFeedback(
                                    item.id,
                                    'unhelpful',
                                    turn.queryContext ?? '',
                                  )
                                }
                                aria-label={
                                  locale === 'vi'
                                    ? `Đánh giá gợi ý ${item.title} chưa phù hợp`
                                    : `Mark ${item.title} unhelpful`
                                }
                                className={`min-h-[28px] min-w-[28px] rounded-md border flex items-center justify-center transition-colors cursor-pointer ${
                                  feedbackGiven[item.id] === 'unhelpful'
                                    ? 'bg-[#C8433C] border-[#C8433C] text-white'
                                    : 'border-[#E2DDD0] dark:border-[#282E3E] text-[#6E6A61] hover:text-[#C8433C]'
                                }`}
                              >
                                <ThumbsDown className="w-3 h-3" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Quick Follow-Up Prompts */}
                {turn.followUpPrompts && turn.followUpPrompts.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 w-full">
                    {turn.followUpPrompts.map((promptText, idx) => (
                      <button
                        key={idx}
                        type="button"
                        disabled={isSending}
                        onClick={() => void sendMessage(promptText)}
                        className="text-left px-3 py-1.5 rounded-xl border border-[#E2DDD0] dark:border-[#282E3E] bg-[#FDFCF9] dark:bg-[#1E2330] hover:border-[#C8433C] text-[11px] font-medium text-[#524F49] dark:text-[#B8B2A6] hover:text-[#1A1D24] dark:hover:text-[#F5F2EB] transition-colors cursor-pointer"
                      >
                        {promptText}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {isSending && (
              <div className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-[#FDFCF9] dark:bg-[#1E2330] border border-[#E2DDD0] dark:border-[#282E3E] text-xs text-[#524F49] dark:text-[#B8B2A6]">
                <span className="w-2 h-2 rounded-full bg-[#C8433C] animate-pulse" />
                <span>
                  {locale === 'vi'
                    ? 'Đang phân tích & đối chiếu danh mục sách thật...'
                    : 'Matching verified catalog books...'}
                </span>
              </div>
            )}
            <div ref={scrollEndRef} />
          </div>

          {/* Composer Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="p-3 border-t border-[#E2DDD0] dark:border-[#282E3E] bg-[#FDFCF9] dark:bg-[#151923] flex items-center gap-2"
          >
            <label htmlFor="book-advisor-input" className="sr-only">
              {locale === 'vi'
                ? 'Hỏi Trợ lý AI gợi ý sách'
                : 'Ask AI Book Advisor'}
            </label>
            <input
              ref={inputRef}
              id="book-advisor-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={isSending}
              placeholder={
                locale === 'vi'
                  ? 'Ví dụ: Gợi ý sách học AI hoặc System Design...'
                  : 'e.g., Suggest beginner AI or System Design books...'
              }
              className="min-h-[42px] flex-1 px-3.5 py-2 rounded-xl bg-[#F7F5EE] dark:bg-[#11141C] border border-[#E2DDD0] dark:border-[#282E3E] focus:border-[#C8433C] text-xs sm:text-sm text-[#1A1D24] dark:text-[#F5F2EB] placeholder:text-[#6E6A61] dark:placeholder:text-[#8E887C] focus:outline-none"
            />
            <button
              type="submit"
              disabled={isSending || !input.trim()}
              aria-label={locale === 'vi' ? 'Gửi câu hỏi' : 'Send question'}
              className="min-h-[42px] min-w-[42px] px-3.5 rounded-xl bg-[#C8433C] dark:bg-[#DF5A53] text-white disabled:opacity-45 hover:brightness-105 transition-all flex items-center justify-center cursor-pointer shrink-0"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </aside>
      )}
    </>
  );
}
