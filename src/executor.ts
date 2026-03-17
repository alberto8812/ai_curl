import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type { ExecutionResult } from './types.js';

export function execute(code: string): ExecutionResult {
  const id = crypto.randomUUID();
  const filePath = path.join(process.cwd(), 'tmp', `${id}.mjs`);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, code, 'utf-8');

  try {
    const stdout = execSync(`node ${filePath}`, {
      encoding: 'utf-8',
      stdio: 'pipe',
      timeout: 30_000,
      env: process.env,
    });
    return { success: true, stdout, stderr: '', exitCode: 0 };
  } catch (err: unknown) {
    const e = err as { stdout?: string; stderr?: string; message?: string; status?: number; killed?: boolean };
    if (e.killed === true) {
      return { success: false, stdout: e.stdout ?? '', stderr: 'execution timed out', exitCode: 1 };
    }
    return {
      success: false,
      stdout: e.stdout ?? '',
      stderr: e.stderr ?? e.message ?? '',
      exitCode: e.status ?? 1,
    };
  } finally {
    try { fs.unlinkSync(filePath); } catch { /* ignore */ }
  }
}
