import type { EstadoDaPartida, EstadoSerializado, Jogador, Jogada, TipoJogo } from "@/domain/tipos";

export interface JogadaPersistida {
  id: string;
  jogadorId: string;
  descricao: string;
  payload: Jogada;
  criadoEm: string;
}

export interface PartidaPersistida {
  id: string;
  tipo: TipoJogo;
  variante: string;
  estado: EstadoDaPartida;
  vencedorId: string | null;
  jogadorDaVezId: string;
  estadoJogo: EstadoSerializado;
  jogadores: Jogador[];
  jogadas: JogadaPersistida[];
  criadoEm: string;
  atualizadoEm: string;
}

export interface PartidaRepository {
  criar(partida: PartidaPersistida): Promise<void>;
  salvar(partida: PartidaPersistida): Promise<void>;
  buscar(id: string): Promise<PartidaPersistida | null>;
  listar(): Promise<PartidaPersistida[]>;
}
