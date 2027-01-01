import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  X as XIcon,
  Target,
  Layers,
  Sparkles,
  FileDown,
  Smartphone,
  ShieldCheck,
  Code2,
  Mic,
  Lightbulb,
  BookOpen,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  HERO_IMAGE_PATH,
  WORKSPACE_IMAGE_PATH,
  MULTIDEVICE_IMAGE_PATH,
  TECH_SESSION_IMAGE_PATH,
} from '../types';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { ThemeToggle } from '../components/ThemeToggle';

type PreviewTab = 'technical' | 'behavioral' | 'jd';
type HeroPersonaKey = 'bar-raiser' | 'startup-cto' | 'systems-architect';

const HERO_PERSONAS: Record<
  HeroPersonaKey,
  {
    label: string;
    role: string;
    duration: string;
    question: string;
    hintFramework: string;
    hintNote: string;
    scores: Array<{ label: string; value: number }>;
  }
> = {
  'bar-raiser': {
    label: 'Bar Raiser',
    role: 'Software Engineer · Mixed Round',
    duration: '45 min',
    question:
      'Walk me through a technical decision you championed that caused a regression in production. How did you own recovery and lock down the root cause?',
    hintFramework: 'Situation -> Ownership -> Recovery Action -> Preventive Safeguard',
    hintNote:
      'Lead with blast radius and rollback time, then specify the automated test or monitor you added.',
    scores: [
      { label: 'Ownership', value: 92 },
      { label: 'Clarity', value: 88 },
      { label: 'Depth', value: 85 },
    ],
  },
  'startup-cto': {
    label: 'Startup CTO',
    role: 'Full Stack Developer · JD Gap',
    duration: '30 min',
    question:
      'This role expects Redis caching and live multi-tab sync, which are missing from your resume. How would you stop stale state across two open browser tabs?',
    hintFramework: 'Bridge Gap -> Architecture -> Failure Mode -> Trade-off',
    hintNote:
      'Anchor on your existing REST/React knowledge and compare polling vs. pub/sub invalidation.',
    scores: [
      { label: 'Pragmatism', value: 90 },
      { label: 'Trade-offs', value: 86 },
      { label: 'Adaptability', value: 91 },
    ],
  },
  'systems-architect': {
    label: 'Systems Architect',
    role: 'Backend Developer · Technical',
    duration: '45 min',
    question:
      'Your PostgreSQL checkout query jumps from 80ms to 1.4s at peak traffic. Walk through how you pinpoint the bottleneck before scaling infrastructure.',
    hintFramework: 'Measure -> Isolate Lock/Query -> Index or Pool -> Idempotency',
    hintNote:
      'Call out EXPLAIN ANALYZE, PgBouncer pool saturation, and retry keys before proposing queues.',
    scores: [
      { label: 'Diagnostics', value: 89 },
      { label: 'Scale Design', value: 84 },
      { label: 'Precision', value: 87 },
    ],
  },
};

const PREVIEW_SCENARIOS: Record<
  PreviewTab,
  {
    label: string;
    persona: string;
    role: string;
    question: string;
    hintFramework: string;
    hintNote: string;
    scoreBreakdown: Array<{ axis: string; score: number }>;
    takeaway: string;
  }
> = {
  technical: {
    label: 'Technical',
    persona: 'Systems Architect',
    role: 'Backend Developer · Intermediate',
    question:
      'Your PostgreSQL checkout endpoint slows from 80ms to 1.4s during peak traffic. Walk through how you diagnose the bottleneck and scale it safely without losing transactions.',
    hintFramework: 'Measure -> Isolate Query/Lock -> Read/Write Split -> Idempotency',
    hintNote:
      'Mention EXPLAIN ANALYZE, connection pooling limits, and index selectivity before jumping to microservices.',
    scoreBreakdown: [
      { axis: 'Technical Depth', score: 88 },
      { axis: 'Problem Solving', score: 84 },
      { axis: 'Clarity & Structure', score: 91 },
    ],
    takeaway:
      'Strong diagnostic ordering. Add explicit notes on write-ahead lock contention and retry idempotency keys.',
  },
  behavioral: {
    label: 'HR STAR',
    persona: 'Bar Raiser',
    role: 'Software Engineer · Mixed Round',
    question:
      'Tell me about a time a technical decision you advocated for broke something in staging or production. How did you own the recovery and prevent a repeat?',
    hintFramework: 'Situation -> Task -> Action (Your Ownership) -> Measurable Result',
    hintNote:
      'Quantify blast radius, rollback timing, and the concrete CI/monitoring safeguard you shipped afterward.',
    scoreBreakdown: [
      { axis: 'Ownership Signal', score: 92 },
      { axis: 'STAR Framing', score: 87 },
      { axis: 'Role Relevance', score: 85 },
    ],
    takeaway:
      'Clear accountability without blaming teammates. Tighten the opening Situation context to under 25 seconds.',
  },
  jd: {
    label: 'JD Gap',
    persona: 'Startup CTO',
    role: 'Full Stack Developer · Role Match',
    question:
      'This role requires Redis caching and WebSocket state sync, which are not listed on your resume. How would you prevent stale UI state across two concurrent tabs?',
    hintFramework: 'Acknowledge Gap -> Map Adjacent Skill -> Concrete Design -> Trade-off',
    hintNote:
      'Connect your REST/React state experience to optimistic updates, version vectors, or pub/sub invalidation.',
    scoreBreakdown: [
      { axis: 'First-Principles Fit', score: 83 },
      { axis: 'Pragmatic Trade-offs', score: 89 },
      { axis: 'Communication', score: 86 },
    ],
    takeaway:
      'Effective bridging of adjacent fundamentals. Briefly mention cache invalidation TTL tradeoffs when concluding.',
  },
};

const COMPARISON_ROWS = [
  {
    feature: 'Resume + Job Description Gap Analysis',
    detail: 'Scores fit, flags missing keywords, and launches targeted drills',
  },
  {
    feature: 'Multiple Interviewer Personas',
    detail: 'Switch between Supportive, Bar Raiser, Startup CTO, and Systems Architect',
  },
  {
    feature: 'Live Whisper Hint Coach',
    detail: 'On-demand STAR & system framing cues without giving away the answer',
  },
  {
    feature: 'Auto-Generated SM-2 Flashcards',
    detail: 'Turns weak answers into spaced-repetition review decks automatically',
  },
  {
    feature: 'Integrated Coding & Big-O Review',
    detail: 'Run code scratchpads beside every technical prompt with complexity notes',
  },
  {
    feature: 'Offline-Capable Installable Web App',
    detail: 'Responsive desktop studio, tablet review, and mobile flashcard practice',
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Upload resume and target JD',
    body: 'Parse your skills, projects, and experience against real job postings to expose exact interview gaps.',
  },
  {
    step: '02',
    title: 'Run realistic pressure drills',
    body: 'Practice by text, voice, or live video with distinct interviewer personas and adaptive follow-up questions.',
  },
  {
    step: '03',
    title: 'Audit scored rubric signals',
    body: 'Inspect technical accuracy, communication clarity, STAR structure, and speaking pace after every session.',
  },
  {
    step: '04',
    title: 'Lock gaps with daily flashcards',
    body: 'Convert missed concepts straight into SM-2 spaced-repetition decks synced privately to your account.',
  },
];

export function LandingPage() {
  const { user, authReady } = useAuth();
  const [activePersona, setActivePersona] = useState<HeroPersonaKey>('bar-raiser');
  const [heroHintOpen, setHeroHintOpen] = useState(false);
  const [activePreview, setActivePreview] = useState<PreviewTab>('technical');
  const [previewHintOpen, setPreviewHintOpen] = useState(true);

  if (authReady && user) {
    return <Navigate to="/dashboard" replace />;
  }

  const heroScenario = HERO_PERSONAS[activePersona];
  const scenario = PREVIEW_SCENARIOS[activePreview];

  return (
    <div className="min-h-screen bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-200">
      {/* Clean White / Dark Sticky Top Bar */}
      <header className="sticky top-0 z-40 h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 transition-colors duration-200">
        <div className="max-w-7xl mx-auto h-full px-5 sm:px-8 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            InterviewPilot <span className="text-indigo-600 dark:text-indigo-400">AI</span>
          </Link>

          <nav
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300"
            aria-label="Primary Navigation"
          >
            <a href="#preview" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors whitespace-nowrap">
              Simulator
            </a>
            <a href="#capabilities" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors whitespace-nowrap">
              Capabilities
            </a>
            <a href="#compare" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors whitespace-nowrap">
              Compare
            </a>
            <a href="#multidevice" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors whitespace-nowrap">
              Devices
            </a>
          </nav>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <ThemeToggle variant="icon" />
            <Link
              to="/login"
              className="hidden sm:inline-block text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap px-2"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap"
            >
              Start Free
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Crisp White / Dark Mode Indigo Hero with Interactive Live Simulator */}
        <section className="bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-12 pb-12 lg:pt-16 lg:pb-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              <div className="lg:col-span-6 space-y-6">
                <p className="text-xs font-semibold tracking-widest uppercase text-indigo-600 dark:text-indigo-400">
                  Practice Smarter · Interview Better · Get Hired
                </p>

                <h1 className="font-display text-4xl sm:text-5xl lg:text-[54px] font-bold tracking-tight leading-[1.06] text-slate-900 dark:text-white">
                  Train against the interviewer who actually asks tough follow-ups.
                </h1>

                <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                  InterviewPilot AI parses your resume against real job descriptions, runs adaptive
                  technical and behavioral rounds by voice, video, or text, and converts weak
                  signals into daily flashcards.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm transition-colors"
                  >
                    Launch Free Workspace
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <PWAInstallButton variant="primary" />
                </div>

                <p className="text-xs text-slate-500 dark:text-slate-400 pt-1">
                  9 engineering roles · 4 interviewer personas · Private cloud-synced history
                </p>
              </div>

              {/* Right Column: Interactive Mini-Interview Simulator Above the Fold */}
              <div className="lg:col-span-6">
                <div className="bg-[#F8FAFC] dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-7 shadow-lg shadow-slate-200/60 dark:shadow-black/30">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                        Try a Live Prompt
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                        {heroScenario.role} · {heroScenario.duration}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setHeroHintOpen((open) => !open)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                        heroHintOpen
                          ? 'bg-amber-100 text-amber-900 border border-amber-300 dark:bg-amber-500/20 dark:text-amber-200 dark:border-amber-400/30'
                          : 'bg-white text-slate-700 hover:text-slate-900 border border-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <Lightbulb className="w-3.5 h-3.5" />
                      {heroHintOpen ? 'Hide Hint' : 'Whisper Hint'}
                    </button>
                  </div>

                  {/* Persona Selector */}
                  <div className="flex flex-wrap gap-2 mt-4">
                    {(Object.keys(HERO_PERSONAS) as HeroPersonaKey[]).map((key) => {
                      const active = activePersona === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setActivePersona(key)}
                          className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                            active
                              ? 'bg-indigo-600 text-white shadow-xs'
                              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700 dark:hover:bg-slate-700'
                          }`}
                        >
                          {HERO_PERSONAS[key].label}
                        </button>
                      );
                    })}
                  </div>

                  <p className="mt-5 text-[15px] sm:text-base font-medium leading-relaxed text-slate-900 dark:text-white">
                    “{heroScenario.question}”
                  </p>

                  {heroHintOpen && (
                    <div className="mt-4 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-400/25 p-3.5 space-y-1">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                        Answer Framework
                      </p>
                      <p className="text-xs font-mono text-amber-950 dark:text-amber-100">
                        {heroScenario.hintFramework}
                      </p>
                      <p className="text-xs text-amber-900/90 dark:text-slate-300 leading-relaxed pt-0.5">
                        {heroScenario.hintNote}
                      </p>
                    </div>
                  )}

                  {/* Dynamic Rubric Preview */}
                  <div className="grid grid-cols-3 gap-4 pt-5 mt-5 border-t border-slate-200 dark:border-slate-800">
                    {heroScenario.scores.map((metric) => (
                      <div key={metric.label} className="space-y-1.5">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {metric.label}
                          </span>
                          <span className="font-mono text-sm font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums">
                            {metric.value}
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full bg-indigo-600 dark:bg-indigo-400 rounded-full transition-all duration-300"
                            style={{ width: `${metric.value}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* 4-Column Metric Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8 mt-12 pt-8 border-t border-slate-200 dark:border-slate-800">
              <div>
                <p className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                  9 Roles
                </p>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                  Software, Java, Python, ML, Data, Full Stack
                </p>
              </div>
              <div>
                <p className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                  4 Personas
                </p>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                  Supportive, Bar Raiser, CTO, Architect
                </p>
              </div>
              <div>
                <p className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                  JD Matcher
                </p>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                  Resume fit scoring & keyword gap drills
                </p>
              </div>
              <div>
                <p className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                  SM-2 Decks
                </p>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                  Auto-generated spaced-repetition review
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Editorial Showcase Band */}
        <section id="preview" className="py-16 lg:py-24 bg-[#F8FAFC] dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-800">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
              <div className="lg:col-span-5 space-y-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
                  Interactive Round Preview
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white leading-[1.12]">
                  Every round adapts to what the role actually evaluates.
                </h2>
                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                  Switch between technical architecture, STAR behavioral ownership, and job
                  description gap questions to inspect how InterviewPilot guides your reasoning and
                  scores each answer.
                </p>

                <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
                  <img
                    src={HERO_IMAGE_PATH}
                    alt="Candidate practicing a live technical mock interview on a laptop in a quiet workspace"
                    className="w-full h-60 sm:h-64 object-cover object-center"
                    referrerPolicy="no-referrer"
                  />
                  <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                    <span>Adaptive text, voice, and camera modes</span>
                    <span className="font-mono font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums">
                      5-Axis Rubric
                    </span>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    {(Object.keys(PREVIEW_SCENARIOS) as PreviewTab[]).map((tab) => {
                      const active = activePreview === tab;
                      return (
                        <button
                          key={tab}
                          type="button"
                          onClick={() => setActivePreview(tab)}
                          className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                            active
                              ? 'bg-indigo-600 text-white'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                          }`}
                        >
                          {PREVIEW_SCENARIOS[tab].label}
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => setPreviewHintOpen((open) => !open)}
                    className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300 transition-colors cursor-pointer"
                  >
                    {previewHintOpen ? 'Hide Coaching Cue' : 'Show Coaching Cue'}
                  </button>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-slate-900 dark:text-white">{scenario.persona}</span>
                  <span aria-hidden="true">·</span>
                  <span>{scenario.role}</span>
                </div>

                <p className="mt-3 text-base sm:text-lg font-medium text-slate-900 dark:text-white leading-relaxed">
                  {scenario.question}
                </p>

                {previewHintOpen && (
                  <div className="mt-5 rounded-xl bg-amber-50 border border-amber-200 p-4 space-y-1.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-800">
                      Whisper Hint Coach
                    </p>
                    <p className="text-xs font-mono font-medium text-amber-950">
                      {scenario.hintFramework}
                    </p>
                    <p className="text-xs text-amber-900/90 leading-relaxed">{scenario.hintNote}</p>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6 pt-5 border-t border-slate-200 dark:border-slate-800">
                  {scenario.scoreBreakdown.map((item) => (
                    <div key={item.axis} className="space-y-1.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                          {item.axis}
                        </span>
                        <span className="font-mono text-sm font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                          {item.score}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-indigo-600 dark:bg-indigo-400 rounded-full transition-all duration-300"
                          style={{ width: `${item.score}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-5 rounded-xl bg-indigo-50/70 border border-indigo-100 px-4 py-3 text-xs text-indigo-950 leading-relaxed">
                  <span className="font-semibold">Evaluator note: </span>
                  {scenario.takeaway}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Asymmetric 12-Col Capabilities Bento Grid */}
        <section id="capabilities" className="py-16 lg:py-24 bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <div className="max-w-2xl mb-12">
              <p className="text-xs font-semibold uppercase tracking-widest text-indigo-600 dark:text-indigo-400 mb-2">
                Full Platform Capabilities
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
                Built for measurable readiness, not generic question lists.
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <article className="lg:col-span-7 bg-[#F8FAFC] dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-7 flex flex-col justify-between">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-5 border border-indigo-100 dark:border-indigo-500/25">
                    <Target className="w-5 h-5" />
                  </div>
                  <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                    JD Match & Targeted Interview Simulator
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mt-2 max-w-xl">
                    Paste any live job description alongside your parsed resume. InterviewPilot
                    calculates role alignment, highlights missing keywords, and launches a bespoke
                    mock round focused strictly on the requirements you need to defend.
                  </p>
                </div>
                <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 mt-6">
                  Keyword coverage · Gap prioritization · One-click round launch
                </p>
              </article>

              <article className="lg:col-span-5 bg-[#F8FAFC] dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-7 flex flex-col justify-between">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center mb-5 border border-purple-200">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                    Live Whisper Hints
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mt-2">
                    Stuck mid-answer? Request a real-time framework cue (STAR, trade-off checklist,
                    or scaling prompt) without revealing the final solution.
                  </p>
                </div>
                <p className="text-xs font-semibold text-purple-700 mt-6">
                  Structure cues · Zero answer spoilers
                </p>
              </article>

              <article className="lg:col-span-5 bg-[#F8FAFC] dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-7 flex flex-col justify-between">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center mb-5 border border-blue-200">
                    <Layers className="w-5 h-5" />
                  </div>
                  <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                    Spaced-Repetition Flashcards
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mt-2">
                    Convert weak interview topics directly into SM-2 flashcards. Track mastery
                    intervals from phone or desktop so missed concepts stick before interview day.
                  </p>
                </div>
                <p className="text-xs font-semibold text-blue-700 mt-6">
                  SM-2 scheduling · Mobile-ready review
                </p>
              </article>

              <article className="lg:col-span-7 bg-[#F8FAFC] dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-7 flex flex-col justify-between">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-5 border border-indigo-100 dark:border-indigo-500/25">
                    <Code2 className="w-5 h-5" />
                  </div>
                  <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                    Coding Scratchpad & Big-O Review
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mt-2 max-w-xl">
                    Draft algorithms, SQL queries, or architecture snippets right beside technical
                    prompts. Receive direct feedback on edge cases, readability, and time-space
                    complexity inside the evaluation report.
                  </p>
                </div>
                <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 mt-6">
                  Side-by-side editor · Complexity audit · Edge-case checks
                </p>
              </article>

              <article className="lg:col-span-6 bg-[#F8FAFC] dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-7 flex flex-col justify-between">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-5 border border-indigo-100 dark:border-indigo-500/25">
                    <Mic className="w-5 h-5" />
                  </div>
                  <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                    Voice, Camera & Speaking Telemetry
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mt-2">
                    Test mic levels and camera framing before entering the room. Track speaking
                    rate, filler-word frequency, and concise answer pacing in voice and video runs.
                  </p>
                </div>
                <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 mt-6">
                  Pre-flight device check · Pace & filler metrics
                </p>
              </article>

              <article className="lg:col-span-6 bg-[#F8FAFC] dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-7 flex flex-col justify-between">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center mb-5 border border-purple-200">
                    <FileDown className="w-5 h-5" />
                  </div>
                  <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                    Offer-Readiness Reports & Private Storage
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mt-2">
                    Export complete interview evaluations, transcripts, and improvement roadmaps as
                    printable PDF or structured JSON. Every record stays scoped privately to your
                    authenticated account.
                  </p>
                </div>
                <p className="text-xs font-semibold text-purple-700 mt-6">
                  PDF & JSON export · Per-user cloud security
                </p>
              </article>
            </div>
          </div>
        </section>

        {/* Closed-Loop Learning Workflow Band */}
        <section className="py-16 lg:py-24 bg-[#F8FAFC] dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-800">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              <div className="lg:col-span-6">
                <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
                  <img
                    src={TECH_SESSION_IMAGE_PATH}
                    alt="Software engineer reviewing code and structured interview evaluation metrics"
                    className="w-full h-80 sm:h-96 object-cover object-center"
                    referrerPolicy="no-referrer"
                  />
                </div>
              </div>

              <div className="lg:col-span-6 space-y-6">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-indigo-600 dark:text-indigo-400 mb-2">
                    Closed-Loop Workflow
                  </p>
                  <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white leading-[1.12]">
                    Every mistake becomes tomorrow’s practice plan.
                  </h2>
                </div>

                <div className="divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
                  {WORKFLOW_STEPS.map((item) => (
                    <div key={item.step} className="py-4 flex items-start gap-4">
                      <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400 pt-1 tabular-nums shrink-0">
                        {item.step}
                      </span>
                      <div>
                        <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
                          {item.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed mt-0.5">
                          {item.body}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Comparison Table Band */}
        <section id="compare" className="py-16 lg:py-24 bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
          <div className="max-w-5xl mx-auto px-5 sm:px-8">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <p className="text-xs font-semibold uppercase tracking-widest text-indigo-600 dark:text-indigo-400 mb-2">
                Why Candidates Switch
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
                Standard Mock Apps vs. InterviewPilot AI
              </h2>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 text-xs uppercase tracking-wider border-b border-slate-200 dark:border-slate-700">
                      <th className="py-4 px-5 sm:px-6 font-semibold">Capability</th>
                      <th className="py-4 px-4 font-semibold text-center whitespace-nowrap">
                        Standard Apps
                      </th>
                      <th className="py-4 px-5 font-semibold text-center text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                        InterviewPilot AI
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                    {COMPARISON_ROWS.map((row) => (
                      <tr key={row.feature} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="py-4 px-5 sm:px-6">
                          <p className="font-semibold text-slate-900 dark:text-white">{row.feature}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{row.detail}</p>
                        </td>
                        <td className="py-4 px-4 text-center">
                          <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400">
                            <XIcon className="w-4 h-4" />
                          </span>
                        </td>
                        <td className="py-4 px-5 text-center">
                          <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-indigo-50 text-indigo-600 border border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30">
                            <Check className="w-4 h-4" />
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>

        {/* Multi-Device PWA Showcase */}
        <section id="multidevice" className="py-16 lg:py-24 bg-[#F8FAFC] dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-800">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              <div className="lg:col-span-6 space-y-5">
                <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
                  <Smartphone className="w-4 h-4" />
                  <span>Multi-Device Ready</span>
                </div>
                <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white leading-[1.12]">
                  Install once. Practice seamlessly on desktop, tablet, or phone.
                </h2>
                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                  Use the wide desktop studio for full coding and video simulations, review detailed
                  rubric charts on a tablet, and drill flashcards on mobile with offline shell
                  caching built right in.
                </p>

                <div className="grid grid-cols-3 gap-4 pt-3 border-t border-slate-200 dark:border-slate-800">
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white">Desktop Studio</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Video, code & split review</p>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white">Tablet Mode</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Reports & JD audits</p>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white">Mobile App</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Daily SM-2 flashcards</p>
                  </div>
                </div>

                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <PWAInstallButton variant="primary" />
                  <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <ShieldCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                    No app store download needed
                  </span>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-sm bg-white dark:bg-slate-900">
                  <img
                    src={MULTIDEVICE_IMAGE_PATH}
                    alt="InterviewPilot AI running smoothly across laptop, tablet, and smartphone screens"
                    className="w-full h-72 sm:h-88 object-cover object-center"
                    referrerPolicy="no-referrer"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Closing Split CTA Band */}
        <section className="py-16 lg:py-20 bg-white dark:bg-slate-950">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <div className="bg-indigo-600 dark:bg-indigo-950/90 rounded-3xl overflow-hidden border border-indigo-700/20 dark:border-indigo-500/30 shadow-lg grid grid-cols-1 lg:grid-cols-12">
              <div className="lg:col-span-7 p-8 sm:p-12 flex flex-col justify-center space-y-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-indigo-100">
                  Ready for Your Next Round
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white leading-[1.12]">
                  Walk into the real interview already rehearsed.
                </h2>
                <p className="text-sm sm:text-base text-indigo-100 leading-relaxed max-w-lg">
                  Create your private workspace in seconds. Upload a resume, match a job posting,
                  and complete your first scored simulation today.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-indigo-700 bg-white hover:bg-indigo-50 rounded-lg transition-colors"
                  >
                    Create Free Account
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-indigo-500/40 hover:bg-indigo-500/60 border border-white/25 rounded-lg transition-colors"
                  >
                    <BookOpen className="w-4 h-4" />
                    Sign In to Workspace
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-5 relative min-h-[240px]">
                <img
                  src={WORKSPACE_IMAGE_PATH}
                  alt="Organized career preparation desk ready for focused interview practice"
                  className="w-full h-full object-cover object-center"
                  referrerPolicy="no-referrer"
                />
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Clean Footer */}
      <footer className="bg-[#F8FAFC] dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-t border-slate-200 dark:border-slate-800 py-10">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-center sm:text-left">
            <span className="font-display text-base font-bold text-slate-900 dark:text-white">
              InterviewPilot <span className="text-indigo-600 dark:text-indigo-400">AI</span>
            </span>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Practice Smarter. Interview Better. Get Hired.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6 text-xs font-medium">
            <a href="#preview" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
              Simulator
            </a>
            <a href="#capabilities" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
              Capabilities
            </a>
            <a href="#compare" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
              Compare
            </a>
            <Link to="/login" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
              Sign In
            </Link>
            <Link to="/register" className="text-indigo-600 dark:text-indigo-400 hover:underline">
              Get Started
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
