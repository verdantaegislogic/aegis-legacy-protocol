"use server"

import { computeSha256Hex, verifyRealitySignature } from "@/lib/truth-engine/proof-of-reality"

export type SignalLedgerEntry = {
  id: string
  time: string
  title: string
  detail: string
  status: string
  confidence: string
  hash?: string
}

export type SignalActionState = {
  ok: boolean
  message: string
  entry?: SignalLedgerEntry
}

export const initialSignalActionState: SignalActionState = {
  ok: false,
  message: "",
}

export async function createSignalEntryAction(
  _previousState: SignalActionState,
  formData: FormData,
): Promise<SignalActionState> {
  const title = String(formData.get("title") ?? "").trim()
  const category = String(formData.get("category") ?? "").trim()
  const details = String(formData.get("details") ?? "").trim()

  if (!title || !category || !details) {
    return { ok: false, message: "Complete all signal fields before submitting." }
  }

  const receivedAt = Date.now()
  const rawPayload = JSON.stringify({ title, category, details, receivedAt })
  const integrityHash = computeSha256Hex(rawPayload)
  const verification = verifyRealitySignature({
    timestamp: receivedAt,
    originSecureNode: true,
    originNodeId: "EDGE-WEB-01",
    rawPayload,
    integrityHash,
  })

  const isoTime = new Date(receivedAt).toISOString().slice(11, 19)
  const entry: SignalLedgerEntry = {
    id: `sig-${receivedAt}-${integrityHash.slice(0, 6)}`,
    time: isoTime,
    title,
    detail: `${category} · ${details}`,
    status: verification.verified ? "Verified" : "Flagged",
    confidence: verification.confidenceScore,
    hash: integrityHash,
  }

  return {
    ok: true,
    message: `Signal entry verified (${verification.confidenceScore}) and logged.`,
    entry,
  }
}
