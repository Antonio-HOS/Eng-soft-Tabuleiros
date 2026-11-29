import { explicarPadroes, buscarNoCatalogo } from "@/domain/catalogo";
import { ErroDeJogada, ErroDeRegra, ErroNaoEncontrado } from "@/domain/erros";
import { registroPadrao, type RegistroDeFabricas } from "@/domain/fabrica/fabrica-de-jogos";
import type { EstadoDaPartida, Jogador, Jogada, TipoJogo, VisualJogo } from "@/domain/tipos";
import type { ExplicacaoDidatica } from "@/domain/catalogo";
import type { PartidaPersistida, PartidaRepository } from "@/repositories/partida-repository";

const APARENCIA: Record<TipoJogo, { simbolo: string; cor: string; texto: string }[]> = {
  "jogo-da-velha": [
    { simbolo: "X", cor: "#1d4e89", texto: "#f7f3ea" },
    { simbolo: "O", cor: "#c4491d", texto: "#f7f3ea" },
  ],
  xadrez: [
    { simbolo: "♔", cor: "#f7f3ea", texto: "#241c16" },
    { simbolo: "♚", cor: "#241c16", texto: "#f7f3ea" },
  ],
  damas: [
    { simbolo: "●", cor: "#f4efe6", texto: "#241c16" },
    { simbolo: "●", cor: "#241c16", texto: "#f4efe6" },
  ],
  ludo: [
    { simbolo: "1", cor: "#c4491d", texto: "#fff8ef" },
    { simbolo: "2", cor: "#1d4e89", texto: "#f7f3ea" },
    { simbolo: "3", cor: "#1f6b45", texto: "#f7f3ea" },
    { simbolo: "4", cor: "#c9962a", texto: "#241c16" },
  ],
};

export interface CriarPartidaEntrada {
  tipo: TipoJogo;
  variante?: string;
  jogadores: { nome: string }[];
}

export interface HistoricoItem {
  id: string;
  jogadorId: string;
  jogadorNome: string;
  descricao: string;
  criadoEm: string;
}

export interface PartidaResposta {
  id: string;
  tipo: TipoJogo;
  nome: string;
  variante: string;
  nomeVariante: string;
  descricaoVariante: string;
  estado: EstadoDaPartida;
  vencedorId: string | null;
  vencedorNome: string | null;
  jogadorDaVez: Jogador;
  jogadores: Jogador[];
  visual: VisualJogo;
  historico: HistoricoItem[];
  didatica: ExplicacaoDidatica;
  criadoEm: string;
  atualizadoEm: string;
}

export interface ResultadoDaMesa {
  valida: boolean;
  mensagem: string;
  partida: PartidaResposta;
}

/**
 * Caso de uso da mesa. Depende do repositório e do registro de fábricas,
 * nunca das classes concretas dos jogos.
 */
export class PartidaService {
  constructor(
    private readonly repositorio: PartidaRepository,
    private readonly registro: RegistroDeFabricas = registroPadrao,
  ) {}

  async criar(entrada: CriarPartidaEntrada): Promise<PartidaResposta> {
    const variante = entrada.variante?.trim() || "classica";
    const jogadores = entrada.jogadores.map((jogador, indice) => this.montarJogador(entrada.tipo, jogador.nome, indice));
    const jogo = this.registro.criar(entrada.tipo, jogadores, variante);
    const agora = new Date().toISOString();
    const persistida: PartidaPersistida = {
      id: crypto.randomUUID(),
      tipo: entrada.tipo,
      variante,
      estado: jogo.getEstadoDaPartida(),
      vencedorId: jogo.getVencedorId(),
      jogadorDaVezId: jogo.getJogadorDaVez().id,
      estadoJogo: jogo.exportarEstado(),
      jogadores,
      jogadas: [],
      criadoEm: agora,
      atualizadoEm: agora,
    };
    await this.repositorio.criar(persistida);
    return this.responder(persistida);
  }

  async listar(): Promise<PartidaResposta[]> {
    const partidas = await this.repositorio.listar();
    return partidas.map((partida) => this.responder(partida));
  }

  async obter(id: string): Promise<PartidaResposta> {
    return this.responder(await this.carregar(id));
  }

  async jogar(id: string, jogada: Jogada): Promise<ResultadoDaMesa> {
    const persistida = await this.carregar(id);
    const jogo = this.registro.reidratar(persistida.estadoJogo);
    const resultado = jogo.realizarJogada(jogada);
    if (!resultado.valida) {
      throw new ErroDeJogada(resultado.mensagem);
    }

    persistida.estadoJogo = jogo.exportarEstado();
    persistida.estado = jogo.getEstadoDaPartida();
    persistida.vencedorId = jogo.getVencedorId();
    persistida.jogadorDaVezId = jogo.getJogadorDaVez().id;
    persistida.atualizadoEm = new Date().toISOString();
    persistida.jogadas.push({
      id: crypto.randomUUID(),
      jogadorId: jogada.jogadorId,
      descricao: resultado.mensagem,
      payload: JSON.parse(JSON.stringify(jogada)) as Jogada,
      criadoEm: persistida.atualizadoEm,
    });
    await this.repositorio.salvar(persistida);

    return {
      valida: true,
      mensagem: resultado.mensagem,
      partida: this.responder(persistida),
    };
  }

  private async carregar(id: string): Promise<PartidaPersistida> {
    const partida = await this.repositorio.buscar(id);
    if (!partida) throw new ErroNaoEncontrado();
    return partida;
  }

  private montarJogador(tipo: TipoJogo, nome: string, indice: number): Jogador {
    const aparencia = APARENCIA[tipo][indice];
    if (!aparencia) {
      throw new ErroDeRegra("Quantidade de jogadores acima do que este jogo conhece.");
    }
    const nomeLimpo = nome.trim();
    if (!nomeLimpo) throw new ErroDeRegra("Informe o nome de todos os jogadores.");
    return {
      id: crypto.randomUUID(),
      nome: nomeLimpo,
      simbolo: aparencia.simbolo,
      cor: aparencia.cor,
      texto: aparencia.texto,
    };
  }

  private responder(partida: PartidaPersistida): PartidaResposta {
    const jogo = this.registro.reidratar(partida.estadoJogo);
    const catalogo = buscarNoCatalogo(partida.tipo);
    const variante = catalogo.variantes.find((item) => item.id === partida.variante);
    const vencedor = partida.jogadores.find((jogador) => jogador.id === partida.vencedorId) ?? null;
    return {
      id: partida.id,
      tipo: partida.tipo,
      nome: catalogo.nome,
      variante: partida.variante,
      nomeVariante: variante?.nome ?? partida.variante,
      descricaoVariante: variante?.descricao ?? "",
      estado: jogo.getEstadoDaPartida(),
      vencedorId: jogo.getVencedorId(),
      vencedorNome: vencedor?.nome ?? null,
      jogadorDaVez: jogo.getJogadorDaVez(),
      jogadores: jogo.getJogadores(),
      visual: jogo.obterVisual(),
      historico: partida.jogadas.map((jogada) => ({
        id: jogada.id,
        jogadorId: jogada.jogadorId,
        jogadorNome: partida.jogadores.find((jogador) => jogador.id === jogada.jogadorId)?.nome ?? "Jogador",
        descricao: jogada.descricao,
        criadoEm: jogada.criadoEm,
      })),
      didatica: explicarPadroes(partida.tipo, partida.variante),
      criadoEm: partida.criadoEm,
      atualizadoEm: partida.atualizadoEm,
    };
  }
}
