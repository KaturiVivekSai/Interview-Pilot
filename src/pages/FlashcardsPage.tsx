import React, { useEffect, useMemo, useState } from 'react';
import {
  Layers,
  Plus,
  Loader2,
  AlertCircle,
  RotateCw,
  Trash2,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { useAuth } from '../contexts/AuthContext';
import { apiPostJson } from '../lib/api';
import {
  listFlashcards,
  saveFlashcard,
  updateFlashcardReview,
  deleteFlashcard,
} from '../lib/firebase';
import {
  TECHNICAL_TOPICS,
  type DifficultyLevel,
  type FlashcardConfidence,
  type FlashcardItem,
} from '../types';

interface GenerateFlashcardsResponse {
  cards: Array<{
    topic: string;
    front: string;
    back: string;
    difficulty: DifficultyLevel;
  }>;
}

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

export function FlashcardsPage() {
  const { user, profile, emailVerified } = useAuth();

  const [cards, setCards] = useState<FlashcardItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Study mode state
  const [filterMode, setFilterMode] = useState<'due' | 'all'>('due');
  const [topicFilter, setTopicFilter] = useState<string>('All');
  const [activeIndex, setActiveIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [ratingBusy, setRatingBusy] = useState(false);

  // Generator state
  const [showGenerator, setShowGenerator] = useState(false);
  const [genTopic, setGenTopic] = useState<string>('Data Structures & Algorithms');
  const [genDifficulty, setGenDifficulty] = useState<DifficultyLevel>('Intermediate');
  const [genCount, setGenCount] = useState(5);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!user) return;
      setLoading(true);
      setError('');
      try {
        const list = await listFlashcards(user.uid);
        if (!active) return;
        setCards(list);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load flashcards.');
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [user]);

  const nowMs = Date.now();
  const topics = useMemo(() => {
    const set = new Set<string>(cards.map((c) => c.topic));
    return ['All', ...Array.from(set).sort()];
  }, [cards]);

  const dueCount = useMemo(
    () => cards.filter((c) => c.nextReviewMs <= nowMs).length,
    [cards, nowMs]
  );
  const masteredCount = useMemo(
    () => cards.filter((c) => c.confidence === 'Mastered').length,
    [cards]
  );

  const studyQueue = useMemo(() => {
    return cards.filter((c) => {
      const matchesTopic = topicFilter === 'All' || c.topic === topicFilter;
      const matchesDue = filterMode === 'all' || c.nextReviewMs <= Date.now();
      return matchesTopic && matchesDue;
    });
  }, [cards, filterMode, topicFilter]);

  const currentCard = studyQueue.length > 0 ? studyQueue[activeIndex % studyQueue.length] : null;

  const handleRate = async (rating: Exclude<FlashcardConfidence, 'New'>) => {
    if (!user || !currentCard) return;
    setRatingBusy(true);
    setError('');

    const currentStreak = currentCard.streak || 0;
    let nextStreak = currentStreak;
    let intervalMs = DAY_MS;

    if (rating === 'Again') {
      nextStreak = 0;
      intervalMs = 10 * 60 * 1000;
    } else if (rating === 'Hard') {
      nextStreak = currentStreak;
      intervalMs = 12 * HOUR_MS;
    } else if (rating === 'Good') {
      nextStreak = currentStreak + 1;
      intervalMs = nextStreak === 1 ? DAY_MS : nextStreak === 2 ? 3 * DAY_MS : 7 * DAY_MS;
    } else {
      nextStreak = currentStreak + 2;
      intervalMs = 30 * DAY_MS;
    }

    const updates = {
      confidence: rating,
      reviewCount: (currentCard.reviewCount || 0) + 1,
      streak: nextStreak,
      nextReviewMs: Date.now() + intervalMs,
    };

    try {
      if (emailVerified && !currentCard.id.startsWith('local_')) {
        await updateFlashcardReview(user.uid, currentCard.id, updates);
      }
      setCards((prev) =>
        prev.map((c) => (c.id === currentCard.id ? { ...c, ...updates } : c))
      );
      setFlipped(false);
      setActiveIndex((prev) => (filterMode === 'due' ? prev : prev + 1));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save review rating.');
    } finally {
      setRatingBusy(false);
    }
  };

  const handleGenerateDeck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setGenerating(true);
    setError('');
    setNotice('');
    try {
      const res = await apiPostJson<GenerateFlashcardsResponse>('/api/flashcards/generate', {
        topic: genTopic,
        role: profile?.targetRole || 'Software Engineer',
        difficulty: genDifficulty,
        count: genCount,
      });

      const created: FlashcardItem[] = [];
      for (const item of res.cards) {
        const cardData = {
          topic: item.topic || genTopic,
          front: item.front,
          back: item.back,
          difficulty: item.difficulty || genDifficulty,
          confidence: 'New' as const,
          reviewCount: 0,
          streak: 0,
          nextReviewMs: Date.now(),
        };
        if (emailVerified) {
          created.push(await saveFlashcard(user.uid, cardData));
        } else {
          created.push({ ...cardData, id: `local_fc_${Date.now()}_${Math.random()}`, userId: user.uid });
        }
      }
      setCards((prev) => [...created, ...prev]);
      setNotice(`Generated and saved ${created.length} flashcards for ${genTopic}.`);
      setShowGenerator(false);
      setFilterMode('due');
      setTopicFilter('All');
      setActiveIndex(0);
      setFlipped(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate flashcards.');
    } finally {
      setGenerating(false);
    }
  };

  const handleDelete = async (cardId: string) => {
    if (!user) return;
    try {
      if (!cardId.startsWith('local_')) {
        await deleteFlashcard(user.uid, cardId);
      }
      setCards((prev) => prev.filter((c) => c.id !== cardId));
      setFlipped(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete flashcard.');
    }
  };

  return (
    <AppShell
      title="Spaced-Repetition Flashcards"
      breadcrumb="InterviewPilot AI / Recall Deck"
      primaryAction={
        <button
          type="button"
          onClick={() => setShowGenerator((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Generate Deck
        </button>
      }
    >
      {error && (
        <div className="mb-5 p-4 rounded-xl bg-red-50 border border-red-200 flex items-center gap-2.5 text-sm text-red-800">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="mb-5 p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2.5 text-sm text-emerald-800">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Deck Generator Panel */}
      {showGenerator && (
        <form
          onSubmit={handleGenerateDeck}
          className="mb-6 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center gap-2 text-slate-900">
            <Sparkles className="w-4 h-4 text-indigo-600" />
            <h2 className="font-display text-base font-semibold">Generate AI Recall Deck</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="fc-topic" className="block text-xs font-medium text-slate-700 mb-1.5">
                Topic
              </label>
              <select
                id="fc-topic"
                value={genTopic}
                onChange={(e) => setGenTopic(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {TECHNICAL_TOPICS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="fc-diff" className="block text-xs font-medium text-slate-700 mb-1.5">
                Difficulty
              </label>
              <select
                id="fc-diff"
                value={genDifficulty}
                onChange={(e) => setGenDifficulty(e.target.value as DifficultyLevel)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
            <div>
              <label htmlFor="fc-count" className="block text-xs font-medium text-slate-700 mb-1.5">
                Cards to Create
              </label>
              <select
                id="fc-count"
                value={genCount}
                onChange={(e) => setGenCount(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white font-mono"
              >
                <option value={3}>3 cards</option>
                <option value={5}>5 cards</option>
                <option value={8}>8 cards</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setShowGenerator(false)}
              className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={generating}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg disabled:opacity-60"
            >
              {generating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
              Create Flashcards
            </button>
          </div>
        </form>
      )}

      {/* Metrics Strip */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Total Cards</p>
          <p className="font-mono text-2xl sm:text-3xl font-semibold text-slate-900 tabular-nums mt-1">
            {cards.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Due for Review</p>
          <p className="font-mono text-2xl sm:text-3xl font-semibold text-indigo-700 tabular-nums mt-1">
            {dueCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Mastered</p>
          <p className="font-mono text-2xl sm:text-3xl font-semibold text-emerald-700 tabular-nums mt-1">
            {masteredCount}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="inline-flex bg-white border border-slate-200 rounded-lg p-1">
          <button
            type="button"
            onClick={() => {
              setFilterMode('due');
              setActiveIndex(0);
              setFlipped(false);
            }}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
              filterMode === 'due' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Due Now ({dueCount})
          </button>
          <button
            type="button"
            onClick={() => {
              setFilterMode('all');
              setActiveIndex(0);
              setFlipped(false);
            }}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
              filterMode === 'all' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All Cards ({cards.length})
          </button>
        </div>

        <select
          aria-label="Filter flashcards by topic"
          value={topicFilter}
          onChange={(e) => {
            setTopicFilter(e.target.value);
            setActiveIndex(0);
            setFlipped(false);
          }}
          className="px-3.5 py-2 text-xs font-medium border border-slate-200 rounded-lg bg-white text-slate-700"
        >
          {topics.map((t) => (
            <option key={t} value={t}>
              {t === 'All' ? 'All Topics' : t}
            </option>
          ))}
        </select>
      </div>

      {/* Study Deck Area */}
      {loading ? (
        <div className="h-72 bg-white border border-slate-200 rounded-2xl animate-pulse mb-8" />
      ) : currentCard ? (
        <div className="max-w-2xl mx-auto mb-10">
          <div
            role="button"
            tabIndex={0}
            aria-label="Flip flashcard"
            onClick={() => setFlipped((f) => !f)}
            onKeyDown={(e) => {
              if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                setFlipped((f) => !f);
              }
            }}
            className="perspective-1000 cursor-pointer select-none h-72 sm:h-80 w-full"
          >
            <div
              className={`relative w-full h-full transition-transform duration-500 preserve-3d ${
                flipped ? 'rotate-y-180' : ''
              }`}
            >
              {/* Front Face */}
              <div className="absolute inset-0 backface-hidden bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col justify-between shadow-sm">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-medium text-indigo-700">{currentCard.topic}</span>
                  <span>
                    {currentCard.difficulty} · {currentCard.confidence}
                  </span>
                </div>
                <p className="font-display text-lg sm:text-xl font-semibold text-slate-900 leading-snug text-center my-auto px-2">
                  {currentCard.front}
                </p>
                <div className="flex items-center justify-center gap-1.5 text-xs text-slate-400">
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>Tap card to reveal answer</span>
                </div>
              </div>

              {/* Back Face */}
              <div className="absolute inset-0 backface-hidden rotate-y-180 bg-indigo-50 border border-indigo-200 rounded-2xl p-6 sm:p-8 flex flex-col justify-between shadow-sm">
                <div className="flex items-center justify-between text-xs text-indigo-700">
                  <span className="font-semibold">Model Answer</span>
                  <span className="font-mono tabular-nums">Streak {currentCard.streak}</span>
                </div>
                <p className="text-sm sm:text-base text-slate-800 leading-relaxed my-auto overflow-y-auto px-1">
                  {currentCard.back}
                </p>
                <p className="text-xs text-center text-indigo-600">
                  Rate your recall below to schedule next review
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-4 gap-2 sm:gap-3">
            {(
              [
                { id: 'Again', label: 'Again', sub: '10m', cls: 'border-red-200 text-red-700 hover:bg-red-50' },
                { id: 'Hard', label: 'Hard', sub: '12h', cls: 'border-amber-200 text-amber-800 hover:bg-amber-50' },
                { id: 'Good', label: 'Good', sub: '1-7d', cls: 'border-indigo-200 text-indigo-700 hover:bg-indigo-50' },
                { id: 'Mastered', label: 'Mastered', sub: '30d', cls: 'border-emerald-200 text-emerald-700 hover:bg-emerald-50' },
              ] as const
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                disabled={ratingBusy || !flipped}
                onClick={() => handleRate(btn.id)}
                className={`py-2.5 px-2 rounded-xl border bg-white text-center transition-colors disabled:opacity-45 ${btn.cls}`}
              >
                <p className="text-xs sm:text-sm font-semibold">{btn.label}</p>
                <p className="font-mono text-[10px] sm:text-[11px] opacity-80">{btn.sub}</p>
              </button>
            ))}
          </div>
          <p className="text-center text-xs text-slate-500 mt-3 font-mono tabular-nums">
            Card {(activeIndex % studyQueue.length) + 1} of {studyQueue.length}
          </p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center mb-8">
          <Layers className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="font-display text-lg font-semibold text-slate-900 mb-1.5">
            {cards.length === 0 ? 'Your recall deck is empty' : 'All caught up on due reviews'}
          </h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto mb-5">
            {cards.length === 0
              ? 'Generate a focused topic deck above, or open any completed interview report and turn weak areas into flashcards.'
              : 'Switch to "All Cards" to browse your saved deck or generate new cards for another topic.'}
          </p>
          <button
            type="button"
            onClick={() => setShowGenerator(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
          >
            <Plus className="w-4 h-4" />
            Generate Flashcard Deck
          </button>
        </div>
      )}

      {/* Browsable Saved Card Table */}
      {cards.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold text-slate-900">
              All Saved Cards ({cards.length})
            </h3>
          </div>
          <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
            {cards.map((card) => (
              <div key={card.id} className="p-4 sm:px-5 flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-slate-500 mb-0.5">
                    {card.topic} · {card.difficulty} · {card.confidence}
                  </p>
                  <p className="text-sm font-medium text-slate-900 truncate">{card.front}</p>
                </div>
                <button
                  type="button"
                  aria-label="Delete flashcard"
                  onClick={() => handleDelete(card.id)}
                  className="p-1.5 text-slate-400 hover:text-red-600 rounded-md shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </AppShell>
  );
}
