import { ErroDeRegra } from "@/domain/erros";
import type { Posicao } from "@/domain/tipos";

const COLUNAS = "abcdefgh";

export function algebraico(posicao: Posicao): string {
  const coluna = COLUNAS[posicao.coluna];
  if (!coluna || posicao.linha < 0) {
    return `${posicao.coluna},${posicao.linha}`;
  }
  return `${coluna}${posicao.linha + 1}`;
}

export function interpretarPosicao(valor: Posicao | string): Posicao {
  if (typeof valor !== "string") {
    if (!Number.isInteger(valor.linha) || !Number.isInteger(valor.coluna)) {
      throw new ErroDeRegra("Coordenada inválida.");
    }
    return { linha: valor.linha, coluna: valor.coluna };
  }

  const texto = valor.trim().toLowerCase();
  const coluna = COLUNAS.indexOf(texto[0] ?? "");
  const linha = Number(texto.slice(1)) - 1;
  if (coluna < 0 || !Number.isInteger(linha) || linha < 0 || linha > 7) {
    throw new ErroDeRegra(`Casa inválida: ${valor}. Use a1–h8 ou { linha, coluna }.`);
  }
  return { linha, coluna };
}

export function mesmaCasa(a: Posicao, b: Posicao): boolean {
  return a.linha === b.linha && a.coluna === b.coluna;
}

export function dentroDoTabuleiro(posicao: Posicao, tamanho = 8): boolean {
  return (
    posicao.linha >= 0 &&
    posicao.coluna >= 0 &&
    posicao.linha < tamanho &&
    posicao.coluna < tamanho
  );
}
