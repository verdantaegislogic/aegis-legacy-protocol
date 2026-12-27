import { createHash, timingSafeEqual } from "node:crypto"

export const MAX_LATENCY_MS = 5000

export type RealityMetadata = {
  timestamp?: number
  originSecureNode?: boolean
  originNodeId?: string
  rawPayload?: string
  integrityHash?: string
}

export type RealityChecks = {
  latencyThresholdValid: boolean
  originSignatureVerified: boolean
  integrityHashPassed: boolean
}

export type RealityVerificationResult = {
  engine: string
  verified: boolean
  confidenceScore: string
  status: "REALTIME_VERIFIED" | "INTEGRITY_FAULT_DETECTED"
  checks: RealityChecks
  computedHash: string | null
  timestamp: number
}

const ENGINE_NAME = "Reality Verification Matrix"

export function computeSha256Hex(payload: string): string {
  return createHash("sha256").update(payload, "utf8").digest("hex")
}

function hashesEqual(left: string, right: string): boolean {
  const normalizedLeft = left.trim().toLowerCase()
  const normalizedRight = right.trim().toLowerCase()
  if (!/^[a-f0-9]{64}$/.test(normalizedLeft) || !/^[a-f0-9]{64}$/.test(normalizedRight)) {
    return false
  }
  return timingSafeEqual(Buffer.from(normalizedLeft, "hex"), Buffer.from(normalizedRight, "hex"))
}

export function verifyRealitySignature(metadata: RealityMetadata): RealityVerificationResult {
  const now = Date.now()
  const eventTime = metadata.timestamp

  const latencyThresholdValid =
    typeof eventTime === "number" &&
    Number.isFinite(eventTime) &&
    now - eventTime >= 0 &&
    now - eventTime <= MAX_LATENCY_MS

  const originSignatureVerified =
    metadata.originSecureNode === true &&
    (typeof metadata.originNodeId !== "string" || metadata.originNodeId.trim().length > 0)

  const computedHash =
    typeof metadata.rawPayload === "string" ? computeSha256Hex(metadata.rawPayload) : null

  const integrityHashPassed =
    computedHash !== null &&
    typeof metadata.integrityHash === "string" &&
    hashesEqual(computedHash, metadata.integrityHash)

  const checks: RealityChecks = {
    latencyThresholdValid,
    originSignatureVerified,
    integrityHashPassed,
  }

  const totalChecks = Object.keys(checks).length
  const passingMetrics = Object.values(checks).filter(Boolean).length
  const verified = passingMetrics === totalChecks || (integrityHashPassed && latencyThresholdValid)

  return {
    engine: ENGINE_NAME,
    verified,
    confidenceScore: (passingMetrics / totalChecks).toFixed(2),
    status: verified ? "REALTIME_VERIFIED" : "INTEGRITY_FAULT_DETECTED",
    checks,
    computedHash,
    timestamp: now,
  }
}
