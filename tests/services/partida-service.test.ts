import { describe, expect, it } from "vitest";
import { ErroDeJogada, ErroNaoEncontrado } from "@/domain/erros";
import { MemoriaPartidaRepository } from "@/repositories/memoria-partida-repository";
import { PartidaService } from "@/services/partida-service";

describe("PartidaService", () => {
  it("cria, consulta e continua uma partida pelo mesmo repositório", async () => {
    const repositorio = new MemoriaPartidaRepository();
    const mesa = new PartidaService(repositorio);
    const criada = await mesa.criar({
      tipo: "jogo-da-velha",
      jogadores: [{ nome: "Ana" }, { nome: "  Bruno " }],
    });

    expect(criada.jogadores.map((jogador) => jogador.nome)).toEqual(["Ana", "Bruno"]);
    expect(criada.visual.kind).toBe("grade");
    expect(criada.didatica.factoryMethod).toMatch(/fábrica/);

    const jogada = await mesa.jogar(criada.id, {
      jogadorId: criada.jogadores[0]!.id,
      destino: { linha: 1, coluna: 1 },
    });
    expect(jogada.partida.historico).toHaveLength(1);
    expect(jogada.partida.jogadorDaVez.id).toBe(criada.jogadores[1]!.id);

    const relida = await new PartidaService(repositorio).obter(criada.id);
    expect(relida.visual.kind === "grade" && relida.visual.casas[1]?.[1]?.glifo).toBe("X");
  });

  it("não grava jogada inválida e acusa partida inexistente", async () => {
    const mesa = new PartidaService(new MemoriaPartidaRepository());
    const criada = await mesa.criar({
      tipo: "jogo-da-velha",
      jogadores: [{ nome: "Ana" }, { nome: "Bruno" }],
    });

    await expect(
      mesa.jogar(criada.id, { jogadorId: criada.jogadores[1]!.id, destino: { linha: 0, coluna: 0 } }),
    ).rejects.toBeInstanceOf(ErroDeJogada);

    const relida = await mesa.obter(criada.id);
    expect(relida.historico).toHaveLength(0);
    expect(relida.jogadorDaVez.id).toBe(criada.jogadores[0]!.id);
    await expect(mesa.obter("nao-existe")).rejects.toBeInstanceOf(ErroNaoEncontrado);
  });

  it("persiste a rolagem determinística do ludo e a variante escolhida", async () => {
    const mesa = new PartidaService(new MemoriaPartidaRepository());
    const criada = await mesa.criar({
      tipo: "ludo",
      variante: "sem-turno-extra",
      jogadores: [{ nome: "Ana" }, { nome: "Bruno" }],
    });
    expect(criada.nomeVariante).toMatch(/turno extra/i);

    const rolagem = await mesa.jogar(criada.id, {
      jogadorId: criada.jogadores[0]!.id,
      acao: "rolar",
      dado: 6,
    });

    expect(rolagem.partida.visual.kind).toBe("ludo");
    if (rolagem.partida.visual.kind !== "ludo") return;
    expect(rolagem.partida.visual.ultimoDado).toBe(6);
    expect(rolagem.partida.visual.fase).toBe("movimento");
    expect(rolagem.partida.jogadorDaVez.id).toBe(criada.jogadores[0]!.id);

    const lista = await mesa.listar();
    expect(lista.map((partida) => partida.id)).toContain(criada.id);
  });
});
