import { useState } from 'react';
import CryptoJS from 'crypto-js';
import {
  Lock, Flame, Shield, CheckCircle, Loader2,
  AlertTriangle, ChevronLeft, KeyRound, BookOpenCheck,
  Timer, BadgeCheck, XCircle,
} from 'lucide-react';

// ─── View State Machine ───────────────────────────────────────────────────────
const VIEW = { LOGIN: 'login', EXAM: 'exam', EXPIRED: 'expired', SUBMITTED: 'submitted' };

// ─── Login Screen ─────────────────────────────────────────────────────────────
function LoginScreen({ onSubmit, loading, error }) {
  const [appId, setAppId] = useState('');

  const handleChange = (e) => {
    // Auto-format: allow letters/digits, auto-insert dash after "APP"
    let val = e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, '');
    // Enforce APP-NNNN format assistance
    if (val.length === 3 && !val.includes('-') && val === 'APP') val = 'APP-';
    setAppId(val.slice(0, 8));
  };

  return (
    <div className="min-h-[72vh] flex items-center justify-center">
      <div className="w-full max-w-md animate-slide-up">

        {/* Icon */}
        <div className="flex justify-center mb-8">
          <div className="relative">
            <div className="absolute inset-0 rounded-full bg-cyber-500/20 blur-2xl scale-150" />
            <div className="relative p-6 rounded-3xl bg-dark-800/80 border border-cyber-700/40
                            shadow-2xl shadow-cyber-900/40 animate-glow">
              <Lock className="w-12 h-12 text-cyber-400" />
            </div>
          </div>
        </div>

        {/* Heading */}
        <div className="text-center mb-8">
          <h2 className="text-3xl font-black text-white mb-2 tracking-tight">
            Secure Exam Access
          </h2>
          <p className="text-dark-400 text-sm leading-relaxed">
            Enter your Application ID to authenticate and decrypt the exam.
            <br />
            <span className="text-cyber-600 text-xs font-mono">
              Your ID is simultaneously your AES-256 decryption key.
            </span>
          </p>
        </div>

        {/* Card */}
        <div className="glass-card p-8">
          {/* Security badges */}
          <div className="flex flex-wrap items-center justify-center gap-2 mb-6">
            {['AES-256', 'Zero-Trust', 'One-Time Key', 'E2E Encrypted'].map(b => (
              <span key={b}
                className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider
                           rounded-full bg-cyber-900/50 text-cyber-500
                           border border-cyber-800/50 font-mono">
                {b}
              </span>
            ))}
          </div>

          <form
            onSubmit={e => { e.preventDefault(); if (appId.trim()) onSubmit(appId.trim()); }}
            className="space-y-5"
          >
            <div>
              <label className="cyber-label">Application ID</label>
              <div className="relative">
                <input
                  type="text"
                  value={appId}
                  onChange={handleChange}
                  placeholder="APP-0000"
                  maxLength={8}
                  autoFocus
                  autoComplete="off"
                  spellCheck={false}
                  className="cyber-input pr-12 text-center text-2xl font-mono tracking-[0.35em]
                             uppercase font-bold placeholder:tracking-normal placeholder:text-base
                             placeholder:font-normal placeholder:text-dark-500 h-16"
                />
                <KeyRound className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-600" />
              </div>
              <p className="mt-2 text-xs text-dark-500 text-center font-mono">
                Format: APP-0000 · Provided by your examiner
              </p>
            </div>

            {error && (
              <div className="animate-fade-in flex items-start gap-3 p-3.5 rounded-xl
                              bg-red-900/20 border border-red-800/40">
                <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                <p className="text-red-400 text-sm">{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || appId.length < 5}
              className="btn-primary w-full flex items-center justify-center gap-2.5 py-4 text-base"
            >
              {loading
                ? <><Loader2 className="w-5 h-5 animate-spin" /> Authenticating…</>
                : <><Lock className="w-5 h-5" /> Access Exam</>
              }
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-dark-600 mt-4 font-mono">
          ⚠ Submitting the exam permanently burns the access key — irreversible.
        </p>
      </div>
    </div>
  );
}

// ─── Expired Screen ───────────────────────────────────────────────────────────
function ExpiredScreen({ appId, onBack }) {
  return (
    <div className="min-h-[72vh] flex items-center justify-center">
      <div className="w-full max-w-md animate-slide-up text-center">

        {/* Red lock */}
        <div className="flex justify-center mb-8">
          <div className="relative">
            <div className="absolute inset-0 rounded-full bg-red-500/20 blur-2xl scale-150" />
            <div className="relative p-6 rounded-3xl bg-red-950/60 border border-red-800/40 shadow-2xl">
              <XCircle className="w-12 h-12 text-red-500" />
            </div>
          </div>
        </div>

        <div className="glass-card p-8 border-red-900/40">
          <p className="text-xs font-mono text-red-600 uppercase tracking-[0.3em] mb-3">
            Access Denied · HTTP 410 Gone
          </p>
          <h2 className="text-3xl font-black text-red-400 mb-1 tracking-tight">
            Exam Locked.
          </h2>
          <p className="text-2xl font-bold text-red-500 mb-6">Key Burned.</p>

          <div className="p-4 rounded-xl bg-red-950/40 border border-red-900/30 mb-6">
            <p className="text-dark-400 text-sm leading-relaxed">
              The exam for{' '}
              <span className="font-mono text-red-400 font-bold">{appId}</span>{' '}
              has already been submitted. The cryptographic key has been permanently invalidated.
              No further access is possible.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 mb-6">
            {[
              { label: 'HTTP Status', value: '410 GONE' },
              { label: 'Key Status', value: 'BURNED 🔥' },
            ].map(({ label, value }) => (
              <div key={label} className="p-3 rounded-xl bg-dark-900/60 border border-dark-700/40">
                <p className="text-dark-600 text-[10px] uppercase tracking-widest font-mono mb-1">
                  {label}
                </p>
                <p className="text-red-400 text-sm font-bold font-mono">{value}</p>
              </div>
            ))}
          </div>

          <button
            onClick={onBack}
            className="btn-ghost w-full flex items-center justify-center gap-2"
          >
            <ChevronLeft className="w-4 h-4" />
            Return to Login
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Submission Success Screen ────────────────────────────────────────────────
function SubmittedScreen({ appId, submittedAt }) {
  return (
    <div className="min-h-[72vh] flex items-center justify-center">
      <div className="w-full max-w-md animate-slide-up text-center">

        <div className="flex justify-center mb-8">
          <div className="relative">
            <div className="absolute inset-0 rounded-full bg-orange-500/20 blur-2xl scale-150" />
            <div className="relative p-6 rounded-3xl bg-orange-950/40 border border-orange-800/40 shadow-2xl">
              <Flame className="w-12 h-12 text-orange-400" />
            </div>
          </div>
        </div>

        <div className="glass-card p-8">
          <div className="flex justify-center mb-4">
            <BadgeCheck className="w-10 h-10 text-cyber-400" />
          </div>
          <p className="text-xs font-mono text-cyber-600 uppercase tracking-[0.3em] mb-3">
            Submission Confirmed
          </p>
          <h2 className="text-3xl font-black text-white mb-2 tracking-tight">
            Exam Submitted.
          </h2>
          <p className="text-2xl font-bold text-orange-400 mb-6">Key Burned Permanently.</p>

          <div className="p-4 rounded-xl bg-dark-900/60 border border-dark-700/40 mb-6">
            <p className="text-dark-400 text-sm leading-relaxed">
              Your answers have been recorded. The decryption key for{' '}
              <span className="font-mono text-cyber-400 font-bold">{appId}</span>{' '}
              has been permanently invalidated. No further exam access is possible.
            </p>
          </div>

          <div className="space-y-2 mb-6">
            {[
              ['Application ID', appId, 'text-cyber-400'],
              ['Key Status', 'BURNED 🔥', 'text-orange-400'],
              submittedAt && ['Timestamp', new Date(submittedAt).toLocaleString(), 'text-dark-300'],
            ].filter(Boolean).map(([label, value, cls]) => (
              <div key={label}
                className="flex justify-between items-center p-3 rounded-xl
                           bg-dark-900/40 border border-dark-800/40">
                <span className="text-dark-500 text-xs font-mono uppercase tracking-wider">
                  {label}
                </span>
                <span className={`font-mono font-bold text-sm ${cls}`}>{value}</span>
              </div>
            ))}
          </div>

          <div className="p-3 rounded-xl bg-cyber-900/20 border border-cyber-800/30">
            <p className="text-cyber-500 text-xs font-mono text-center">
              🔐 Zero-Trust Protocol Enforced — Access permanently revoked
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Exam Screen ──────────────────────────────────────────────────────────────
function ExamScreen({ questions, appId, onSubmit, submitting }) {
  const [answers, setAnswers] = useState({});
  const [showConfirm, setShowConfirm] = useState(false);

  const answered = Object.keys(answers).length;
  const total = questions.length;
  const progressPct = (answered / total) * 100;

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">

      {/* Exam header */}
      <div className="glass-card p-5">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-cyber-900/50 border border-cyber-800/60 text-cyber-400">
              <BookOpenCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Decrypted Exam Paper</h2>
              <p className="text-dark-400 text-xs font-mono">
                Application ID: <span className="text-cyber-400">{appId}</span>
              </p>
            </div>
          </div>

          {/* Progress */}
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-xs text-dark-500 font-mono uppercase tracking-wider">Progress</p>
              <p className="text-sm font-bold text-white font-mono">{answered} / {total}</p>
            </div>
            <div className="w-24 h-2 rounded-full bg-dark-700 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyber-600 to-cyber-400
                           transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Questions */}
      <div className="space-y-5">
        {questions.map((q, idx) => {
          const hasOptions = Object.values(q.options || {}).some(v => v.trim());
          return (
            <div key={idx} className="question-card animate-fade-in">
              {/* Number + text */}
              <div className="flex gap-3 mb-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-cyber-900/60 border border-cyber-800/60
                                flex items-center justify-center text-cyber-400 font-mono font-bold text-sm mt-0.5">
                  {idx + 1}
                </div>
                <p className="text-dark-100 font-medium leading-relaxed pt-1">{q.text}</p>
              </div>

              {/* Options (if MCQ) */}
              {hasOptions ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pl-11">
                  {['A', 'B', 'C', 'D'].map(opt => q.options[opt] ? (
                    <button
                      key={opt}
                      onClick={() => setAnswers(prev => ({ ...prev, [idx]: opt }))}
                      className={`option-btn ${answers[idx] === opt ? 'selected' : ''}`}
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <span className={`flex-shrink-0 w-6 h-6 rounded-md flex items-center justify-center
                                          text-xs font-bold font-mono border transition-all duration-150
                                          ${answers[idx] === opt
                            ? 'bg-cyber-600 border-cyber-400 text-white'
                            : 'bg-dark-700/50 border-dark-600/60 text-dark-400'}`}>
                          {opt}
                        </span>
                        {q.options[opt]}
                      </span>
                    </button>
                  ) : null)}
                </div>
              ) : (
                /* Text answer */
                <div className="pl-11">
                  <textarea
                    rows={2}
                    placeholder="Type your answer here…"
                    value={answers[idx] || ''}
                    onChange={e => setAnswers(prev => ({ ...prev, [idx]: e.target.value }))}
                    className="cyber-input resize-none text-sm"
                  />
                </div>
              )}

              {answers[idx] && (
                <div className="pl-11 mt-2">
                  <span className="text-xs text-cyber-500 font-mono">
                    {hasOptions ? `✓ Answered: Option ${answers[idx]}` : '✓ Answered'}
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Submit section */}
      <div className="glass-card p-6">
        {answered < total && !showConfirm && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-yellow-900/20
                          border border-yellow-800/30 mb-4">
            <Timer className="w-4 h-4 text-yellow-500 flex-shrink-0" />
            <p className="text-yellow-400/80 text-xs font-mono">
              {total - answered} question{total - answered !== 1 ? 's' : ''} unanswered.
              You can still submit early.
            </p>
          </div>
        )}

        {!showConfirm ? (
          <button
            onClick={() => setShowConfirm(true)}
            disabled={submitting}
            className="btn-danger w-full flex items-center justify-center gap-2.5 py-4 text-base"
          >
            <Flame className="w-5 h-5" />
            Submit Exam &amp; Burn Key
          </button>
        ) : (
          <div className="space-y-3 animate-fade-in">
            <div className="p-4 rounded-xl bg-red-900/20 border border-red-800/40 text-center">
              <p className="text-red-300 font-semibold mb-1">⚠ Irreversible Action</p>
              <p className="text-dark-400 text-sm">
                This permanently burns the decryption key. You will{' '}
                <strong>NEVER</strong> be able to re-access this exam. Confirm?
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setShowConfirm(false)}
                className="btn-ghost flex-1"
                disabled={submitting}
              >
                <ChevronLeft className="w-4 h-4 mr-1" />
                Cancel
              </button>
              <button
                onClick={() => onSubmit(answers)}
                disabled={submitting}
                className="btn-danger flex-1 flex items-center justify-center gap-2"
              >
                {submitting
                  ? <><Loader2 className="w-4 h-4 animate-spin" /> Submitting…</>
                  : <><Flame className="w-4 h-4" /> Yes, Burn the Key</>
                }
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Main Student Panel ───────────────────────────────────────────────────────
export default function StudentPanel() {
  const [view, setView] = useState(VIEW.LOGIN);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [appId, setAppId] = useState('');
  const [questions, setQuestions] = useState([]);
  const [submittedAt, setSubmittedAt] = useState(null);

  // ── Login ──────────────────────────────────────────────────────────────────
  const handleLogin = async (enteredId) => {
    setError('');
    setLoading(true);
    try {
      const res = await fetch(`/api/exams/${encodeURIComponent(enteredId)}`);
      const data = await res.json();

      if (res.status === 404) {
        setError('No exam found for this Application ID. Double-check and try again.');
        return;
      }
      if (!res.ok) { setError(data.message || 'Server error.'); return; }

      if (data.data.status === 'expired') {
        setAppId(enteredId);
        setView(VIEW.EXPIRED);
        return;
      }

      // Decrypt
      try {
        const bytes = CryptoJS.AES.decrypt(data.data.paperData, enteredId);
        const decrypted = bytes.toString(CryptoJS.enc.Utf8);
        if (!decrypted) throw new Error('Empty decryption result.');
        const parsed = JSON.parse(decrypted);
        setQuestions(parsed);
        setAppId(enteredId);
        setView(VIEW.EXAM);
      } catch {
        setError(
          'Decryption failed. The Application ID is incorrect or the data is corrupted.'
        );
      }
    } catch {
      setError('Network error. Is the backend server running on port 5000?');
    } finally {
      setLoading(false);
    }
  };

  // ── Submit ─────────────────────────────────────────────────────────────────
  const handleSubmit = async (answers) => {
    setSubmitting(true);
    try {
      const res = await fetch(`/api/exams/${encodeURIComponent(appId)}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.message || 'Submission failed.'); return; }
      setSubmittedAt(data.submittedAt);
      setView(VIEW.SUBMITTED);
    } catch {
      setError('Network error during submission.');
    } finally {
      setSubmitting(false);
    }
  };

  // ── Route ──────────────────────────────────────────────────────────────────
  if (view === VIEW.EXPIRED)
    return <ExpiredScreen appId={appId} onBack={() => { setView(VIEW.LOGIN); setError(''); }} />;

  if (view === VIEW.SUBMITTED)
    return <SubmittedScreen appId={appId} submittedAt={submittedAt} />;

  if (view === VIEW.EXAM)
    return <ExamScreen questions={questions} appId={appId} onSubmit={handleSubmit} submitting={submitting} />;

  return <LoginScreen onSubmit={handleLogin} loading={loading} error={error} />;
}
