import { NextResponse } from "next/server";
import { esquemaCriarPartida } from "@/lib/esquemas";
import { respostaDeErro } from "@/lib/http";
import { obterServico } from "@/lib/container";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json(await obterServico().listar());
  } catch (erro) {
    return respostaDeErro(erro);
  }
}

export async function POST(requisicao: Request) {
  try {
    const corpo = esquemaCriarPartida.parse(await requisicao.json());
    const partida = await obterServico().criar(corpo);
    return NextResponse.json(partida, { status: 201 });
  } catch (erro) {
    return respostaDeErro(erro);
  }
}
