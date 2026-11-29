import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ status: "ok", banco: "postgres" });
  } catch {
    return NextResponse.json(
      { status: "indisponivel", banco: "postgres", erro: "Não foi possível consultar o Postgres." },
      { status: 503 },
    );
  }
}
