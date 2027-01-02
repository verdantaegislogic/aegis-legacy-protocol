import { NextResponse } from "next/server";

export async function GET() {
  const hasGeminiKey = Boolean(process.env.GEMINI_API_KEY);

  return NextResponse.json(
    {
      status: "ok",
      service: "aegis-legacy-protocol",
      timestamp: new Date().toISOString(),
      env: {
        geminiKeyConfigured: hasGeminiKey,
      },
    },
    { status: 200 }
  );
}
