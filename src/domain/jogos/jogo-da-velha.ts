import { resolverEstrategiaVelha, type EstrategiaJogoDaVelha, type Grade } from "@/domain/estrategias/jogo-da-velha";
import { JogoDeTabuleiro } from "@/domain/jogo-de-tabuleiro";
import { aceita, recusa, type FimDeJogo, type Jogador, type Jogada, type ValidacaoJogada, type VisualGrade } from "@/domain/tipos";

/** Especialização: três símbolos alinhados, com a regra de vitória injetada. */
export class JogoDaVelha extends JogoDeTabuleiro {
  private casas: Grade = gradeVazia();
  private readonly estrategia: EstrategiaJogoDaVelha;

  constructor(jogadores: Jogador[], variante = "classica", estrategia?: EstrategiaJogoDaVelha) {
    super(jogadores, variante);
    this.estrategia = estrategia ?? resolverEstrategiaVelha(variante);
  }

  override tipoDoJogo() {
    return "jogo-da-velha" as const;
  }

  override validarJogada(jogada: Jogada): ValidacaoJogada {
    const destino = jogada.destino;
    if (!destino) return recusa("Informe a casa que deseja marcar.");
    if (destino.linha < 0 || destino.linha > 2 || destino.coluna < 0 || destino.coluna > 2) {
      return recusa("Casa fora do tabuleiro.");
    }
    if (this.casas[destino.linha]?.[destino.coluna]) return recusa("Essa casa já está ocupada.");
    return aceita();
  }

  override verificarFimDeJogo(): FimDeJogo {
    return this.estrategia.avaliar(this.casas, this.jogadores);
  }

  override obterVisual(): VisualGrade {
    const jogador = this.getJogadorDaVez();
    const opcoes =
      this.estadoDaPartida === "em_andamento"
        ? this.casas.flatMap((linha, linhaIndice) =>
            linha.flatMap((casa, coluna) =>
              casa ? [] : [{ destino: { linha: linhaIndice, coluna } }],
            ),
          )
        : [];

    return {
      kind: "grade",
      tamanho: 3,
      brancoEmbaixo: false,
      opcoes,
      casas: this.casas.map((linha) =>
        linha.map((simbolo) => {
          if (!simbolo) return null;
          const dono = this.jogadores.find((item) => item.simbolo === simbolo) ?? jogador;
          return {
            jogadorId: dono.id,
            glifo: simbolo,
            cor: dono.cor,
            texto: dono.texto,
            rotulo: simbolo,
          };
        }),
      ),
    };
  }

  protected override prepararTabuleiro(): void {
    this.casas = gradeVazia();
  }

  protected override aplicarJogada(jogada: Jogada): void {
    const destino = jogada.destino;
    const jogador = this.jogadorPorId(jogada.jogadorId);
    if (!destino || !jogador) return;
    this.casas[destino.linha]![destino.coluna] = jogador.simbolo;
    this.ultimaMensagem = `${jogador.nome} marcou ${jogador.simbolo} na casa ${destino.linha + 1}×${destino.coluna + 1}.`;
  }

  protected override exportarEspecifico() {
    return { casas: this.casas.map((linha) => [...linha]) };
  }

  protected override hidratarEspecifico(dados: unknown): void {
    const casas = (dados as { casas?: Grade } | null)?.casas;
    if (!casas) throw new Error("Estado do jogo da velha sem grade.");
    this.casas = casas.map((linha) => [...linha]);
  }
}

function gradeVazia(): Grade {
  return [
    [null, null, null],
    [null, null, null],
    [null, null, null],
  ];
}
