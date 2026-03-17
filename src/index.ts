import fs from 'node:fs';
import path from 'node:path';
import type { ApiSpec } from './types.js';
import { runOrchestrator } from './orchestrator.js';

// 1. Validate environment
if (!process.env.OPENAI_API_KEY) {
  console.error('[ERROR] OPENAI_API_KEY environment variable is not set.');
  process.exit(1);
}

// 2. Read spec.json
const specPath = path.join(process.cwd(), 'spec.json');
let spec: ApiSpec;

try {
  const raw = fs.readFileSync(specPath, 'utf-8');
  spec = JSON.parse(raw) as ApiSpec;
} catch (err) {
  console.error(`[ERROR] Failed to read spec.json at ${specPath}: ${(err as Error).message}`);
  process.exit(1);
}

// 3. Validate required fields
if (!spec.name) {
  console.error('[ERROR] spec.json is missing required field: name');
  process.exit(1);
}
if (!spec.base_url) {
  console.error('[ERROR] spec.json is missing required field: base_url');
  process.exit(1);
}
if (!spec.endpoints || !Array.isArray(spec.endpoints) || spec.endpoints.length === 0) {
  console.error('[ERROR] spec.json is missing required field: endpoints (must be a non-empty array)');
  process.exit(1);
}

console.error(`[INFO] Starting AI Integration Agent for: ${spec.name}`);

// 4. Run orchestrator
try {
  const output = await runOrchestrator(spec);
  console.log(output);
} catch (err) {
  console.error('[ERROR]', (err as Error).message);
  process.exit(1);
}
