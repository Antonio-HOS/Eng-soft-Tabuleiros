import { z } from "zod";
import { interpretarPosicao } from "@/domain/coordenadas";
import { ErroDeRegra } from "@/domain/erros";
import { TIPOS_DE_JOGO, type Jogada, type Posicao } from "@/domain/tipos";

const posicao = z.union([
  z.string().trim().min(2),
  z.object({
    linha: z.number().int(),
    coluna: z.number().int(),
  }),
]);

export const esquemaCriarPartida = z.object({
  tipo: z.enum(TIPOS_DE_JOGO),
  variante: z.string().trim().min(1).max(40).optional(),
  jogadores: z
    .array(
      z.object({
        nome: z.string().trim().min(1, "Informe o nome do jogador.").max(40, "Use no máximo 40 caracteres."),
      }),
    )
    .min(2, "Informe pelo menos dois jogadores.")
    .max(4, "Este sistema aceita no máximo quatro jogadores."),
});

export const esquemaJogada = z.object({
  jogadorId: z.string().trim().min(1, "Informe o jogador."),
  origem: posicao.optional(),
  destino: posicao.optional(),
  pecaId: z.string().trim().min(1).optional(),
  acao: z.enum(["rolar", "mover"]).optional(),
});

export function normalizarJogada(entrada: z.infer<typeof esquemaJogada>): Jogada {
  try {
    return {
      jogadorId: entrada.jogadorId,
      origem: entrada.origem ? interpretarPosicao(entrada.origem as Posicao | string) : undefined,
      destino: entrada.destino ? interpretarPosicao(entrada.destino as Posicao | string) : undefined,
      pecaId: entrada.pecaId,
      acao: entrada.acao,
    };
  } catch (erro) {
    if (erro instanceof ErroDeRegra) throw erro;
    throw new ErroDeRegra("Não foi possível ler a jogada.");
  }
}
