import { NextResponse } from "next/server";
import { especificacaoAberta } from "@/lib/openapi";

export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json(especificacaoAberta());
}
