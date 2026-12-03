import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Lightbulb,
  RotateCcw,
  RotateCw,
  Volume2,
  X,
} from 'lucide-react';
import type { VocabWord } from '../data/vocabulary';
import { isVietnameseMeaningMatch } from '../utils/checkMeaning';

export type CardStatus = 'known' | 'learning';
export type LanguageMode = 'en' | 'zh';

interface FlashcardViewProps {
  language: LanguageMode;
  cards: VocabWord[];
  totalDeckCount: number;
  currentIndex: number;
  isFlipped: boolean;
  justCheckedId: string | null;
  progressMap: Record<string, CardStatus>;
  speechSupported: boolean;
  onFlip: () => void;
  onPrev: () => void;
  onNext: () => void;
  onMarkStatus: (wordId: string, status: CardStatus) => void;
  onMarkKnownInPlace: (wordId: string) => void;
  onAdvanceAfterCheck: () => void;
  onSpeak: (text: string) => void;
  onShowAll: () => void;
  onGoNextDay?: () => void;
  knownCount: number;
}

type CheckFeedback =
  | { type: 'correct'; message: string }
  | { type: 'incorrect'; message: string }
  | { type: 'empty'; message: string };

export function FlashcardView({
  language,
  cards,
  totalDeckCount,
  currentIndex,
  isFlipped,
  justCheckedId,
  progressMap,
  speechSupported,
  onFlip,
  onPrev,
  onNext,
  onMarkStatus,
  onMarkKnownInPlace,
  onAdvanceAfterCheck,
  onSpeak,
  onShowAll,
  onGoNextDay,
  knownCount,
}: FlashcardViewProps) {
  const [answerInput, setAnswerInput] = useState('');
  const [feedback, setFeedback] = useState<CheckFeedback | null>(null);
  const [showHint, setShowHint] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const activeCard =
    cards.length > 0 ? cards[Math.min(currentIndex, cards.length - 1)] : null;
  const activeCardId = activeCard?.id ?? '';

  // Clear input, feedback, and hint whenever active card changes
  useEffect(() => {
    setAnswerInput('');
    setFeedback(null);
    setShowHint(false);
  }, [activeCardId]);

  if (!activeCard) {
    const allMastered = knownCount === totalDeckCount && totalDeckCount > 0;
    return (
      <div className="max-w-xl w-full mx-auto bg-white border border-slate-200 rounded-2xl p-8 sm:p-12 text-center shadow-sm">
        <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto mb-5">
          <Check className="w-6 h-6" />
        </div>
        <h2 className="text-xl sm:text-2xl font-semibold text-slate-900 mb-2">
          {allMastered
            ? 'Bạn đã thuộc toàn bộ 50 từ của chủ đề này'
            : 'Không có thẻ nào trong mục này'}
        </h2>
        <p className="text-sm sm:text-base text-slate-600 mb-7 max-w-md mx-auto">
          {allMastered
            ? 'Tuyệt vời! Bạn có thể xem lại toàn bộ 50 thẻ để củng cố trí nhớ hoặc chuyển sang chủ đề tiếp theo.'
            : 'Hãy chuyển sang tab Tất cả để tiếp tục ôn tập các thẻ còn lại trong chủ đề.'}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onShowAll}
            className="min-h-[44px] px-5 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
          >
            Xem tất cả ({totalDeckCount})
          </button>
          {allMastered && onGoNextDay && (
            <button
              type="button"
              onClick={onGoNextDay}
              className="min-h-[44px] px-5 py-2.5 text-sm font-medium text-white bg-sky-600 hover:bg-sky-700 rounded-xl transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
            >
              Học chủ đề tiếp theo
            </button>
          )}
        </div>
      </div>
    );
  }

  const card = activeCard;
  const currentStatus = progressMap[card.id];
  const isCheckedCorrect = justCheckedId === card.id;
  const displayIndex = String(
    Math.min(currentIndex, cards.length - 1) + 1
  ).padStart(2, '0');
  const displayTotal = String(cards.length).padStart(2, '0');

  const handleCheckSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isCheckedCorrect) {
      onAdvanceAfterCheck();
      return;
    }

    if (!answerInput.trim()) {
      setFeedback({
        type: 'empty',
        message: 'Vui lòng nhập nghĩa tiếng Việt trước khi kiểm tra.',
      });
      inputRef.current?.focus();
      return;
    }

    if (isVietnameseMeaningMatch(answerInput, card.meaning)) {
      onMarkKnownInPlace(card.id);
      setFeedback({
        type: 'correct',
        message: `Chính xác! "${card.meaning}" — Đã ghi vào Đã thuộc.`,
      });
    } else {
      setFeedback({
        type: 'incorrect',
        message:
          'Chưa đúng. Hãy thử nhập lại, nhấn Gợi ý, Lật thẻ hoặc chọn Chưa thuộc.',
      });
      inputRef.current?.focus();
    }
  };

  return (
    <div className="max-w-xl w-full mx-auto">
      {/* 3D Flip Card Stage */}
      <div className="perspective-1200">
        <div
          className={`relative w-full min-h-[310px] sm:min-h-[340px] preserve-3d flashcard-transition transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] rounded-2xl ${
            isFlipped ? 'rotate-y-180' : ''
          }`}
        >
          {/* Front Face: English Word */}
          <div className="absolute inset-0 backface-hidden bg-white border border-slate-200 rounded-2xl shadow-sm p-6 sm:p-8 flex flex-col">
            <div className="flex items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm text-slate-500 tabular-nums">
                <span>
                  Thẻ {displayIndex} / {displayTotal}
                </span>
                <span aria-hidden="true">·</span>
                <span>{card.partOfSpeech}</span>
                {currentStatus === 'known' && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                      <Check className="w-3.5 h-3.5" />
                      Đã thuộc
                    </span>
                  </>
                )}
                {currentStatus === 'learning' && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-amber-700 font-medium">
                      <RotateCcw className="w-3.5 h-3.5" />
                      Chưa thuộc
                    </span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {card.hint && (
                  <button
                    type="button"
                    onClick={() => setShowHint((prev) => !prev)}
                    aria-pressed={showHint}
                    aria-label={showHint ? 'Ẩn gợi ý từ vựng' : 'Xem gợi ý từ vựng'}
                    className={`min-h-[40px] px-3 py-1.5 inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
                      showHint
                        ? 'bg-amber-50 text-amber-800 border border-amber-200'
                        : 'text-slate-600 hover:text-amber-700 hover:bg-amber-50'
                    }`}
                  >
                    <Lightbulb className="w-4 h-4" />
                    <span>Gợi ý</span>
                  </button>
                )}

                {speechSupported && (
                  <button
                    type="button"
                    onClick={() => onSpeak(card.word)}
                    aria-label={`Nghe phát âm từ ${card.word}`}
                    className="min-h-[40px] px-3 py-1.5 inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-600 hover:text-sky-700 hover:bg-sky-50 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
                  >
                    <Volume2 className="w-4 h-4" />
                    <span>Nghe</span>
                  </button>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={onFlip}
              aria-label={`Thẻ từ ${card.word}, nhấn để lật xem nghĩa tiếng Việt`}
              className="flex-1 w-full flex flex-col items-center justify-between text-center cursor-pointer pt-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-600 rounded-xl"
            >
              <div className="my-auto py-3 max-w-md mx-auto">
                <h2
                  className={`font-bold tracking-tight text-slate-900 mb-3 break-words ${
                    language === 'zh'
                      ? 'font-zh text-5xl sm:text-6xl'
                      : 'text-4xl sm:text-5xl'
                  }`}
                >
                  {card.word}
                </h2>
                <p
                  className={`text-base sm:text-lg text-slate-500 ${
                    language === 'zh' ? 'font-medium' : 'font-mono-ipa'
                  }`}
                >
                  {card.phonetic}
                </p>
                {showHint && card.hint && (
                  <p className="mt-4 px-4 py-2.5 bg-amber-50/70 border border-amber-200/80 rounded-xl text-xs sm:text-sm text-amber-900 leading-relaxed">
                    Gợi ý: {card.hint}
                  </p>
                )}
              </div>

              <span className="text-xs sm:text-sm text-slate-400">
                Nhập nghĩa ở ô bên dưới · Nhấn Gợi ý nếu cần trợ giúp
              </span>
            </button>
          </div>

          {/* Back Face: Vietnamese Meaning & Example */}
          <div className="absolute inset-0 backface-hidden rotate-y-180 bg-white border border-slate-200 rounded-2xl shadow-sm p-6 sm:p-8 flex flex-col">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-500 min-w-0">
                <span
                  className={`font-semibold text-slate-900 truncate ${
                    language === 'zh' ? 'font-zh text-base' : ''
                  }`}
                >
                  {card.word}
                </span>
                <span aria-hidden="true">·</span>
                <span
                  className={`truncate ${
                    language === 'zh' ? '' : 'font-mono-ipa'
                  }`}
                >
                  {card.phonetic}
                </span>
              </div>

              {speechSupported && (
                <button
                  type="button"
                  onClick={() => onSpeak(card.exampleEn)}
                  aria-label={
                    language === 'zh'
                      ? 'Nghe câu ví dụ tiếng Trung'
                      : 'Nghe câu ví dụ tiếng Anh'
                  }
                  className="min-h-[40px] px-3 py-1.5 inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-600 hover:text-sky-700 hover:bg-sky-50 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
                >
                  <Volume2 className="w-4 h-4" />
                  <span>Nghe ví dụ</span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={onFlip}
              aria-label={`Nghĩa của từ ${card.word}: ${card.meaning}, nhấn để lật lại mặt trước`}
              className="flex-1 w-full flex flex-col justify-between text-left cursor-pointer pt-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-600 rounded-xl"
            >
              <div className="my-auto py-2">
                <p className="text-xs font-medium text-sky-700 mb-1.5">
                  {card.partOfSpeech}
                </p>
                <h3 className="text-2xl sm:text-3xl font-bold text-slate-900 leading-snug mb-5">
                  {card.meaning}
                </h3>

                <div className="pt-4 border-t border-slate-100 space-y-1.5">
                  <p
                    className={`text-sm sm:text-base font-medium text-slate-800 leading-relaxed ${
                      language === 'zh' ? 'font-zh' : ''
                    }`}
                  >
                    {card.exampleEn}
                  </p>
                  <p className="text-sm text-slate-500 leading-relaxed">
                    {card.exampleVi}
                  </p>
                </div>
              </div>

              <span className="w-full text-center text-xs sm:text-sm text-slate-400">
                Nhấn để lật lại mặt trước · Gõ nghĩa vào ô bên dưới để Kiểm tra
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Vietnamese Meaning Input & Check Form */}
      <form onSubmit={handleCheckSubmit} className="mt-4 space-y-3">
        <div>
          <label
            htmlFor="meaning-input"
            className="block text-xs sm:text-sm font-medium text-slate-700 mb-1.5"
          >
            Nghĩa tiếng Việt của từ &ldquo;{card.word}&rdquo;
          </label>
          <input
            ref={inputRef}
            id="meaning-input"
            type="text"
            value={answerInput}
            readOnly={isCheckedCorrect}
            onChange={(e) => {
              if (isCheckedCorrect) return;
              setAnswerInput(e.target.value);
              if (feedback) setFeedback(null);
            }}
            placeholder="Nhập nghĩa tiếng Việt rồi nhấn Kiểm tra..."
            autoComplete="off"
            className={`w-full min-h-[48px] px-4 py-3 text-sm sm:text-base border rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none transition-colors ${
              isCheckedCorrect || feedback?.type === 'correct'
                ? 'bg-emerald-50/40 border-emerald-500 ring-2 ring-emerald-500/20'
                : feedback?.type === 'incorrect'
                  ? 'bg-white border-rose-400 ring-2 ring-rose-400/20'
                  : feedback?.type === 'empty'
                    ? 'bg-white border-amber-400 ring-2 ring-amber-400/20'
                    : 'bg-white border-slate-300 focus:border-sky-600 focus:ring-2 focus:ring-sky-600/15'
            }`}
          />

          {feedback && (
            <p
              role="status"
              aria-live="polite"
              className={`mt-2 flex items-start gap-2 text-xs sm:text-sm font-medium ${
                feedback.type === 'correct'
                  ? 'text-emerald-700'
                  : feedback.type === 'incorrect'
                    ? 'text-rose-700'
                    : 'text-amber-700'
              }`}
            >
              {feedback.type === 'correct' ? (
                <Check className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span>{feedback.message}</span>
            </p>
          )}
        </div>

        {/* Primary Action Buttons: Chưa thuộc / Kiểm tra -> Câu tiếp theo */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onMarkStatus(card.id, 'learning')}
            className={`min-h-[48px] px-4 py-3 inline-flex items-center justify-center gap-2 text-sm sm:text-base font-semibold rounded-xl border transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600 ${
              currentStatus === 'learning'
                ? 'bg-amber-600 text-white border-amber-600 hover:bg-amber-700'
                : 'bg-white text-amber-800 border-amber-300 hover:bg-amber-50'
            }`}
          >
            <X className="w-4 h-4 shrink-0" />
            <span>Chưa thuộc</span>
          </button>

          {isCheckedCorrect ? (
            <button
              type="submit"
              className="min-h-[48px] px-4 py-3 inline-flex items-center justify-center gap-2 text-sm sm:text-base font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl border border-emerald-600 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
            >
              <span>Câu tiếp theo</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          ) : (
            <button
              type="submit"
              className="min-h-[48px] px-4 py-3 inline-flex items-center justify-center gap-2 text-sm sm:text-base font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-xl border border-sky-600 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
            >
              <Check className="w-4 h-4 shrink-0" />
              <span>Kiểm tra</span>
            </button>
          )}
        </div>
      </form>

      {/* Navigation & Flip Controls */}
      <div className="mt-3 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onPrev}
          disabled={cards.length <= 1}
          aria-label="Thẻ trước"
          className="min-h-[44px] px-4 py-2.5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none rounded-xl transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Trước</span>
        </button>

        <button
          type="button"
          onClick={onFlip}
          className="min-h-[44px] flex-1 max-w-[220px] px-5 py-2.5 inline-flex items-center justify-center gap-2 text-sm font-semibold text-slate-700 bg-slate-100 border border-slate-200 hover:bg-slate-200 rounded-xl transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
        >
          <RotateCw className="w-4 h-4" />
          <span>Lật thẻ</span>
        </button>

        <button
          type="button"
          onClick={onNext}
          disabled={cards.length <= 1}
          aria-label="Thẻ tiếp theo"
          className="min-h-[44px] px-4 py-2.5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none rounded-xl transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
        >
          <span>Sau</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Quiet Desktop Keyboard Hint */}
      <p className="hidden sm:block mt-5 text-center text-xs text-slate-400">
        Phím tắt: Enter để Kiểm tra / sang Câu tiếp theo · Space (ngoài ô nhập) để Lật thẻ
      </p>
    </div>
  );
}
