/**
 * Vercel Serverless Function — API Gateway
 *
 * This file acts as a catch-all handler for all /api/* routes.
 * It imports the Express app from the backend and exports it directly.
 * Vercel's @vercel/node runtime wraps it as a serverless function.
 *
 * NOTE: The in-memory examsDB is scoped to each serverless function instance.
 * Warm lambda instances reuse state, so demos work well. For production,
 * replace examsDB with a persistent store (MongoDB Atlas, PlanetScale, etc.).
 */

const app = require('../backend/server');

module.exports = app;
