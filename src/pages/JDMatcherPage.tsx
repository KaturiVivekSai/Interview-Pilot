import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Target,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Trash2,
  ArrowRight,
  Sparkles,
  Play,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { useAuth } from '../contexts/AuthContext';
import { apiPostJson } from '../lib/api';
import {
  listUserResumes,
  listJDMatches,
  saveJDMatch,
  deleteJDMatch,
  formatFirestoreDate,
} from '../lib/firebase';
import {
  JOB_ROLES,
  type JDMatchRecord,
  type JDPredictedQuestion,
  type ResumeRecord,
} from '../types';

interface JDAnalyzeResponse {
  companyName: string;
  roleTitle: string;
  fitScore: number;
  verdictSummary: string;
  matchedSkills: string[];
  missingSkills: string[];
  predictedQuestions: JDPredictedQuestion[];
  pitchStrategy: string;
  resumeTweaks: string[];
}

function mapRoleToOption(roleTitle: string): string {
  const lower = roleTitle.toLowerCase();
  if (lower.includes('java')) return 'Java Developer';
  if (lower.includes('python')) return 'Python Developer';
  if (lower.includes('full stack') || lower.includes('fullstack')) return 'Full Stack Developer';
  if (lower.includes('data analyst') || lower.includes('bi ')) return 'Data Analyst';
  if (lower.includes('data scientist')) return 'Data Scientist';
  if (lower.includes('machine learning') || lower.includes('ml ') || lower.includes('ai ')) {
    return 'Machine Learning Engineer';
  }
  if (lower.includes('frontend') || lower.includes('front-end') || lower.includes('react')) {
    return 'Frontend Developer';
  }
  if (lower.includes('backend') || lower.includes('back-end')) return 'Backend Developer';
  return JOB_ROLES[0];
}

export function JDMatcherPage() {
  const { user, profile, emailVerified, setPendingConfig } = useAuth();
  const navigate = useNavigate();

  const [companyName, setCompanyName] = useState('');
  const [roleTitle, setRoleTitle] = useState(profile?.targetRole || 'Software Engineer');
  const [jobDescription, setJobDescription] = useState('');
  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [resumes, setResumes] = useState<ResumeRecord[]>([]);
  const [savedMatches, setSavedMatches] = useState<JDMatchRecord[]>([]);
  const [activeMatch, setActiveMatch] = useState<JDMatchRecord | null>(null);

  const [loadingList, setLoadingList] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      if (!user) return;
      setLoadingList(true);
      try {
        const [resumeList, matchList] = await Promise.all([
          listUserResumes(user.uid),
          listJDMatches(user.uid),
        ]);
        if (!active) return;
        setResumes(resumeList);
        setSavedMatches(matchList);
        if (resumeList.length > 0 && !selectedResumeId) {
          setSelectedResumeId(resumeList[0].id);
        }
        if (matchList.length > 0 && !activeMatch) {
          setActiveMatch(matchList[0]);
        }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load JD match records.');
      } finally {
        if (active) setLoadingList(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError('');
    if (jobDescription.trim().length < 40) {
      setError('Paste at least 40 characters of the job description so we can analyze skills and predict questions.');
      return;
    }

    const chosenResume = resumes.find((r) => r.id === selectedResumeId);
    const resumeSummary = chosenResume
      ? [
          `Candidate: ${chosenResume.candidateName}`,
          `Summary: ${chosenResume.summary}`,
          `Languages: ${chosenResume.programmingLanguages.join(', ')}`,
          `Frameworks: ${chosenResume.frameworks.join(', ')}`,
          `Projects: ${chosenResume.projects.map((p) => `${p.name} (${p.techStack})`).join('; ')}`,
        ]
          .join('\n')
          .slice(0, 3500)
      : '';

    setAnalyzing(true);
    try {
      const result = await apiPostJson<JDAnalyzeResponse>('/api/jd/analyze', {
        companyName: companyName.trim() || 'Target Company',
        roleTitle: roleTitle.trim() || 'Software Engineer',
        jobDescription: jobDescription.trim(),
        resumeSummary,
        resumeSkills: chosenResume?.skills ?? [],
      });

      const recordBase = {
        companyName: result.companyName,
        roleTitle: result.roleTitle,
        jobDescriptionExcerpt: jobDescription.trim().slice(0, 3800),
        resumeId: chosenResume?.id || undefined,
        fitScore: result.fitScore,
        verdictSummary: result.verdictSummary,
        matchedSkills: result.matchedSkills,
        missingSkills: result.missingSkills,
        predictedQuestions: result.predictedQuestions,
        pitchStrategy: result.pitchStrategy,
        resumeTweaks: result.resumeTweaks,
      };

      if (emailVerified) {
        const saved = await saveJDMatch(user.uid, recordBase);
        setActiveMatch(saved);
        setSavedMatches((prev) => [saved, ...prev]);
      } else {
        setActiveMatch({ ...recordBase, id: `local_jd_${Date.now()}`, userId: user.uid });
      }
      setCompanyName('');
      setJobDescription('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to analyze job description.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleDelete = async (matchId: string) => {
    if (!user) return;
    setDeletingId(matchId);
    try {
      if (!matchId.startsWith('local_')) {
        await deleteJDMatch(user.uid, matchId);
      }
      setSavedMatches((prev) => {
        const next = prev.filter((m) => m.id !== matchId);
        if (activeMatch?.id === matchId) {
          setActiveMatch(next[0] ?? null);
        }
        return next;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete JD match.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleSimulateInterview = (match: JDMatchRecord) => {
    const chosenResume = resumes.find((r) => r.id === match.resumeId) || resumes[0];
    const jdContext = [
      `Target: ${match.roleTitle} at ${match.companyName} (Fit ${match.fitScore}/100).`,
      match.missingSkills.length > 0 ? `Gaps to probe: ${match.missingSkills.slice(0, 8).join(', ')}.` : '',
      match.predictedQuestions.length > 0
        ? `Key predicted themes: ${match.predictedQuestions.slice(0, 4).map((q) => q.category).join(', ')}.`
        : '',
    ]
      .filter(Boolean)
      .join(' ')
      .slice(0, 1800);

    setPendingConfig({
      jobRole: mapRoleToOption(match.roleTitle),
      interviewType: 'Mixed',
      difficulty: 'Intermediate',
      durationMinutes: 30,
      mode: profile?.preferredMode || 'Text',
      topics: ['System Design', 'Resume Projects', 'Data Structures & Algorithms'],
      resumeId: chosenResume?.id || '',
      resumeSummary: chosenResume?.summary || '',
      interviewerPersona: 'Bar Raiser',
      jdContext,
      consentToSaveTranscript: Boolean(profile?.consentAudioVideo),
    });
    navigate('/interview/configure');
  };

  return (
    <AppShell
      title="JD Match & Simulator"
      breadcrumb="InterviewPilot AI / Role Gap Intelligence"
      primaryAction={<span />}
    >
      {error && (
        <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 flex items-center gap-2.5 text-sm text-red-800">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Input Form & Saved Matches History */}
        <div className="xl:col-span-5 space-y-6">
          <form onSubmit={handleAnalyze} className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2 text-slate-900">
              <Target className="w-5 h-5 text-indigo-600 shrink-0" />
              <h2 className="font-display text-base font-semibold">Analyze Target Job Description</h2>
            </div>
            <p className="text-xs text-slate-500">
              Compare your resume against any job description to surface skill gaps, predicted questions, and launch a tailored mock interview.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="jd-company" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Company Name
                </label>
                <input
                  id="jd-company"
                  type="text"
                  maxLength={120}
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="e.g. Stripe / Razorpay"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="jd-role" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Target Role Title
                </label>
                <input
                  id="jd-role"
                  type="text"
                  required
                  maxLength={120}
                  value={roleTitle}
                  onChange={(e) => setRoleTitle(e.target.value)}
                  placeholder="e.g. Backend Engineer"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900"
                />
              </div>
            </div>

            <div>
              <label htmlFor="jd-resume" className="block text-xs font-medium text-slate-700 mb-1.5">
                Compare Against Resume
              </label>
              <select
                id="jd-resume"
                value={selectedResumeId}
                onChange={(e) => setSelectedResumeId(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900"
              >
                <option value="">No resume (baseline analysis)</option>
                {resumes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.fileName} ({r.candidateName})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="jd-text" className="block text-xs font-medium text-slate-700 mb-1.5">
                Job Description Text
              </label>
              <textarea
                id="jd-text"
                rows={7}
                required
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste responsibilities, required skills, and preferred qualifications here..."
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 leading-relaxed"
              />
            </div>

            <button
              type="submit"
              disabled={analyzing}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors disabled:opacity-60"
            >
              {analyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Analyzing Fit &amp; Predicting Questions...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Run JD Gap Analysis
                </>
              )}
            </button>
          </form>

          {/* Saved Analyses History */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
            <h3 className="font-display text-sm font-semibold text-slate-900 mb-1">
              Saved JD Matches ({savedMatches.length})
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Select a previous analysis to inspect or simulate
            </p>

            {loadingList ? (
              <div className="space-y-2.5">
                <div className="h-14 bg-slate-100 rounded-lg animate-pulse" />
                <div className="h-14 bg-slate-100 rounded-lg animate-pulse" />
              </div>
            ) : savedMatches.length === 0 ? (
              <p className="text-xs text-slate-500 py-5 text-center border border-dashed border-slate-200 rounded-lg">
                No saved JD analyses yet. Paste a job description above to generate your first gap report.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                {savedMatches.map((m) => {
                  const isActive = activeMatch?.id === m.id;
                  return (
                    <div
                      key={m.id}
                      className={`p-3.5 rounded-lg border flex items-center justify-between gap-3 transition-colors ${
                        isActive
                          ? 'border-indigo-300 bg-indigo-50/50'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setActiveMatch(m)}
                        className="text-left min-w-0 flex-1"
                      >
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {m.roleTitle}
                        </p>
                        <p className="text-xs text-slate-500 truncate">
                          {m.companyName} · {formatFirestoreDate(m.createdAt)}
                        </p>
                      </button>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono text-xs font-semibold text-indigo-700 tabular-nums">
                          {m.fitScore}%
                        </span>
                        <button
                          type="button"
                          aria-label={`Delete ${m.companyName} match`}
                          disabled={deletingId === m.id}
                          onClick={() => handleDelete(m.id)}
                          className="p-1.5 text-slate-400 hover:text-red-600 rounded-md"
                        >
                          {deletingId === m.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right: Detailed Match Report */}
        <div className="xl:col-span-7">
          {!activeMatch ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
              <Target className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <h3 className="font-display text-lg font-semibold text-slate-900 mb-1.5">
                No job description selected
              </h3>
              <p className="text-sm text-slate-500 max-w-md mx-auto">
                Paste a real job posting on the left to calculate your role fit score, pinpoint missing skills, and predict the exact questions interviewers are likely to ask.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Summary Header */}
              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-slate-100">
                  <div>
                    <p className="text-xs text-slate-500 mb-1">
                      {activeMatch.companyName} · Saved Match Report
                    </p>
                    <h2 className="font-display text-2xl font-bold text-slate-900">
                      {activeMatch.roleTitle}
                    </h2>
                  </div>
                  <div className="sm:text-right shrink-0">
                    <p className="text-xs text-slate-500">Objective Fit Score</p>
                    <p
                      className={`font-mono text-4xl font-bold tabular-nums ${
                        activeMatch.fitScore >= 75
                          ? 'text-emerald-700'
                          : activeMatch.fitScore >= 50
                          ? 'text-indigo-700'
                          : 'text-amber-700'
                      }`}
                    >
                      {activeMatch.fitScore}%
                    </p>
                  </div>
                </div>

                <p className="text-sm text-slate-700 leading-relaxed mt-4 mb-5">
                  {activeMatch.verdictSummary}
                </p>

                <button
                  type="button"
                  onClick={() => handleSimulateInterview(activeMatch)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors"
                >
                  <Play className="w-4 h-4" />
                  Simulate This Interview
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              {/* Matched vs Missing Skills */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white border border-slate-200 rounded-xl p-6">
                  <h3 className="font-display text-sm font-semibold text-emerald-800 mb-3 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    Matched Skills ({activeMatch.matchedSkills.length})
                  </h3>
                  {activeMatch.matchedSkills.length > 0 ? (
                    <ul className="space-y-1.5 text-sm text-slate-700">
                      {activeMatch.matchedSkills.map((s) => (
                        <li key={s}>• {s}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-slate-500">No direct overlaps flagged—attach a resume for sharper comparison.</p>
                  )}
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-6">
                  <h3 className="font-display text-sm font-semibold text-amber-800 mb-3 flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 text-amber-600" />
                    Gaps to Address ({activeMatch.missingSkills.length})
                  </h3>
                  {activeMatch.missingSkills.length > 0 ? (
                    <ul className="space-y-1.5 text-sm text-slate-700">
                      {activeMatch.missingSkills.map((s) => (
                        <li key={s}>• {s}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-slate-500">Strong skill coverage across the posted requirements.</p>
                  )}
                </div>
              </div>

              {/* Predicted Questions */}
              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <h3 className="font-display text-base font-semibold text-slate-900 mb-1">
                  Predicted Interview Questions
                </h3>
                <p className="text-xs text-slate-500 mb-4">
                  High-probability prompts inferred from the job description and your profile gaps
                </p>
                <div className="space-y-4">
                  {activeMatch.predictedQuestions.map((pq, idx) => (
                    <div key={idx} className="pb-4 border-b border-slate-100 last:border-0 last:pb-0">
                      <p className="text-xs font-mono font-semibold text-indigo-600 mb-1">
                        0{idx + 1} · {pq.category}
                      </p>
                      <p className="text-sm font-semibold text-slate-900 mb-1">{pq.question}</p>
                      <p className="text-xs text-slate-600 leading-relaxed">{pq.whyLikely}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Pitch Strategy & Resume Tweaks */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white border border-slate-200 rounded-xl p-6">
                  <h3 className="font-display text-sm font-semibold text-slate-900 mb-2">
                    Opening 60-Second Pitch Strategy
                  </h3>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {activeMatch.pitchStrategy}
                  </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-6">
                  <h3 className="font-display text-sm font-semibold text-slate-900 mb-2">
                    Suggested Resume Tweaks
                  </h3>
                  <ul className="space-y-2 text-xs text-slate-700 leading-relaxed">
                    {(activeMatch.resumeTweaks ?? []).map((tweak, i) => (
                      <li key={i}>• {tweak}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
