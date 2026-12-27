import { NextResponse } from "next/server"

export async function GET() {
  return NextResponse.json({
    protocol: "Aegis Legacy Protocol",
    status: "OPERATIONAL",
    engines: ["SpamShield", "ProofOfReality", "AI-Analyzer"],
    timestamp: Date.now(),
  })
}
