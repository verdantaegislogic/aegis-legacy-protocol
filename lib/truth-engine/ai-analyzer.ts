import { timingSafeEqual } from "node:crypto"

export type StreamPayload = {
  text?: string
  actionType?: string
  authToken?: string
  instruction?: string
  [key: string]: unknown
}

export type RiskEvaluation = {
  riskScore: number
  actionRecommended: "ISOLATE_STREAM" | "PROCEED"
  flags: {
    anomalyDetected: boolean
    spoofProbability: number
  }
}

export type AnalysisResult =
  | {
      httpStatus: 200
      processedBy: string
      timestamp: number
      status: "ANALYZED"
      evaluation: RiskEvaluation
      handshakeVerified: boolean
    }
  | {
      httpStatus: 200
      status: "AUTOMATION_ADVISORY"
      targetModule: "spam-shield.ts" | "proof-of-reality.ts"
      recommendation: string
      extractedNumber: string | null
      executionTimestamp: number
    }
  | {
      httpStatus: 401
      status: "REJECTED"
      error: string
    }
  | {
      httpStatus: 503
      status: "UNAVAILABLE"
      error: string
    }

const ENGINE_NAME = "Aegis Core AI"

function verifyAuthToken(providedToken: string, expectedToken: string): boolean {
  const provided = Buffer.from(providedToken, "utf8")
  const expected = Buffer.from(expectedToken, "utf8")
  if (provided.length !== expected.length) {
    return false
  }
  return timingSafeEqual(provided, expected)
}

function evaluateRiskPatterns(payload: StreamPayload): RiskEvaluation {
  const textContent = JSON.stringify(payload).toLowerCase()
  const anomalyDetected = textContent.includes("compromise") || textContent.includes("exploit")
  const spoofProbability = textContent.includes("unknown_source") ? 0.92 : 0.05

  return {
    riskScore: anomalyDetected ? 0.89 : 0.12,
    actionRecommended: anomalyDetected ? "ISOLATE_STREAM" : "PROCEED",
    flags: {
      anomalyDetected,
      spoofProbability,
    },
  }
}

export function analyzeStream(dataStream: string | StreamPayload): AnalysisResult {
  const payload: StreamPayload = typeof dataStream === "string" ? { text: dataStream } : dataStream

  if (payload.actionType === "AUTOMATION_TASK") {
    const configuredToken = process.env.AEGIS_AUTH_TOKEN?.trim()
    if (!configuredToken) {
      return {
        httpStatus: 503,
        status: "UNAVAILABLE",
        error: "Automation endpoint is disabled until AEGIS_AUTH_TOKEN is configured.",
      }
    }

    if (typeof payload.authToken !== "string" || !verifyAuthToken(payload.authToken, configuredToken)) {
      return {
        httpStatus: 401,
        status: "REJECTED",
        error: "Access Denied: Invalid security handshake token.",
      }
    }

    const instruction = typeof payload.instruction === "string" ? payload.instruction : ""
    const lower = instruction.toLowerCase()
    if (lower.includes("spam") || lower.includes("number")) {
      const matched = instruction.match(/\+?\d[\d\s\-()]{5,}/)?.[0]?.trim() ?? null
      return {
        httpStatus: 200,
        status: "AUTOMATION_ADVISORY",
        targetModule: "spam-shield.ts",
        recommendation: "Review and register the flagged phone number via the SpamShield filter.",
        extractedNumber: matched,
        executionTimestamp: Date.now(),
      }
    }

    return {
      httpStatus: 200,
      status: "AUTOMATION_ADVISORY",
      targetModule: "proof-of-reality.ts",
      recommendation: "Review Proof of Reality verification parameters before applying changes.",
      extractedNumber: null,
      executionTimestamp: Date.now(),
    }
  }

  return {
    httpStatus: 200,
    processedBy: ENGINE_NAME,
    timestamp: Date.now(),
    status: "ANALYZED",
    evaluation: evaluateRiskPatterns(payload),
    handshakeVerified: true,
  }
}
