import { useCallback, useEffect, useMemo, useState } from 'react';
import { RotateCcw, Shuffle } from 'lucide-react';
import {
  FlashcardView,
  type CardStatus,
  type LanguageMode,
} from './components/FlashcardView';
import { WordListView } from './components/WordListView';
import { CHINESE_VOCABULARY_BY_DAY } from './data/chineseVocabulary';
import { DAY_DECKS, VOCABULARY_BY_DAY, type VocabWord } from './data/vocabulary';

type ViewMode = 'study' | 'list';
type StudyFilter = 'all' | 'unseen' | 'learning' | 'known';

const STORAGE_KEY = 'daily-50-vocab-progress-v1';
const DAY_STORAGE_KEY = 'daily-50-vocab-selected-day-v1';
const LANG_STORAGE_KEY = 'daily-50-vocab-language-v1';

function loadSavedProgress(): Record<string, CardStatus> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return typeof parsed === 'object' && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

function loadSavedDay(): number {
  try {
    const raw = localStorage.getItem(DAY_STORAGE_KEY);
    const parsed = Number(raw);
    if (parsed >= 1 && parsed <= DAY_DECKS.length) return parsed;
    return 1;
  } catch {
    return 1;
  }
}

function loadSavedLanguage(): LanguageMode {
  try {
    const raw = localStorage.getItem(LANG_STORAGE_KEY);
    return raw === 'zh' ? 'zh' : 'en';
  } catch {
    return 'en';
  }
}

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function createInitialShuffledOrder(): Record<string, string[]> {
  const orderMap: Record<string, string[]> = {};
  for (const deck of DAY_DECKS) {
    const enWords = VOCABULARY_BY_DAY[deck.day] ?? [];
    orderMap[`en-${deck.day}`] = shuffleArray(enWords.map((w) => w.id));
    const zhWords = CHINESE_VOCABULARY_BY_DAY[deck.day] ?? [];
    orderMap[`zh-${deck.day}`] = shuffleArray(zhWords.map((w) => w.id));
  }
  return orderMap;
}

export default function App() {
  const [language, setLanguage] = useState<LanguageMode>(loadSavedLanguage);
  const [selectedDay, setSelectedDay] = useState<number>(loadSavedDay);
  const [viewMode, setViewMode] = useState<ViewMode>('study');
  const [studyFilter, setStudyFilter] = useState<StudyFilter>('all');
  const [progressMap, setProgressMap] = useState<Record<string, CardStatus>>(loadSavedProgress);
  const [shuffledOrderByDeck, setShuffledOrderByDeck] = useState<Record<string, string[]>>(
    createInitialShuffledOrder
  );
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [isFlipped, setIsFlipped] = useState<boolean>(false);
  const [confirmReset, setConfirmReset] = useState<boolean>(false);
  const [justCheckedId, setJustCheckedId] = useState<string | null>(null);

  const speechSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progressMap));
    } catch {
      // Ignore storage quota errors
    }
  }, [progressMap]);

  useEffect(() => {
    try {
      localStorage.setItem(DAY_STORAGE_KEY, String(selectedDay));
    } catch {
      // Ignore storage quota errors
    }
  }, [selectedDay]);

  useEffect(() => {
    try {
      localStorage.setItem(LANG_STORAGE_KEY, language);
    } catch {
      // Ignore storage quota errors
    }
  }, [language]);

  const activeVocabularyByDay =
    language === 'zh' ? CHINESE_VOCABULARY_BY_DAY : VOCABULARY_BY_DAY;
  const activeDeckKey = `${language}-${selectedDay}`;

  const currentDeckWords = useMemo(
    () => activeVocabularyByDay[selectedDay] ?? activeVocabularyByDay[1],
    [activeVocabularyByDay, selectedDay]
  );

  const orderedStudyWords = useMemo(() => {
    const order = shuffledOrderByDeck[activeDeckKey];
    if (!order || order.length !== currentDeckWords.length) {
      return currentDeckWords;
    }
    const byId = new Map(currentDeckWords.map((w) => [w.id, w]));
    return order
      .map((id) => byId.get(id))
      .filter((w): w is VocabWord => Boolean(w));
  }, [activeDeckKey, currentDeckWords, shuffledOrderByDeck]);

  const alphabeticalDeckWords = useMemo(
    () =>
      [...currentDeckWords].sort((a, b) =>
        language === 'zh'
          ? a.phonetic.localeCompare(b.phonetic)
          : a.word.localeCompare(b.word)
      ),
    [currentDeckWords, language]
  );

  const englishTotalKnown = useMemo(
    () =>
      Object.values(VOCABULARY_BY_DAY)
        .flat()
        .filter((w) => progressMap[w.id] === 'known').length,
    [progressMap]
  );

  const chineseTotalKnown = useMemo(
    () =>
      Object.values(CHINESE_VOCABULARY_BY_DAY)
        .flat()
        .filter((w) => progressMap[w.id] === 'known').length,
    [progressMap]
  );

  const currentDeckInfo = useMemo(
    () => DAY_DECKS.find((d) => d.day === selectedDay) ?? DAY_DECKS[0],
    [selectedDay]
  );

  const knownCount = useMemo(
    () => currentDeckWords.filter((w) => progressMap[w.id] === 'known').length,
    [currentDeckWords, progressMap]
  );

  const learningCount = useMemo(
    () => currentDeckWords.filter((w) => progressMap[w.id] === 'learning').length,
    [currentDeckWords, progressMap]
  );

  const unseenCount = currentDeckWords.length - knownCount - learningCount;
  const progressPercent = Math.round((knownCount / currentDeckWords.length) * 100);

  const filteredStudyCards = useMemo(() => {
    return orderedStudyWords.filter((word) => {
      if (word.id === justCheckedId) return true;
      const status = progressMap[word.id];
      if (studyFilter === 'known') return status === 'known';
      if (studyFilter === 'learning') return status === 'learning';
      if (studyFilter === 'unseen') return status === undefined;
      return true;
    });
  }, [justCheckedId, orderedStudyWords, progressMap, studyFilter]);

  const handleSelectLanguage = (nextLang: LanguageMode) => {
    if (nextLang === language) return;
    setLanguage(nextLang);
    setStudyFilter('all');
    setJustCheckedId(null);
    setCurrentIndex(0);
    setIsFlipped(false);
    setConfirmReset(false);
  };

  const handleSelectDay = (day: number) => {
    setSelectedDay(day);
    setStudyFilter('all');
    setJustCheckedId(null);
    setCurrentIndex(0);
    setIsFlipped(false);
    setConfirmReset(false);
  };

  const handleFilterChange = (nextFilter: StudyFilter) => {
    setStudyFilter(nextFilter);
    setJustCheckedId(null);
    setCurrentIndex(0);
    setIsFlipped(false);
  };

  const handleFlip = useCallback(() => {
    setIsFlipped((prev) => !prev);
  }, []);

  const handlePrev = useCallback(() => {
    if (filteredStudyCards.length <= 1) return;
    setJustCheckedId(null);
    setIsFlipped(false);
    setCurrentIndex((prev) =>
      prev <= 0 ? filteredStudyCards.length - 1 : prev - 1
    );
  }, [filteredStudyCards.length]);

  const handleNext = useCallback(() => {
    if (filteredStudyCards.length <= 1) return;
    setJustCheckedId(null);
    setIsFlipped(false);
    setCurrentIndex((prev) =>
      prev >= filteredStudyCards.length - 1 ? 0 : prev + 1
    );
  }, [filteredStudyCards.length]);

  const handleMarkKnownInPlace = useCallback((wordId: string) => {
    setProgressMap((prev) => ({
      ...prev,
      [wordId]: 'known',
    }));
    setJustCheckedId(wordId);
  }, []);

  const handleAdvanceAfterCheck = useCallback(() => {
    const wasCheckedId = justCheckedId;
    setJustCheckedId(null);
    setIsFlipped(false);

    if (studyFilter === 'unseen' || studyFilter === 'learning') {
      const remainingCount = Math.max(
        0,
        filteredStudyCards.filter((w) => w.id !== wasCheckedId).length
      );
      setCurrentIndex((prev) =>
        remainingCount === 0 ? 0 : Math.min(prev, remainingCount - 1)
      );
    } else if (filteredStudyCards.length > 1) {
      setCurrentIndex((prev) =>
        prev >= filteredStudyCards.length - 1 ? 0 : prev + 1
      );
    }
  }, [filteredStudyCards, justCheckedId, studyFilter]);

  const handleMarkStatus = useCallback(
    (wordId: string, status: CardStatus) => {
      setJustCheckedId(null);
      setProgressMap((prev) => ({
        ...prev,
        [wordId]: status,
      }));

      if (viewMode === 'study') {
        setIsFlipped(false);
        // When filtering by a subset that excludes the newly marked status, keep index clamped
        if (studyFilter === 'unseen' || (studyFilter === 'learning' && status === 'known') || (studyFilter === 'known' && status === 'learning')) {
          setCurrentIndex((prev) => {
            const remaining = Math.max(0, filteredStudyCards.length - 2);
            return Math.min(prev, remaining);
          });
        } else if (filteredStudyCards.length > 1) {
          setCurrentIndex((prev) =>
            prev >= filteredStudyCards.length - 1 ? 0 : prev + 1
          );
        }
      }
    },
    [filteredStudyCards.length, studyFilter, viewMode]
  );

  const handleSpeak = useCallback(
    (text: string) => {
      if (!speechSupported) return;
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = language === 'zh' ? 'zh-CN' : 'en-US';
        utterance.rate = language === 'zh' ? 0.88 : 0.92;
        window.speechSynthesis.speak(utterance);
      } catch {
        // Gracefully ignore speech errors
      }
    },
    [language, speechSupported]
  );

  const handleReshuffle = useCallback(() => {
    setShuffledOrderByDeck((prev) => ({
      ...prev,
      [activeDeckKey]: shuffleArray(currentDeckWords.map((w) => w.id)),
    }));
    setJustCheckedId(null);
    setCurrentIndex(0);
    setIsFlipped(false);
  }, [activeDeckKey, currentDeckWords]);

  const handleResetDay = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    setProgressMap((prev) => {
      const next = { ...prev };
      for (const w of currentDeckWords) {
        delete next[w.id];
      }
      return next;
    });
    setShuffledOrderByDeck((prev) => ({
      ...prev,
      [activeDeckKey]: shuffleArray(currentDeckWords.map((w) => w.id)),
    }));
    setJustCheckedId(null);
    setCurrentIndex(0);
    setIsFlipped(false);
    setStudyFilter('all');
    setConfirmReset(false);
  };

  const handleStudySpecificWord = (wordId: string) => {
    setStudyFilter('all');
    setJustCheckedId(null);
    const idx = orderedStudyWords.findIndex((w) => w.id === wordId);
    setCurrentIndex(idx >= 0 ? idx : 0);
    setIsFlipped(false);
    setViewMode('study');
  };

  // Keyboard shortcuts in study mode (disabled while typing inside input)
  useEffect(() => {
    if (viewMode !== 'study' || filteredStudyCards.length === 0) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        handleFlip();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [filteredStudyCards.length, handleFlip, handleNext, handlePrev, viewMode]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
      {/* Clean 3-Zone Top Navigation Bar */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3 sm:gap-8">
          {/* Zone 1: Wordmark */}
          <span className="text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            Mỗi ngày một từ mới
          </span>

          {/* Zone 2: Primary Navigation Links */}
          <nav className="flex items-center gap-4 sm:gap-6 text-xs sm:text-sm font-medium">
            <button
              type="button"
              onClick={() => setViewMode('study')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                viewMode === 'study'
                  ? 'text-slate-900 border-sky-600'
                  : 'text-slate-500 border-transparent hover:text-slate-900'
              }`}
            >
              Học thẻ
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                viewMode === 'list'
                  ? 'text-slate-900 border-sky-600'
                  : 'text-slate-500 border-transparent hover:text-slate-900'
              }`}
            >
              Danh sách từ
            </button>
          </nav>

          {/* Zone 3: Single Primary Utility Action */}
          <div className="flex items-center gap-2 shrink-0">
            {confirmReset ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleResetDay}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Xác nhận làm lại
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Hủy
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleResetDay}
                className="px-3.5 py-2 inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Làm lại</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-10">
        {/* Language Tabs + Topic Selector & Daily 50-Word Progress Header */}
        <section className="max-w-3xl mx-auto mb-7 space-y-5">
          {/* Language Tabs: Tiếng Anh | Tiếng Trung */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-200/70 rounded-xl max-w-md mx-auto">
            <button
              type="button"
              onClick={() => handleSelectLanguage('en')}
              className={`flex-1 min-h-[40px] px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap tabular-nums ${
                language === 'en'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tiếng Anh ({englishTotalKnown}/350)
            </button>
            <button
              type="button"
              onClick={() => handleSelectLanguage('zh')}
              className={`flex-1 min-h-[40px] px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap tabular-nums ${
                language === 'zh'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tiếng Trung ({chineseTotalKnown}/350)
            </button>
          </div>

          <div>
            <p className="text-xs font-medium text-slate-500 mb-2">
              Chọn chủ đề tập trung ({language === 'zh' ? 'Tiếng Trung' : 'Tiếng Anh'} · 50 từ / chủ đề)
            </p>
            <div className="flex flex-wrap gap-2">
              {DAY_DECKS.map((deck) => {
                const dayWords = activeVocabularyByDay[deck.day] ?? [];
                const dayDone = dayWords.filter(
                  (w) => progressMap[w.id] === 'known'
                ).length;
                const active = deck.day === selectedDay;
                return (
                  <button
                    key={deck.day}
                    type="button"
                    onClick={() => handleSelectDay(deck.day)}
                    className={`min-h-[40px] px-3.5 py-2 text-xs sm:text-sm font-medium rounded-xl border transition-colors whitespace-nowrap shrink-0 tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
                      active
                        ? 'bg-sky-600 text-white border-sky-600 shadow-sm'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:text-slate-900'
                    }`}
                  >
                    {deck.topic}{' '}
                    <span
                      className={active ? 'text-sky-100' : 'text-slate-400'}
                    >
                      ({dayDone}/50)
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="max-w-xl mx-auto space-y-4 pt-1">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                {language === 'zh' ? 'Tiếng Trung' : 'Tiếng Anh'} · {currentDeckInfo.topic}
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-slate-600">
                {currentDeckInfo.description}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-slate-500 tabular-nums">
                <span className="font-medium text-emerald-700">
                  Đã thuộc: {knownCount}/50
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-amber-700">
                  Chưa thuộc: {learningCount}
                </span>
                <span aria-hidden="true">·</span>
                <span>Chưa học: {unseenCount}</span>
              </div>
            </div>

            {/* Progress Bar */}
            <div
              className="w-full h-2 bg-slate-200 rounded-full overflow-hidden"
              aria-label={`Tiến độ hoàn thành ${progressPercent}%`}
            >
              <div
                className="h-full bg-emerald-600 transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            {/* Study Filter Segmented Bar & Shuffle Action */}
            {viewMode === 'study' && (
              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                <div className="flex-1 flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto">
                  {(
                    [
                      { id: 'all', label: `Tất cả (${currentDeckWords.length})` },
                      { id: 'unseen', label: `Chưa học (${unseenCount})` },
                      { id: 'learning', label: `Chưa thuộc (${learningCount})` },
                      { id: 'known', label: `Đã thuộc (${knownCount})` },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => handleFilterChange(tab.id)}
                      className={`flex-1 min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                        studyFilter === tab.id
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleReshuffle}
                  className="min-h-[42px] px-3.5 py-2 inline-flex items-center justify-center gap-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  <span>Trộn thẻ</span>
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Active View */}
        {viewMode === 'study' ? (
          <FlashcardView
            language={language}
            cards={filteredStudyCards}
            totalDeckCount={currentDeckWords.length}
            currentIndex={currentIndex}
            isFlipped={isFlipped}
            justCheckedId={justCheckedId}
            progressMap={progressMap}
            speechSupported={speechSupported}
            onFlip={handleFlip}
            onPrev={handlePrev}
            onNext={handleNext}
            onMarkStatus={handleMarkStatus}
            onMarkKnownInPlace={handleMarkKnownInPlace}
            onAdvanceAfterCheck={handleAdvanceAfterCheck}
            onSpeak={handleSpeak}
            onShowAll={() => handleFilterChange('all')}
            onGoNextDay={
              selectedDay < DAY_DECKS.length
                ? () => handleSelectDay(selectedDay + 1)
                : undefined
            }
            knownCount={knownCount}
          />
        ) : (
          <WordListView
            language={language}
            words={alphabeticalDeckWords}
            progressMap={progressMap}
            speechSupported={speechSupported}
            onSpeak={handleSpeak}
            onMarkStatus={handleMarkStatus}
            onStudyWord={handleStudySpecificWord}
          />
        )}
      </main>
    </div>
  );
}
