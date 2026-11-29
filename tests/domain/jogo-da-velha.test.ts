import { describe, expect, it } from "vitest";
import { registroPadrao } from "@/domain/fabrica/fabrica-de-jogos";
import { JogoDaVelha } from "@/domain/jogos/jogo-da-velha";
import type { Posicao } from "@/domain/tipos";
import { dupla } from "../ajudantes";

function marcar(jogo: JogoDaVelha, jogadorId: string, linha: number, coluna: number) {
  return jogo.realizarJogada({ jogadorId, destino: { linha, coluna } });
}

describe("Jogo da Velha", () => {
  it("começa vazio, com X na vez", () => {
    const jogo = registroPadrao.criar("jogo-da-velha", dupla()) as JogoDaVelha;
    const visual = jogo.obterVisual();

    expect(jogo.getJogadorDaVez().simbolo).toBe("X");
    expect(visual.casas.flat().every((casa) => casa === null)).toBe(true);
    expect(visual.opcoes).toHaveLength(9);
  });

  it("recusa casa ocupada, casa fora do tabuleiro e turno trocado", () => {
    const [ana, bruno] = dupla();
    const jogo = registroPadrao.criar("jogo-da-velha", [ana, bruno]) as JogoDaVelha;

    expect(marcar(jogo, ana.id, 0, 0).valida).toBe(true);
    expect(marcar(jogo, ana.id, 0, 1).valida).toBe(false);
    expect(marcar(jogo, bruno.id, 0, 0).mensagem).toMatch(/ocupada/);
    expect(marcar(jogo, bruno.id, 3, 0).mensagem).toMatch(/fora/);
    expect(jogo.obterVisual().casas[0]?.[0]?.glifo).toBe("X");
  });

  it("reconhece vitória em linha, coluna e diagonal", () => {
    const [ana, bruno] = dupla();
    const linha = registroPadrao.criar("jogo-da-velha", dupla()) as JogoDaVelha;
    marcar(linha, ana.id, 0, 0);
    marcar(linha, bruno.id, 1, 0);
    marcar(linha, ana.id, 0, 1);
    marcar(linha, bruno.id, 1, 1);
    const vitoriaLinha = marcar(linha, ana.id, 0, 2);
    expect(vitoriaLinha.estadoDaPartida).toBe("finalizada");
    expect(vitoriaLinha.vencedorId).toBe(ana.id);

    const coluna = registroPadrao.criar("jogo-da-velha", dupla()) as JogoDaVelha;
    marcar(coluna, ana.id, 0, 2);
    marcar(coluna, bruno.id, 0, 0);
    marcar(coluna, ana.id, 1, 2);
    marcar(coluna, bruno.id, 1, 0);
    expect(marcar(coluna, ana.id, 2, 2).vencedorId).toBe(ana.id);

    const diagonal = registroPadrao.criar("jogo-da-velha", dupla()) as JogoDaVelha;
    marcar(diagonal, ana.id, 0, 0);
    marcar(diagonal, bruno.id, 0, 1);
    marcar(diagonal, ana.id, 1, 1);
    marcar(diagonal, bruno.id, 0, 2);
    expect(marcar(diagonal, ana.id, 2, 2).vencedorId).toBe(ana.id);
  });

  it("declara empate quando a grade enche sem linha", () => {
    const [ana, bruno] = dupla();
    const jogo = registroPadrao.criar("jogo-da-velha", dupla()) as JogoDaVelha;
    const lances: [string, Posicao][] = [
      [ana.id, { linha: 0, coluna: 0 }],
      [bruno.id, { linha: 1, coluna: 0 }],
      [ana.id, { linha: 0, coluna: 1 }],
      [bruno.id, { linha: 1, coluna: 1 }],
      [ana.id, { linha: 1, coluna: 2 }],
      [bruno.id, { linha: 0, coluna: 2 }],
      [ana.id, { linha: 2, coluna: 0 }],
      [bruno.id, { linha: 2, coluna: 1 }],
      [ana.id, { linha: 2, coluna: 2 }],
    ];

    let ultimo = jogo.realizarJogada({ jogadorId: lances[0]![0], destino: lances[0]![1] });
    for (const [jogadorId, destino] of lances.slice(1)) {
      ultimo = jogo.realizarJogada({ jogadorId, destino });
    }

    expect(ultimo.estadoDaPartida).toBe("empate");
    expect(ultimo.vencedorId).toBeNull();
    expect(jogo.realizarJogada({ jogadorId: bruno.id, destino: { linha: 0, coluna: 0 } }).valida).toBe(false);
  });

  it("na variante invertida, quem completa a linha perde", () => {
    const [ana, bruno] = dupla();
    const jogo = registroPadrao.criar("jogo-da-velha", dupla(), "invertida") as JogoDaVelha;
    marcar(jogo, ana.id, 0, 0);
    marcar(jogo, bruno.id, 1, 0);
    marcar(jogo, ana.id, 0, 1);
    marcar(jogo, bruno.id, 1, 1);
    const resultado = marcar(jogo, ana.id, 0, 2);

    expect(resultado.vencedorId).toBe(bruno.id);
    expect(resultado.mensagem).toMatch(/perdeu/);
  });
});
