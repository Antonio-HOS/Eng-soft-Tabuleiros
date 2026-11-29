import { describe, expect, it } from "vitest";
import { JogoDeTabuleiro } from "@/domain/jogo-de-tabuleiro";
import { aceita, recusa, type FimDeJogo, type Jogada, type ValidacaoJogada, type VisualGrade } from "@/domain/tipos";
import { dupla } from "../ajudantes";

class JogoSonda extends JogoDeTabuleiro {
  ordem: string[] = [];
  repetir = false;
  fim: FimDeJogo = { acabou: false };
  aceitar = true;

  override tipoDoJogo() {
    return "jogo-da-velha" as const;
  }

  override validarJogada(): ValidacaoJogada {
    this.ordem.push("validar");
    return this.aceitar ? aceita() : recusa("Jogada recusada pela regra.");
  }

  override verificarFimDeJogo(): FimDeJogo {
    this.ordem.push("verificar");
    return this.fim;
  }

  override obterVisual(): VisualGrade {
    return { kind: "grade", tamanho: 1, brancoEmbaixo: false, casas: [[null]], opcoes: [] };
  }

  protected override prepararTabuleiro(): void {
    this.ordem.push("preparar");
  }

  protected override aplicarJogada(_jogada: Jogada): void {
    this.ordem.push("aplicar");
  }

  protected override exportarEspecifico() {
    return { marca: true };
  }

  protected override hidratarEspecifico(): void {
    this.ordem.push("hidratar");
  }

  protected override manterTurno(): boolean {
    return this.repetir;
  }
}

describe("JogoDeTabuleiro — generalização e Template Method", () => {
  it("inicia a partida preparando o tabuleiro e entregando o turno ao primeiro jogador", () => {
    const [ana] = dupla();
    const jogo = new JogoSonda(dupla(), "classica");
    jogo.iniciarPartida();

    expect(jogo.getEstadoDaPartida()).toBe("em_andamento");
    expect(jogo.getJogadorDaVez().id).toBe(ana.id);
    expect(jogo["ordem"]).toEqual(["preparar"]);
  });

  it("executa validar, aplicar e verificar nessa ordem", () => {
    const [ana] = dupla();
    const jogo = new JogoSonda(dupla(), "classica");
    jogo.iniciarPartida();
    jogo.ordem = [];

    const resultado = jogo.realizarJogada({ jogadorId: ana.id });

    expect(resultado.valida).toBe(true);
    expect(jogo.ordem).toEqual(["validar", "aplicar", "verificar"]);
    expect(jogo.getJogadorDaVez().id).toBe("bruno");
  });

  it("não aplica nem verifica uma jogada recusada", () => {
    const [ana] = dupla();
    const jogo = new JogoSonda(dupla(), "classica");
    jogo.iniciarPartida();
    jogo.aceitar = false;
    jogo.ordem = [];

    const resultado = jogo.realizarJogada({ jogadorId: ana.id });

    expect(resultado.valida).toBe(false);
    expect(resultado.mensagem).toBe("Jogada recusada pela regra.");
    expect(jogo.ordem).toEqual(["validar"]);
    expect(jogo.getJogadorDaVez().id).toBe(ana.id);
  });

  it("recusa jogada fora do turno e partida já encerrada", () => {
    const jogo = new JogoSonda(dupla(), "classica");
    jogo.iniciarPartida();

    expect(jogo.realizarJogada({ jogadorId: "bruno" }).mensagem).toMatch(/turno/);

    jogo.fim = { acabou: true, vencedorId: "ana", mensagem: "Fim." };
    jogo.realizarJogada({ jogadorId: "ana" });
    const depois = jogo.realizarJogada({ jogadorId: "bruno" });
    expect(depois.valida).toBe(false);
    expect(jogo.getEstadoDaPartida()).toBe("finalizada");
  });

  it("não troca o turno quando o gancho manterTurno pede continuação", () => {
    const jogo = new JogoSonda(dupla(), "classica");
    jogo.iniciarPartida();
    jogo.repetir = true;

    jogo.realizarJogada({ jogadorId: "ana" });

    expect(jogo.getJogadorDaVez().id).toBe("ana");
  });

  it("marca empate sem vencedor e preserva o estado ao hidratar", () => {
    const jogo = new JogoSonda(dupla(), "classica");
    jogo.iniciarPartida();
    jogo.fim = { acabou: true, empate: true, mensagem: "Empate forçado." };

    const resultado = jogo.realizarJogada({ jogadorId: "ana" });
    const estado = jogo.exportarEstado();
    const outro = new JogoSonda(dupla(), "classica");
    outro.hidratar(estado);

    expect(resultado.estadoDaPartida).toBe("empate");
    expect(resultado.vencedorId).toBeNull();
    expect(outro.getEstadoDaPartida()).toBe("empate");
    expect(outro.exportarEstado().especifico).toEqual({ marca: true });
  });
});
