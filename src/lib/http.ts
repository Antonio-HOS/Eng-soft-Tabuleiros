import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { ErroDeJogada, ErroDeRegra, ErroNaoEncontrado } from "@/domain/erros";

export function respostaDeErro(erro: unknown) {
  if (erro instanceof ZodError) {
    return NextResponse.json({ erro: erro.issues[0]?.message ?? "Dados inválidos." }, { status: 400 });
  }
  if (erro instanceof ErroNaoEncontrado || erro instanceof ErroDeJogada || erro instanceof ErroDeRegra) {
    return NextResponse.json({ erro: erro.message }, { status: erro.status });
  }
  console.error(erro);
  return NextResponse.json({ erro: "Erro interno ao processar a partida." }, { status: 500 });
}
