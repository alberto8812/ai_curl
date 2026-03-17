import type { ApiSpec, ExecutionResult } from './types.js';
import { generateCode, fixCode } from './llm-client.js';
import { execute } from './executor.js';

const MAX_ATTEMPTS = 3;

export async function runOrchestrator(spec: ApiSpec): Promise<string> {
  let code = await generateCode(spec);

  let lastResult: ExecutionResult | undefined;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    console.error(`[attempt ${attempt}/${MAX_ATTEMPTS}] Executing generated code...`);
    const result = execute(code);
    lastResult = result;

    if (result.success) {
      return result.stdout;
    }

    if (attempt === MAX_ATTEMPTS) {
      throw new Error(
        `Integration failed after ${MAX_ATTEMPTS} attempts.\nLast error:\n${result.stderr || result.stdout}`
      );
    }

    const errorMsg = result.stderr || result.stdout || 'Unknown error';
    console.error(`[attempt ${attempt}/${MAX_ATTEMPTS}] Execution failed. Requesting fix from LLM...`);
    code = await fixCode(code, errorMsg, spec);
  }

  // Unreachable — loop always returns or throws
  throw new Error(
    `Integration failed after ${MAX_ATTEMPTS} attempts.\nLast error:\n${lastResult?.stderr || lastResult?.stdout || 'Unknown error'}`
  );
}
