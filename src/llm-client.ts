import OpenAI from 'openai';
import type { ApiSpec } from './types.js';

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const SYSTEM_PROMPT = `You are an expert Node.js developer. Generate a single ESM (.mjs) file using ONLY Node.js built-ins.

Rules:
- NEVER import from any package other than 'node:assert', 'node:fs', 'node:path', 'node:crypto', 'node:url'
- Use native fetch (globally available in Node 22 — no import needed)
- Use top-level await
- Normalize every endpoint response to: { source: string, data: unknown[], normalized_at: string }
  where source = endpoint path, data = array of response items, normalized_at = new Date().toISOString()
- If the API response is an object (not an array), wrap it in an array: [responseObject]
- Retry each fetch up to 3 times with exponential backoff: 1s, 2s, 4s delays before throwing
- After all fetches, include node:assert tests verifying each result has the correct shape:
    assert.ok(result, \`result from \${endpoint} should exist\`);
    assert.strictEqual(typeof result.source, 'string', 'source must be a string');
    assert.ok(Array.isArray(result.data), 'data must be an array');
    assert.strictEqual(typeof result.normalized_at, 'string', 'normalized_at must be a string');
    assert.ok(new Date(result.normalized_at).getTime() > 0, 'normalized_at must be valid ISO date');
- Print the final array of normalized results as JSON to stdout using console.log(JSON.stringify(results, null, 2))
- Output ONLY raw JavaScript — no markdown fences, no explanations, no comments outside the code`;

export function stripFences(raw: string): string {
  return raw
    .replace(/^```(?:javascript|js)?\s*\n?/i, '')
    .replace(/\n?```\s*$/i, '')
    .trim();
}

export async function generateCode(spec: ApiSpec): Promise<string> {
  const userPrompt = `Generate integration code for this API spec:
${JSON.stringify(spec, null, 2)}

The code must:
1. Call each endpoint defined in the spec (method + base_url + path)
2. Retry each fetch up to 3 times with exponential backoff (1s, 2s, 4s) before throwing
3. Normalize each response to { source, data, normalized_at }
4. Include node:assert tests that verify the shape of each normalized result
5. Print all results as a JSON array to stdout`;

  const response = await client.chat.completions.create({
    model: 'gpt-4o-mini',
    temperature: 0,
    max_tokens: 2048,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: userPrompt },
    ],
  });

  const content = response.choices[0]?.message?.content ?? '';
  return stripFences(content);
}

export async function fixCode(code: string, error: string, spec: ApiSpec): Promise<string> {
  const userPrompt = `This integration code failed. Fix it so it passes.

ERROR:
${error}

ORIGINAL SPEC:
${JSON.stringify(spec, null, 2)}

FAILING CODE:
${code}

Output ONLY the corrected JavaScript. No explanation, no markdown fences.`;

  const response = await client.chat.completions.create({
    model: 'gpt-4o-mini',
    temperature: 0,
    max_tokens: 2048,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: userPrompt },
    ],
  });

  const content = response.choices[0]?.message?.content ?? '';
  return stripFences(content);
}
