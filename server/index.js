import dotenv from 'dotenv';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createAssistantApp } from './app.js';

// Load .env first, then .env.local overrides if present (keeps GEMINI_API_KEY strictly server-side)
dotenv.config({ path: '.env' });
dotenv.config({ path: '.env.local', override: true });

const PORT = Number(process.env.PORT || 8787);
const app = createAssistantApp(process.env);
const keyLoaded = Boolean((process.env.GEMINI_API_KEY || '').trim());
const modelName = (process.env.GEMINI_MODEL || 'gemini-3.5-flash').trim();

// Serve built production frontend from dist/ if present
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, '..', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
}

app.listen(PORT, () => {
  console.log(`FarmSaathi Assistant API listening on http://localhost:${PORT}`);
  console.log(`Gemini key loaded: ${keyLoaded ? 'yes' : 'no'} (model: ${modelName})`);
});
