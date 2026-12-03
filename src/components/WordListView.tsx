import { useState } from 'react';
import { Check, RotateCcw, Search, Volume2, X } from 'lucide-react';
import type { VocabWord } from '../data/vocabulary';
import type { CardStatus, LanguageMode } from './FlashcardView';

interface WordListViewProps {
  language: LanguageMode;
  words: VocabWord[];
  progressMap: Record<string, CardStatus>;
  speechSupported: boolean;
  onSpeak: (text: string) => void;
  onMarkStatus: (wordId: string, status: CardStatus) => void;
  onStudyWord: (wordId: string) => void;
}

type ListFilter = 'all' | 'unseen' | 'learning' | 'known';

export function WordListView({
  language,
  words,
  progressMap,
  speechSupported,
  onSpeak,
  onMarkStatus,
  onStudyWord,
}: WordListViewProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<ListFilter>('all');

  const normalizedQuery = query.trim().toLowerCase();

  const filteredWords = words.filter((item) => {
    const status = progressMap[item.id];
    if (filter === 'known' && status !== 'known') return false;
    if (filter === 'learning' && status !== 'learning') return false;
    if (filter === 'unseen' && status !== undefined) return false;

    if (!normalizedQuery) return true;
    return (
      item.word.toLowerCase().includes(normalizedQuery) ||
      item.phonetic.toLowerCase().includes(normalizedQuery) ||
      item.meaning.toLowerCase().includes(normalizedQuery)
    );
  });

  const knownCount = words.filter((w) => progressMap[w.id] === 'known').length;
  const learningCount = words.filter((w) => progressMap[w.id] === 'learning').length;
  const unseenCount = words.length - knownCount - learningCount;

  return (
    <div className="max-w-4xl w-full mx-auto">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        {/* Search & Filter Header */}
        <div className="p-4 sm:p-6 border-b border-slate-200 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  language === 'zh'
                    ? 'Tìm chữ Hán, Pinyin hoặc nghĩa tiếng Việt...'
                    : 'Tìm từ tiếng Anh hoặc nghĩa tiếng Việt...'
                }
                aria-label="Tìm kiếm từ vựng"
                className="w-full min-h-[42px] pl-10 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto">
              {(
                [
                  { id: 'all', label: `Tất cả (${words.length})` },
                  { id: 'unseen', label: `Chưa học (${unseenCount})` },
                  { id: 'learning', label: `Chưa thuộc (${learningCount})` },
                  { id: 'known', label: `Đã thuộc (${knownCount})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`min-h-[34px] px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    filter === tab.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Word Rows */}
        {filteredWords.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Không tìm thấy từ vựng phù hợp với bộ lọc hiện tại.
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {filteredWords.map((item) => {
              const originalIndex = words.findIndex((w) => w.id === item.id) + 1;
              const status = progressMap[item.id];

              return (
                <li
                  key={item.id}
                  className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <span className="font-mono-ipa text-xs text-slate-400 tabular-nums pt-1 w-6 shrink-0">
                      {String(originalIndex).padStart(2, '0')}
                    </span>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                        <button
                          type="button"
                          onClick={() => onStudyWord(item.id)}
                          className={`font-semibold text-slate-900 hover:text-sky-700 transition-colors text-left ${
                            language === 'zh' ? 'font-zh text-lg' : 'text-base'
                          }`}
                        >
                          {item.word}
                        </button>
                        <span
                          className={`text-xs text-slate-500 ${
                            language === 'zh' ? '' : 'font-mono-ipa'
                          }`}
                        >
                          {item.phonetic}
                        </span>
                        <span className="text-xs text-slate-400">· {item.partOfSpeech}</span>
                      </div>
                      <p className="text-sm text-slate-700 mt-0.5">{item.meaning}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pl-9 sm:pl-0 shrink-0">
                    {speechSupported && (
                      <button
                        type="button"
                        onClick={() => onSpeak(item.word)}
                        aria-label={`Nghe phát âm ${item.word}`}
                        className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center text-slate-500 hover:text-sky-700 hover:bg-sky-50 rounded-lg transition-colors"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onMarkStatus(item.id, 'learning')}
                      aria-label={`Đánh dấu ${item.word} chưa thuộc`}
                      className={`min-h-[38px] px-3 py-1.5 inline-flex items-center gap-1 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                        status === 'learning'
                          ? 'bg-amber-600 text-white border-amber-600'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-amber-300 hover:text-amber-800'
                      }`}
                    >
                      {status === 'learning' ? (
                        <RotateCcw className="w-3.5 h-3.5" />
                      ) : (
                        <X className="w-3.5 h-3.5" />
                      )}
                      <span>Chưa thuộc</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onMarkStatus(item.id, 'known')}
                      aria-label={`Đánh dấu ${item.word} đã thuộc`}
                      className={`min-h-[38px] px-3 py-1.5 inline-flex items-center gap-1 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                        status === 'known'
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-300 hover:text-emerald-700'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Đã thuộc</span>
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
