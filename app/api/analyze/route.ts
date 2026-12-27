import { NextResponse } from "next/server"
import { analyzeStream, type StreamPayload } from "@/lib/truth-engine/ai-analyzer"

export async function POST(request: Request) {
  let payload: unknown
  try {
    payload = await request.json()
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 })
  }

  const dataStream =
    typeof payload === "object" && payload !== null && "dataStream" in payload
      ? (payload as { dataStream?: unknown }).dataStream
      : undefined

  if (
    dataStream === undefined ||
    dataStream === null ||
    (typeof dataStream !== "string" && (typeof dataStream !== "object" || Array.isArray(dataStream)))
  ) {
    return NextResponse.json({ error: "Missing dataStream payload." }, { status: 400 })
  }

  const { httpStatus, ...body } = analyzeStream(dataStream as string | StreamPayload)
  return NextResponse.json(body, { status: httpStatus })
}
