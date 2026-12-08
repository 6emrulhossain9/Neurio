'use client';

import { CodingExercise } from './types';
import { evaluatePythonExercise, EvaluationResult } from './pythonEvaluator';

let activeWorker: Worker | null = null;
let requestCounter = 0;

function getOrCreateWorker(): Worker | null {
  if (typeof window === 'undefined' || typeof Worker === 'undefined') {
    return null;
  }
  if (!activeWorker) {
    try {
      activeWorker = new Worker(new URL('./python.worker.ts', import.meta.url));
    } catch {
      return null;
    }
  }
  return activeWorker;
}

export function terminatePythonWorker(): void {
  if (activeWorker) {
    activeWorker.terminate();
    activeWorker = null;
  }
}

/**
 * Executes learner Python code inside an isolated Web Worker with a hard
 * wall-clock watchdog so even pathological inputs can never freeze the UI.
 */
export function evaluatePythonExerciseAsync(
  code: string,
  exercise: CodingExercise,
  timeoutMs = 1500
): Promise<EvaluationResult> {
  const worker = getOrCreateWorker();
  if (!worker) {
    // Safe fallback when Web Workers are unavailable (still uses pure AST sandbox)
    return Promise.resolve(evaluatePythonExercise(code, exercise));
  }

  return new Promise<EvaluationResult>((resolve) => {
    requestCounter += 1;
    const reqId = requestCounter;
    let settled = false;

    const cleanup = () => {
      worker.removeEventListener('message', onMessage);
      worker.removeEventListener('error', onError);
      window.clearTimeout(timer);
    };

    const onMessage = (event: MessageEvent<{ id: number; result: EvaluationResult }>) => {
      if (settled || event.data?.id !== reqId) return;
      settled = true;
      cleanup();
      resolve(event.data.result);
    };

    const onError = () => {
      if (settled) return;
      settled = true;
      cleanup();
      terminatePythonWorker();
      resolve({
        passedAll: false,
        results: [],
        syntaxError: 'The code sandbox encountered an unexpected runtime error.',
        feedback: 'Check your Python syntax and try running your tests again.',
      });
    };

    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      terminatePythonWorker();
      resolve({
        passedAll: false,
        results: [],
        syntaxError: 'Execution timed out after 1.5 seconds. Check for an infinite loop.',
        feedback: 'Your code took too long to finish — check loop conditions so they terminate.',
      });
    }, timeoutMs);

    worker.addEventListener('message', onMessage);
    worker.addEventListener('error', onError);
    worker.postMessage({ id: reqId, code, exercise });
  });
}
