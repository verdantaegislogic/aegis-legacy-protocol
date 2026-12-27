import { NextResponse } from "next/server"
import { verifyRealitySignature, type RealityMetadata } from "@/lib/truth-engine/proof-of-reality"

export async function POST(request: Request) {
  let payload: unknown
  try {
    payload = await request.json()
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 })
  }

  const metadata =
    typeof payload === "object" && payload !== null && "metadata" in payload
      ? (payload as { metadata?: unknown }).metadata
      : undefined

  if (typeof metadata !== "object" || metadata === null || Array.isArray(metadata)) {
    return NextResponse.json(
      { error: "Missing metadata block for validation." },
      { status: 400 },
    )
  }

  const result = verifyRealitySignature(metadata as RealityMetadata)
  return NextResponse.json(result)
}
