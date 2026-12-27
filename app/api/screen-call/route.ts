import { NextResponse } from "next/server"
import { getSpamShield } from "@/lib/truth-engine/spam-shield"

export async function POST(request: Request) {
  let payload: unknown
  try {
    payload = await request.json()
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 })
  }

  const incomingNumber =
    typeof payload === "object" && payload !== null && "incomingNumber" in payload
      ? (payload as { incomingNumber?: unknown }).incomingNumber
      : undefined

  if (typeof incomingNumber !== "string" || !incomingNumber.trim()) {
    return NextResponse.json({ error: "Missing incomingNumber parameter." }, { status: 400 })
  }

  const isSpamDetected = getSpamShield().isSpam(incomingNumber)

  return NextResponse.json({
    status: "SUCCESS",
    verified: !isSpamDetected,
    action: isSpamDetected ? "DROP_CALL" : "ALLOW_CALL",
    timestamp: Date.now(),
  })
}
