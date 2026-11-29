import { ErroDeRegra } from "@/domain/erros";
import type { FimDeJogo, Jogador } from "@/domain/tipos";

export type Grade = (string | null)[][];

/**
 * Strategy do jogo da velha: o critério de término pode ser trocado
 * sem alterar a grade, o turno ou a forma de marcar uma casa.
 */
export interface EstrategiaJogoDaVelha {
  readonly nome: string;
  readonly descricao: string;
  avaliar(casas: Grade, jogadores: Jogador[]): FimDeJogo;
}

const LINHAS = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export function simboloVencedor(casas: Grade): string | null {
  const plano = casas.flat();
  for (const [a, b, c] of LINHAS) {
    const primeiro = plano[a];
    if (primeiro && primeiro === plano[b] && primeiro === plano[c]) {
      return primeiro;
    }
  }
  return null;
}

export class VitoriaClassica implements EstrategiaJogoDaVelha {
  readonly nome = "classica";
  readonly descricao = "Quem completar uma linha, coluna ou diagonal vence. Grade cheia sem isso é empate.";

  avaliar(casas: Grade, jogadores: Jogador[]): FimDeJogo {
    const simbolo = simboloVencedor(casas);
    if (simbolo) {
      const vencedor = jogadores.find((jogador) => jogador.simbolo === simbolo);
      return {
        acabou: true,
        vencedorId: vencedor?.id,
        mensagem: `${vencedor?.nome ?? simbolo} completou uma linha e venceu.`,
      };
    }
    if (casas.flat().every((casa) => casa)) {
      return { acabou: true, empate: true, mensagem: "A grade encheu sem vencedor." };
    }
    return { acabou: false };
  }
}

export class VitoriaInvertida implements EstrategiaJogoDaVelha {
  readonly nome = "invertida";
  readonly descricao = "Variante misère: quem completar uma linha, coluna ou diagonal perde.";

  avaliar(casas: Grade, jogadores: Jogador[]): FimDeJogo {
    const simbolo = simboloVencedor(casas);
    if (simbolo) {
      const perdedor = jogadores.find((jogador) => jogador.simbolo === simbolo);
      const vencedor = jogadores.find((jogador) => jogador.simbolo !== simbolo);
      return {
        acabou: true,
        vencedorId: vencedor?.id,
        mensagem: `${perdedor?.nome ?? simbolo} completou uma linha e perdeu.`,
      };
    }
    if (casas.flat().every((casa) => casa)) {
      return { acabou: true, empate: true, mensagem: "A grade encheu sem uma linha completa." };
    }
    return { acabou: false };
  }
}

export function resolverEstrategiaVelha(variante: string): EstrategiaJogoDaVelha {
  if (variante === "classica") return new VitoriaClassica();
  if (variante === "invertida") return new VitoriaInvertida();
  throw new ErroDeRegra(`Variante de jogo da velha desconhecida: ${variante}.`);
}
