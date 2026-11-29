import { NextResponse } from "next/server";
import { catalogoJogos } from "@/domain/catalogo";

export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json(catalogoJogos());
}
