export type IntegrityCheckStage =
  | "SOURCE_AUTHENTICATION"
  | "CONSENSUS_FILTERING"
  | "VALIDATOR_SEAL";

export type AgentRole = "VIGIL" | "VALIDATOR" | "EXECUTIVE";

export interface TruthEngineCheckResult {
  stage: IntegrityCheckStage;
  passed: boolean;
  confidence: number; // 0 to 1
  notes?: string;
}

export interface TruthEngineVerificationResponse {
  ok: boolean;
  claimId: string;
  integrityScore: number; // 0 to 100
  checks: TruthEngineCheckResult[];
  activeAgent: AgentRole;
  timestamp: string;
  sealed: boolean;
}
