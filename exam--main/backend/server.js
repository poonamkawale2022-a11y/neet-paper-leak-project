const express = require('express');
const cors = require('cors');

const app = express();
const PORT = 5000;

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(cors({
  // Allow local dev + any Vercel preview/prod domain
  origin: [
    'http://localhost:5173',
    'http://localhost:3000',
    /\.vercel\.app$/,
  ],
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json());

// ─── In-Memory Database ────────────────────────────────────────────────────────
// Format: { appId: string, paperData: string (encrypted), status: 'active' | 'expired', createdAt: Date }
const examsDB = [];

// ─── Helper ───────────────────────────────────────────────────────────────────
const findExam = (appId) => examsDB.find(e => e.appId === appId);

// ─── Routes ───────────────────────────────────────────────────────────────────

/**
 * POST /api/exams
 * Store a newly created encrypted exam.
 * Body: { appId, paperData, status }
 */
app.post('/api/exams', (req, res) => {
  const { appId, paperData, status } = req.body;

  if (!appId || !paperData || !status) {
    return res.status(400).json({
      success: false,
      message: 'Missing required fields: appId, paperData, status',
    });
  }

  // Prevent duplicate appIds
  if (findExam(appId)) {
    return res.status(409).json({
      success: false,
      message: `Exam with ID ${appId} already exists.`,
    });
  }

  const newExam = {
    appId,
    paperData,
    status,
    createdAt: new Date().toISOString(),
    submittedAt: null,
  };

  examsDB.push(newExam);

  console.log(`[EXAM CREATED] AppID: ${appId} | Status: ${status} | Time: ${newExam.createdAt}`);

  return res.status(201).json({
    success: true,
    message: 'Exam created and encrypted paper stored securely.',
    appId,
    createdAt: newExam.createdAt,
  });
});

/**
 * GET /api/exams/:appId
 * Fetch the exam record for a given Application ID.
 */
app.get('/api/exams/:appId', (req, res) => {
  const { appId } = req.params;
  const exam = findExam(appId);

  if (!exam) {
    return res.status(404).json({
      success: false,
      message: `No exam found for Application ID: ${appId}`,
    });
  }

  console.log(`[EXAM ACCESSED] AppID: ${appId} | Status: ${exam.status}`);

  return res.status(200).json({
    success: true,
    data: {
      appId: exam.appId,
      paperData: exam.paperData,
      status: exam.status,
      createdAt: exam.createdAt,
    },
  });
});

/**
 * POST /api/exams/:appId/submit
 * Mark an exam as 'expired' (key burned after submission).
 */
app.post('/api/exams/:appId/submit', (req, res) => {
  const { appId } = req.params;
  const exam = findExam(appId);

  if (!exam) {
    return res.status(404).json({
      success: false,
      message: `No exam found for Application ID: ${appId}`,
    });
  }

  if (exam.status === 'expired') {
    return res.status(410).json({
      success: false,
      message: 'This exam has already been submitted. Key already burned.',
    });
  }

  exam.status = 'expired';
  exam.submittedAt = new Date().toISOString();

  console.log(`[EXAM SUBMITTED] AppID: ${appId} | Key BURNED at: ${exam.submittedAt}`);

  return res.status(200).json({
    success: true,
    message: 'Exam submitted. Key burned. Access permanently revoked.',
    submittedAt: exam.submittedAt,
  });
});

/**
 * GET /api/health
 * Health check endpoint
 */
app.get('/api/health', (req, res) => {
  res.json({
    status: 'operational',
    service: 'Zero-Trust Exam System API',
    timestamp: new Date().toISOString(),
    activeExams: examsDB.filter(e => e.status === 'active').length,
    totalExams: examsDB.length,
  });
});

// ─── Start Server (local dev only) ──────────────────────────────────────────
// When imported by Vercel's serverless runtime (api/index.js),
// require.main !== module so listen() is NOT called.
if (require.main === module) {
  app.listen(PORT, () => {
    console.log('');
    console.log('╔══════════════════════════════════════════════╗');
    console.log('║     ZERO-TRUST EXAM SYSTEM - BACKEND API     ║');
    console.log('╠══════════════════════════════════════════════╣');
    console.log(`║  Server running on : http://localhost:${PORT}    ║`);
    console.log('║  Database          : In-Memory (volatile)    ║');
    console.log('║  Encryption        : AES (Client-Side)       ║');
    console.log('║  Status            : OPERATIONAL             ║');
    console.log('╚══════════════════════════════════════════════╝');
    console.log('');
  });
}

// Export for Vercel serverless + testing
module.exports = app;
