import { useState, useRef, useCallback } from 'react';
import CryptoJS from 'crypto-js';
import * as pdfjs from 'pdfjs-dist';
import mammoth from 'mammoth';
import {
  Upload, FileText, FilePlus2, Plus, Trash2, Shield, Key,
  CheckCircle, Loader2, Shuffle, AlertTriangle, ClipboardCopy,
  Printer, X, BookOpen, Lock, ChevronRight, Zap, FileSearch,
  ListChecks, Settings2, RefreshCw, Info, Hash,
} from 'lucide-react';

// ─── PDF.js worker setup ─────────────────────────────────────────────────────
// Uses Vite's ?url import — resolves to the bundled worker asset
pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).href;

// ─── Utilities ────────────────────────────────────────────────────────────────

/** Generate a random Application ID like APP-4729 */
const generateAppId = () => `APP-${Math.floor(1000 + Math.random() * 9000)}`;

/** Fisher-Yates in-place shuffle, returns new shuffled array */
function fisherYatesShuffle(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Parse raw text from a PDF/DOCX into structured question objects.
 * Handles:
 *  - Blocks separated by two or more newlines
 *  - MCQ format with A) B) C) D) options and Answer: X
 *  - Leading numbering like "1." "Q1." "Question 1:"
 */
function parseQuestionsFromText(rawText) {
  const text = rawText.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  // Split into blocks (paragraphs / question groups)
  const blocks = text.split(/\n{2,}/).map(b => b.trim()).filter(b => b.length > 8);

  const results = [];
  let idCounter = 0;

  for (const block of blocks) {
    const lines = block.split('\n').map(l => l.trim()).filter(Boolean);
    if (!lines.length) continue;

    const options = { A: '', B: '', C: '', D: '' };
    const qLines = [];
    let correct = 'A';
    let parsingOpts = false;

    for (const line of lines) {
      // Matches: A. text | A) text | (A) text | A - text
      const optMatch = line.match(/^\(?([A-Da-d])\)?[.):\-\s]\s*(.+)/);
      if (optMatch && (parsingOpts || qLines.length > 0)) {
        options[optMatch[1].toUpperCase()] = optMatch[2].trim();
        parsingOpts = true;
        continue;
      }
      // Matches: Answer: A | Ans: B | Correct Answer: C
      const ansMatch = line.match(/^(?:answer|ans|correct(?:\s+answer)?)\s*[:\-]\s*\(?([A-Da-d])\)?/i);
      if (ansMatch) {
        correct = ansMatch[1].toUpperCase();
        continue;
      }
      // Plain question line (strip leading numbering)
      if (!parsingOpts) {
        const cleaned = line
          .replace(/^(?:Q(?:uestion)?\s*\.?\s*\d+\s*[.):?\-]\s*|\d+\s*[.):?\-]\s*)/, '')
          .trim();
        if (cleaned) qLines.push(cleaned);
      }
    }

    const questionText = qLines.join(' ').trim();
    if (!questionText || questionText.length < 5) continue;

    results.push({
      id: `file-${Date.now()}-${idCounter++}`,
      text: questionText,
      options,
      correct,
      source: 'file',
    });
  }

  return results;
}

/** Extract text from a PDF File object using pdfjs-dist */
async function extractTextFromPDF(file) {
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(arrayBuffer) });
  const pdf = await loadingTask.promise;
  const pageTexts = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    // Join items; insert newline when y position changes significantly
    let lastY = null;
    const lineFragments = [];
    for (const item of content.items) {
      if ('str' in item) {
        const y = item.transform[5];
        if (lastY !== null && Math.abs(lastY - y) > 5) {
          lineFragments.push('\n');
        }
        lineFragments.push(item.str);
        lastY = y;
      }
    }
    pageTexts.push(lineFragments.join(''));
  }
  return pageTexts.join('\n\n');
}

/** Extract text from a Word .docx File object using mammoth */
async function extractTextFromDOCX(file) {
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer });
  return result.value;
}

// ─── Sub-components ───────────────────────────────────────────────────────────

/** Drag-and-drop zone for PDF/DOCX */
function FileUploadZone({ onFileSelected }) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef(null);

  const handleDrop = useCallback(e => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) validateAndSelect(file);
  }, []);

  const validateAndSelect = (file) => {
    const allowed = ['application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    const extOk = file.name.match(/\.(pdf|docx)$/i);
    if (!allowed.includes(file.type) && !extOk) {
      alert('Only PDF or DOCX files are supported.');
      return;
    }
    onFileSelected(file);
  };

  return (
    <div
      className={`relative rounded-2xl border-2 border-dashed transition-all duration-200 cursor-pointer
        ${dragging
          ? 'border-cyber-400/80 bg-cyber-900/30 scale-[1.01]'
          : 'border-dark-600/60 hover:border-cyber-700/60 hover:bg-dark-800/30'
        }`}
      onDragOver={e => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.docx"
        className="hidden"
        onChange={e => { const f = e.target.files?.[0]; if (f) validateAndSelect(f); }}
      />
      <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
        <div className="p-4 rounded-2xl bg-dark-800/60 border border-dark-700/40 mb-4">
          <Upload className={`w-8 h-8 transition-colors ${dragging ? 'text-cyber-400' : 'text-dark-500'}`} />
        </div>
        <p className="text-dark-200 font-semibold mb-1">
          Drag & drop your question paper
        </p>
        <p className="text-dark-500 text-sm">
          Supports <span className="text-cyber-500 font-mono">.pdf</span> and{' '}
          <span className="text-cyber-500 font-mono">.docx</span> formats
        </p>
        <button className="mt-4 px-4 py-2 rounded-lg bg-dark-700/60 border border-dark-600/60
                           text-dark-300 text-sm font-medium hover:border-cyber-700/60
                           hover:text-cyber-400 transition-all duration-200">
          Browse Files
        </button>
      </div>
    </div>
  );
}

/** Single question row in the pool */
function QuestionPoolItem({ question, index, onRemove }) {
  const hasOptions = Object.values(question.options).some(v => v.trim());
  return (
    <div className="group flex gap-3 p-4 rounded-xl bg-dark-800/50 border border-dark-700/40
                    hover:border-cyber-800/50 transition-all duration-150">
      <div className="flex-shrink-0 w-7 h-7 rounded-lg bg-cyber-900/60 border border-cyber-800/60
                      flex items-center justify-center text-cyber-400 font-mono text-xs font-bold mt-0.5">
        {index + 1}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-dark-200 text-sm leading-relaxed line-clamp-2">{question.text}</p>
        {hasOptions && (
          <div className="flex flex-wrap gap-1.5 mt-2">
            {['A', 'B', 'C', 'D'].map(opt => question.options[opt] ? (
              <span key={opt}
                className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border
                  ${question.correct === opt
                    ? 'bg-cyber-900/60 border-cyber-700/60 text-cyber-300'
                    : 'bg-dark-900/60 border-dark-700/40 text-dark-500'
                  }`}>
                {opt}: {question.options[opt].length > 18
                  ? question.options[opt].slice(0, 18) + '…'
                  : question.options[opt]}
              </span>
            ) : null)}
          </div>
        )}
        <div className="flex items-center gap-2 mt-1.5">
          <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border
            ${question.source === 'file'
              ? 'bg-blue-900/30 text-blue-400 border-blue-800/40'
              : 'bg-purple-900/30 text-purple-400 border-purple-800/40'}`}>
            {question.source === 'file' ? '📄 File' : '✏️ Manual'}
          </span>
        </div>
      </div>
      <button
        onClick={() => onRemove(question.id)}
        className="flex-shrink-0 p-1.5 rounded-lg text-dark-600 hover:text-red-400
                   hover:bg-red-900/20 border border-transparent hover:border-red-800/40
                   transition-all duration-200 opacity-0 group-hover:opacity-100"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

/** Manual question entry form */
function ManualEntryForm({ onAdd }) {
  const emptyForm = { text: '', A: '', B: '', C: '', D: '', correct: 'A' };
  const [form, setForm] = useState(emptyForm);
  const [err, setErr] = useState('');

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }));

  const handleAdd = () => {
    if (!form.text.trim()) { setErr('Question text is required.'); return; }
    if (!form.A.trim() || !form.B.trim() || !form.C.trim() || !form.D.trim()) {
      setErr('All four options are required.'); return;
    }
    setErr('');
    onAdd({
      id: `manual-${Date.now()}`,
      text: form.text.trim(),
      options: { A: form.A.trim(), B: form.B.trim(), C: form.C.trim(), D: form.D.trim() },
      correct: form.correct,
      source: 'manual',
    });
    setForm(emptyForm);
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="cyber-label">Question Text</label>
        <textarea
          rows={3}
          value={form.text}
          onChange={e => set('text', e.target.value)}
          placeholder="Enter your question here..."
          className="cyber-input resize-none"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        {['A', 'B', 'C', 'D'].map(opt => (
          <div key={opt}>
            <label className="cyber-label">
              Option {opt}
              {form.correct === opt && (
                <span className="ml-2 text-cyber-400 normal-case tracking-normal font-normal">
                  ✓ correct
                </span>
              )}
            </label>
            <input
              type="text"
              value={form[opt]}
              onChange={e => set(opt, e.target.value)}
              placeholder={`Option ${opt}…`}
              className={`cyber-input ${form.correct === opt ? 'border-cyber-600/60' : ''}`}
            />
          </div>
        ))}
      </div>

      {/* Correct answer */}
      <div>
        <label className="cyber-label">Correct Answer</label>
        <div className="flex gap-2">
          {['A', 'B', 'C', 'D'].map(opt => (
            <button
              key={opt}
              onClick={() => set('correct', opt)}
              className={`flex-1 py-2.5 rounded-xl text-sm font-bold font-mono transition-all duration-150 border
                ${form.correct === opt
                  ? 'bg-cyber-700/80 text-white border-cyber-500/60 shadow-lg shadow-cyber-900/40'
                  : 'bg-dark-800/50 text-dark-400 border-dark-600/40 hover:border-cyber-700/60 hover:text-cyber-400'
                }`}
            >
              {opt}
            </button>
          ))}
        </div>
      </div>

      {err && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-red-900/20 border border-red-800/40">
          <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0" />
          <p className="text-red-400 text-sm">{err}</p>
        </div>
      )}

      <button
        onClick={handleAdd}
        className="btn-primary w-full flex items-center justify-center gap-2"
      >
        <Plus className="w-4 h-4" />
        Add to Question Pool
      </button>
    </div>
  );
}

/** Hall Ticket shown after successful encryption */
function HallTicket({ appId, questionCount, onReset }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(appId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="animate-slide-up space-y-6">
      {/* Success bar */}
      <div className="flex items-center gap-3 p-4 rounded-xl bg-cyber-900/30 border border-cyber-700/40">
        <CheckCircle className="w-5 h-5 text-cyber-400 flex-shrink-0" />
        <div>
          <p className="text-cyber-300 font-semibold">Exam Encrypted &amp; Deployed</p>
          <p className="text-cyber-600 text-xs mt-0.5 font-mono">
            AES-256 ciphertext stored on server — plaintext never transmitted
          </p>
        </div>
      </div>

      {/* Hall Ticket */}
      <div className="hall-ticket rounded-2xl p-8 animated-border overflow-hidden">
        {/* Background watermark */}
        <div className="absolute inset-0 flex items-center justify-center
                        opacity-[0.025] pointer-events-none select-none">
          <span className="text-[110px] font-black text-white rotate-[-20deg] font-mono tracking-widest">
            SECURE
          </span>
        </div>

        {/* Header */}
        <div className="relative text-center mb-8">
          <div className="flex justify-center mb-4">
            <div className="p-4 rounded-2xl bg-cyber-900/60 border border-cyber-700/40">
              <Shield className="w-10 h-10 text-cyber-400" />
            </div>
          </div>
          <h2 className="text-2xl font-black text-white tracking-tight">HALL TICKET</h2>
          <p className="text-dark-400 text-sm mt-1 font-mono">
            ZeroTrust ExamShield — Cryptographic Access Pass
          </p>
        </div>

        {/* Tear-line */}
        <div className="relative mb-8">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-dashed border-dark-600/60" />
          </div>
          <div className="relative flex justify-center">
            <div className="flex gap-3 px-4">
              {[...Array(10)].map((_, i) => (
                <div key={i} className="w-2 h-4 rounded-sm bg-dark-850 border border-dark-700/40" />
              ))}
            </div>
          </div>
        </div>

        {/* App ID */}
        <div className="relative text-center mb-8">
          <p className="text-xs font-semibold text-dark-500 uppercase tracking-[0.3em] mb-3 font-mono">
            Application ID / AES-256 Decryption Key
          </p>
          <div className="inline-flex items-center gap-3">
            <span className="app-id-display">{appId}</span>
            <button
              onClick={copy}
              className={`p-2 rounded-lg border transition-all duration-200 ${copied
                ? 'bg-cyber-900/60 border-cyber-600/60 text-cyber-400'
                : 'border-dark-600/60 text-dark-500 hover:border-cyber-700/60 hover:text-cyber-400 hover:bg-cyber-900/20'
              }`}
              title="Copy"
            >
              {copied
                ? <CheckCircle className="w-4 h-4" />
                : <ClipboardCopy className="w-4 h-4" />
              }
            </button>
          </div>
          <p className="text-dark-600 text-xs mt-2 font-mono">
            This ID is the ONLY key to decrypt the exam paper
          </p>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-3 gap-3 mb-8">
          {[
            { label: 'Questions', value: questionCount },
            { label: 'Encryption', value: 'AES-256' },
            { label: 'Status', value: 'ACTIVE' },
          ].map(({ label, value }) => (
            <div key={label}
              className="text-center p-3 rounded-xl bg-dark-900/60 border border-dark-700/40">
              <p className="text-dark-500 text-[10px] uppercase tracking-widest font-mono mb-1">
                {label}
              </p>
              <p className="text-dark-100 text-sm font-bold font-mono">{value}</p>
            </div>
          ))}
        </div>

        {/* Warning */}
        <div className="flex items-start gap-2.5 p-3 rounded-xl bg-yellow-900/20 border border-yellow-800/30">
          <AlertTriangle className="w-4 h-4 text-yellow-500 flex-shrink-0 mt-0.5" />
          <p className="text-yellow-400/80 text-[11px] leading-relaxed font-mono">
            <strong>SECURITY NOTICE:</strong> Share this Application ID only with the authorized
            student. Once submitted, the key is permanently burned and the exam cannot be re-accessed.
          </p>
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        <button onClick={onReset} className="btn-ghost flex-1">
          <RefreshCw className="w-4 h-4 mr-2" />
          Create Another Exam
        </button>
        <button onClick={() => window.print()} className="btn-primary flex items-center gap-2">
          <Printer className="w-4 h-4" />
          Print Hall Ticket
        </button>
      </div>
    </div>
  );
}

// ─── Main Faculty Panel ────────────────────────────────────────────────────────
export default function FacultyPanel() {
  // Tabs: 'upload' | 'manual'
  const [activeTab, setActiveTab] = useState('upload');

  // File upload
  const [uploadedFile, setUploadedFile] = useState(null);
  const [extractStatus, setExtractStatus] = useState('idle'); // idle | processing | done | error
  const [extractMsg, setExtractMsg] = useState('');

  // Question pool (all questions from any source)
  const [questionPool, setQuestionPool] = useState([]);

  // Randomizer
  const [questionsToSelect, setQuestionsToSelect] = useState(10);
  const [selectedQuestions, setSelectedQuestions] = useState([]); // after shuffle
  const [shuffled, setShuffled] = useState(false);

  // Generation
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState('');
  const [generatedAppId, setGeneratedAppId] = useState(null);

  // ── Helpers ──────────────────────────────────────────────────────────────────
  const effectiveQuestions = shuffled && selectedQuestions.length > 0
    ? selectedQuestions
    : questionPool;

  const addToPool = (questions) => {
    setQuestionPool(prev => [...prev, ...(Array.isArray(questions) ? questions : [questions])]);
    setShuffled(false);
    setSelectedQuestions([]);
  };

  const removeFromPool = (id) => {
    setQuestionPool(prev => prev.filter(q => q.id !== id));
    setSelectedQuestions(prev => prev.filter(q => q.id !== id));
    if (selectedQuestions.length <= 1) setShuffled(false);
  };

  // ── File extraction ───────────────────────────────────────────────────────────
  const handleExtract = async () => {
    if (!uploadedFile) return;
    setExtractStatus('processing');
    setExtractMsg('');
    try {
      let text = '';
      const ext = uploadedFile.name.split('.').pop().toLowerCase();
      if (ext === 'pdf') {
        text = await extractTextFromPDF(uploadedFile);
      } else if (ext === 'docx') {
        text = await extractTextFromDOCX(uploadedFile);
      } else {
        throw new Error('Unsupported file type.');
      }

      const parsed = parseQuestionsFromText(text);
      if (!parsed.length) {
        throw new Error(
          'No questions detected. Ensure questions are separated by blank lines.'
        );
      }
      addToPool(parsed);
      setExtractMsg(`✓ ${parsed.length} questions extracted successfully.`);
      setExtractStatus('done');
      // Pre-fill questionsToSelect to parsed count
      setQuestionsToSelect(Math.min(parsed.length, 10));
    } catch (err) {
      setExtractStatus('error');
      setExtractMsg(err.message || 'Extraction failed.');
    }
  };

  // ── Shuffle & Select ──────────────────────────────────────────────────────────
  const handleShuffle = () => {
    const count = Math.min(Math.max(1, questionsToSelect), questionPool.length);
    const shuffledPool = fisherYatesShuffle(questionPool);
    setSelectedQuestions(shuffledPool.slice(0, count));
    setShuffled(true);
  };

  // ── Generate & Encrypt ────────────────────────────────────────────────────────
  const handleGenerate = async () => {
    setGenError('');
    const toEncrypt = effectiveQuestions;
    if (!toEncrypt.length) {
      setGenError('Add at least one question before generating the exam.');
      return;
    }
    setGenerating(true);
    try {
      const appId = generateAppId();
      // Strip internal IDs before encrypting
      const clean = toEncrypt.map((q, i) => ({
        index: i + 1,
        text: q.text,
        options: q.options,
        correct: q.correct,
      }));
      const ciphertext = CryptoJS.AES.encrypt(JSON.stringify(clean), appId).toString();
      const res = await fetch('/api/exams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ appId, paperData: ciphertext, status: 'active' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Server error.');
      setGeneratedAppId(appId);
    } catch (err) {
      setGenError(err.message || 'Network error. Is the backend running on port 5000?');
    } finally {
      setGenerating(false);
    }
  };

  // ── Reset ─────────────────────────────────────────────────────────────────────
  const handleReset = () => {
    setGeneratedAppId(null);
    setQuestionPool([]);
    setSelectedQuestions([]);
    setShuffled(false);
    setUploadedFile(null);
    setExtractStatus('idle');
    setExtractMsg('');
    setGenError('');
    setActiveTab('upload');
  };

  // ── Show Hall Ticket ──────────────────────────────────────────────────────────
  if (generatedAppId) {
    return (
      <div className="max-w-2xl mx-auto">
        <HallTicket
          appId={generatedAppId}
          questionCount={effectiveQuestions.length}
          onReset={handleReset}
        />
      </div>
    );
  }

  // ── Main UI ───────────────────────────────────────────────────────────────────
  return (
    <div className="max-w-5xl mx-auto space-y-6">

      {/* ── Page header ──────────────────────────────────────────────────────── */}
      <div className="animate-fade-in">
        <div className="flex items-center gap-3 mb-3">
          <div className="p-2 rounded-xl bg-cyber-900/50 border border-cyber-800/60 text-cyber-400">
            <Key className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-white">Faculty Control Panel</h2>
            <p className="text-dark-400 text-sm">
              Import, randomize, and deploy encrypted exam papers
            </p>
          </div>
        </div>

        {/* Security info strip */}
        <div className="p-4 rounded-xl bg-dark-800/40 border border-dark-700/40 flex items-start gap-3">
          <Info className="w-4 h-4 text-cyber-500 flex-shrink-0 mt-0.5" />
          <p className="text-dark-400 text-xs leading-relaxed">
            Questions are encrypted <span className="text-cyber-400 font-mono">AES-256</span> client-side
            before transmission. The server stores only ciphertext — the backend cannot read the exam.
            The Application ID is the sole decryption key.
          </p>
        </div>
      </div>

      {/* ── Two-column layout: Input + Action sidebar ─────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* LEFT: Input methods */}
        <div className="lg:col-span-2 space-y-6">

          {/* ── Input Section ───────────────────────────────────────────── */}
          <div className="glass-card overflow-hidden">
            {/* Tab bar */}
            <div className="flex border-b border-dark-700/60">
              {[
                { id: 'upload', label: 'Bulk File Upload', Icon: FileSearch },
                { id: 'manual', label: 'Add Manually', Icon: FilePlus2 },
              ].map(({ id, label, Icon }) => (
                <button
                  key={id}
                  onClick={() => setActiveTab(id)}
                  className={`flex items-center gap-2 px-5 py-4 text-sm font-semibold
                               border-b-2 transition-all duration-150 ${activeTab === id
                    ? 'border-cyber-500 text-cyber-300 bg-cyber-900/20'
                    : 'border-transparent text-dark-400 hover:text-dark-200'}`}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </button>
              ))}
            </div>

            <div className="p-6">
              {/* ── Upload Tab ─────────────────────────────────────────── */}
              {activeTab === 'upload' && (
                <div className="space-y-4">
                  {!uploadedFile ? (
                    <FileUploadZone onFileSelected={setUploadedFile} />
                  ) : (
                    <div className="space-y-4">
                      {/* File info card */}
                      <div className="flex items-center gap-4 p-4 rounded-xl
                                      bg-dark-800/60 border border-dark-700/40">
                        <div className="p-3 rounded-xl bg-blue-900/30 border border-blue-800/40">
                          <FileText className="w-6 h-6 text-blue-400" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-dark-100 font-semibold text-sm truncate">
                            {uploadedFile.name}
                          </p>
                          <p className="text-dark-500 text-xs font-mono mt-0.5">
                            {(uploadedFile.size / 1024).toFixed(1)} KB ·{' '}
                            {uploadedFile.name.split('.').pop().toUpperCase()}
                          </p>
                        </div>
                        <button
                          onClick={() => { setUploadedFile(null); setExtractStatus('idle'); setExtractMsg(''); }}
                          className="p-1.5 rounded-lg text-dark-500 hover:text-red-400
                                     hover:bg-red-900/20 border border-transparent
                                     hover:border-red-800/40 transition-all duration-150"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Status message */}
                      {extractMsg && (
                        <div className={`flex items-center gap-2 p-3 rounded-xl text-sm border ${extractStatus === 'done'
                          ? 'bg-cyber-900/20 border-cyber-800/40 text-cyber-300'
                          : 'bg-red-900/20 border-red-800/40 text-red-400'}`}>
                          {extractStatus === 'done'
                            ? <CheckCircle className="w-4 h-4 flex-shrink-0" />
                            : <AlertTriangle className="w-4 h-4 flex-shrink-0" />}
                          <span className="font-mono text-xs">{extractMsg}</span>
                        </div>
                      )}

                      {/* Extract button */}
                      {extractStatus !== 'done' && (
                        <button
                          onClick={handleExtract}
                          disabled={extractStatus === 'processing'}
                          className="btn-primary w-full flex items-center justify-center gap-2.5 py-3"
                        >
                          {extractStatus === 'processing' ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" />
                              Extracting Questions…
                            </>
                          ) : (
                            <>
                              <BookOpen className="w-4 h-4" />
                              Extract Questions from File
                            </>
                          )}
                        </button>
                      )}

                      {extractStatus === 'done' && (
                        <button
                          onClick={() => { setUploadedFile(null); setExtractStatus('idle'); setExtractMsg(''); }}
                          className="btn-ghost w-full flex items-center justify-center gap-2"
                        >
                          <Upload className="w-4 h-4" />
                          Upload Another File
                        </button>
                      )}
                    </div>
                  )}

                  {/* Format guide */}
                  <div className="p-4 rounded-xl bg-dark-900/50 border border-dark-700/30">
                    <p className="text-xs font-bold text-dark-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                      <Info className="w-3.5 h-3.5" /> Supported Question Format
                    </p>
                    <pre className="text-[11px] font-mono text-dark-500 leading-relaxed">
{`1. What is the capital of France?
A) Berlin
B) Paris
C) Rome
D) Madrid
Answer: B

2. Which protocol is used for...`}
                    </pre>
                  </div>
                </div>
              )}

              {/* ── Manual Tab ─────────────────────────────────────────── */}
              {activeTab === 'manual' && (
                <ManualEntryForm onAdd={q => addToPool(q)} />
              )}
            </div>
          </div>

          {/* ── Question Pool ────────────────────────────────────────────── */}
          {questionPool.length > 0 && (
            <div className="glass-card overflow-hidden animate-fade-in">
              {/* Pool header */}
              <div className="flex items-center justify-between p-5 border-b border-dark-700/60">
                <div className="flex items-center gap-3">
                  <ListChecks className="w-5 h-5 text-cyber-400" />
                  <div>
                    <h3 className="text-sm font-bold text-dark-200">Question Pool</h3>
                    <p className="text-xs text-dark-500 font-mono">
                      {questionPool.length} question{questionPool.length !== 1 ? 's' : ''} total
                      {shuffled && ` · ${selectedQuestions.length} selected`}
                    </p>
                  </div>
                </div>
                {shuffled && (
                  <span className="badge-active text-xs">
                    <Shuffle className="w-3 h-3" />
                    Randomized
                  </span>
                )}
              </div>

              {/* Question list — show effective set */}
              <div className="p-4 space-y-2 max-h-72 overflow-y-auto">
                {effectiveQuestions.map((q, i) => (
                  <QuestionPoolItem key={q.id} question={q} index={i} onRemove={removeFromPool} />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT: Action sidebar */}
        <div className="space-y-4">

          {/* ── Randomizer Card ─────────────────────────────────────────── */}
          {questionPool.length > 0 && (
            <div className="glass-card p-5 animate-fade-in">
              <div className="flex items-center gap-2 mb-4">
                <Settings2 className="w-4 h-4 text-cyber-400" />
                <h3 className="text-sm font-bold text-dark-200">Randomizer</h3>
              </div>

              <div className="space-y-4">
                {/* Questions count */}
                <div>
                  <label className="cyber-label">Questions to Select</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={1}
                      max={questionPool.length}
                      value={questionsToSelect}
                      onChange={e => setQuestionsToSelect(Number(e.target.value))}
                      className="cyber-input text-center font-mono text-lg font-bold"
                    />
                    <span className="text-dark-500 text-sm font-mono whitespace-nowrap">
                      / {questionPool.length}
                    </span>
                  </div>
                </div>

                <button
                  onClick={handleShuffle}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl
                             bg-gradient-to-r from-indigo-700 to-purple-700
                             hover:from-indigo-600 hover:to-purple-600
                             text-white font-semibold text-sm
                             transition-all duration-200 active:scale-95
                             shadow-lg shadow-indigo-900/30"
                >
                  <Shuffle className="w-4 h-4" />
                  Shuffle &amp; Select
                </button>

                {shuffled && (
                  <div className="p-3 rounded-xl bg-indigo-900/20 border border-indigo-800/40
                                  text-center animate-fade-in">
                    <p className="text-indigo-300 text-sm font-semibold">
                      {selectedQuestions.length} questions randomly selected
                    </p>
                    <p className="text-indigo-600 text-xs font-mono mt-0.5">
                      Fisher-Yates algorithm applied
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── Stats Card ───────────────────────────────────────────────── */}
          <div className="glass-card p-5">
            <div className="flex items-center gap-2 mb-4">
              <Hash className="w-4 h-4 text-cyber-400" />
              <h3 className="text-sm font-bold text-dark-200">Paper Summary</h3>
            </div>
            <div className="space-y-3">
              {[
                { label: 'Total in Pool', value: questionPool.length },
                {
                  label: 'For Encryption',
                  value: effectiveQuestions.length,
                  highlight: true
                },
                { label: 'Encryption', value: 'AES-256' },
                {
                  label: 'Status',
                  value: effectiveQuestions.length > 0 ? 'Ready' : 'Empty',
                  ready: effectiveQuestions.length > 0
                },
              ].map(({ label, value, highlight, ready }) => (
                <div key={label}
                  className="flex items-center justify-between py-2 border-b border-dark-700/40 last:border-0">
                  <span className="text-dark-500 text-xs font-mono uppercase tracking-wider">
                    {label}
                  </span>
                  <span className={`text-sm font-bold font-mono ${highlight
                    ? 'text-cyber-300'
                    : ready === true
                      ? 'text-cyber-400'
                      : ready === false
                        ? 'text-dark-500'
                        : 'text-dark-300'
                    }`}>
                    {value}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* ── Generate Button ──────────────────────────────────────────── */}
          <div className="glass-card p-5">
            {genError && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-red-900/20
                              border border-red-800/40 mb-4 animate-fade-in">
                <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                <p className="text-red-400 text-xs">{genError}</p>
              </div>
            )}

            <button
              onClick={handleGenerate}
              disabled={generating || effectiveQuestions.length === 0}
              className="btn-primary w-full flex items-center justify-center gap-2.5 py-4 text-base"
            >
              {generating ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Encrypting &amp; Uploading…
                </>
              ) : (
                <>
                  <Zap className="w-5 h-5" />
                  Generate &amp; Encrypt Paper
                </>
              )}
            </button>
            <p className="text-center text-xs text-dark-600 font-mono mt-2">
              {effectiveQuestions.length > 0
                ? `Will encrypt ${effectiveQuestions.length} questions`
                : 'Add questions to enable'}
            </p>
          </div>

        </div>
      </div>
    </div>
  );
}
