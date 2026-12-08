/// <reference lib="webworker" />

import { CodingExercise } from './types';
import { evaluatePythonExercise, EvaluationResult } from './pythonEvaluator';

interface WorkerRequest {
  id: number;
  code: string;
  exercise: CodingExercise;
}

interface WorkerResponse {
  id: number;
  result: EvaluationResult;
}

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const { id, code, exercise } = event.data;
  const result = evaluatePythonExercise(code, exercise);
  const response: WorkerResponse = { id, result };
  self.postMessage(response);
};
