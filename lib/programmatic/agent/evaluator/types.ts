// Phase 18 - Evaluator v1 Types

export interface EvaluatorResult {
  semantic_drift_score: number;
  factuality_score: number;
  structure_score: number;
  clarity_score: number;
  overall_score: number;
  confidence: number; // 0–1 model confidence
  reasons: string[];
}

export interface WeightedScores {
  semantic: number;
  factual: number;
  structure: number;
  clarity: number;
}
