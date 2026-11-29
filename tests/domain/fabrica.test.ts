import { describe, expect, it } from "vitest";
import { catalogoJogos } from "@/domain/catalogo";
import { ErroDeRegra } from "@/domain/erros";
import { FabricaDeJogos, FabricaJogoDaVelha, RegistroDeFabricas, registroPadrao } from "@/domain/fabrica/fabrica-de-jogos";
import { Damas } from "@/domain/jogos/damas";
import { JogoDaVelha } from "@/domain/jogos/jogo-da-velha";
import { Ludo } from "@/domain/jogos/ludo";
import { Xadrez } from "@/domain/jogos/xadrez";
import type { Jogador } from "@/domain/tipos";
import { dupla, mesa } from "../ajudantes";

describe("Factory Method e catálogo", () => {
  it("cria a especialização pedida sem o chamador conhecer a classe", () => {
    const jogadores = dupla();
    expect(registroPadrao.criar("jogo-da-velha", jogadores)).toBeInstanceOf(JogoDaVelha);
    expect(registroPadrao.criar("xadrez", jogadores)).toBeInstanceOf(Xadrez);
    expect(registroPadrao.criar("damas", jogadores)).toBeInstanceOf(Damas);
    expect(registroPadrao.criar("ludo", jogadores)).toBeInstanceOf(Ludo);
  });

  it("rejeita quantidade de jogadores e variante desconhecida", () => {
    expect(() => registroPadrao.criar("xadrez", mesa(1))).toThrow(ErroDeRegra);
    expect(() => registroPadrao.criar("jogo-da-velha", mesa(3))).toThrow(ErroDeRegra);
    expect(() => registroPadrao.criar("ludo", mesa(4))).not.toThrow();
    expect(() => registroPadrao.criar("damas", dupla(), "voadora")).toThrow(/variante/i);
    expect(() => registroPadrao.criar("trilha", dupla())).toThrow(/não está registrado/);
  });

  it("mantém o catálogo alinhado com as fábricas registradas", () => {
    for (const jogo of catalogoJogos()) {
      expect(jogo.variantes.length).toBeGreaterThan(0);
      for (const variante of jogo.variantes) {
        const criado = registroPadrao.criar(jogo.tipo, mesa(jogo.minimoJogadores), variante.id);
        expect(criado.tipoDoJogo()).toBe(jogo.tipo);
        expect(criado.getVariante()).toBe(variante.id);
        expect(criado.getEstadoDaPartida()).toBe("em_andamento");
      }
    }
  });

  it("reidrata o mesmo tipo de jogo e continua a partida", () => {
    const jogo = registroPadrao.criar("jogo-da-velha", dupla()) as JogoDaVelha;
    jogo.realizarJogada({ jogadorId: "ana", destino: { linha: 1, coluna: 1 } });
    const restaurado = registroPadrao.reidratar(jogo.exportarEstado()) as JogoDaVelha;

    expect(restaurado).toBeInstanceOf(JogoDaVelha);
    expect(restaurado.getJogadorDaVez().id).toBe("bruno");
    restaurado.realizarJogada({ jogadorId: "bruno", destino: { linha: 0, coluna: 0 } });
    expect(restaurado.obterVisual().casas[0]?.[0]?.glifo).toBe("O");
    expect(restaurado.obterVisual().casas[1]?.[1]?.glifo).toBe("X");
  });

  it("aceita uma fábrica nova no registro sem alterar as outras", () => {
    class FabricaEspia extends FabricaJogoDaVelha {
      chamadas = 0;
      override criarPartida(jogadores: Jogador[], variante?: string) {
        this.chamadas += 1;
        return super.criarPartida(jogadores, variante);
      }
    }

    const espia = new FabricaEspia();
    const registro = new RegistroDeFabricas([espia]);
    registro.criar("jogo-da-velha", dupla());

    expect(espia).toBeInstanceOf(FabricaDeJogos);
    expect(espia.chamadas).toBe(1);
    expect(registroPadrao.listar()).toHaveLength(4);
  });
});
