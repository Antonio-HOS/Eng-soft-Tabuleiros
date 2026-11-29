export const TIPOS_DE_JOGO = ["jogo-da-velha", "xadrez", "damas", "ludo"] as const;

export type TipoJogo = (typeof TIPOS_DE_JOGO)[number];

export type EstadoDaPartida = "em_andamento" | "finalizada" | "empate";

export interface Posicao {
  linha: number;
  coluna: number;
}

export interface Jogador {
  id: string;
  nome: string;
  simbolo: string;
  cor: string;
  texto: string;
}

export interface Jogada {
  jogadorId: string;
  origem?: Posicao;
  destino?: Posicao;
  pecaId?: string;
  acao?: "rolar" | "mover";
  /** Usado pelo domínio e pelos testes. A rota HTTP ignora este campo. */
  dado?: number;
}

export interface ValidacaoJogada {
  valida: boolean;
  mensagem: string;
}

export interface FimDeJogo {
  acabou: boolean;
  empate?: boolean;
  vencedorId?: string;
  mensagem?: string;
}

export interface ResultadoJogada {
  valida: boolean;
  mensagem: string;
  estadoDaPartida: EstadoDaPartida;
  vencedorId: string | null;
  jogadorDaVezId: string;
}

export interface EstadoSerializado {
  tipo: TipoJogo;
  variante: string;
  jogadores: Jogador[];
  estadoDaPartida: EstadoDaPartida;
  indiceJogadorAtual: number;
  vencedorId: string | null;
  especifico: unknown;
}

export interface CasaVisual {
  jogadorId: string;
  glifo: string;
  cor: string;
  texto: string;
  rotulo: string;
}

export interface OpcaoJogada {
  origem?: Posicao;
  destino?: Posicao;
  pecaId?: string;
}

export interface VisualGrade {
  kind: "grade";
  tamanho: number;
  brancoEmbaixo: boolean;
  casas: (CasaVisual | null)[][];
  opcoes: OpcaoJogada[];
}

export type ZonaLudo = "base" | "trilha" | "reta" | "concluido";

export interface PeaoVisual {
  id: string;
  jogadorId: string;
  indice: number;
  zona: ZonaLudo;
  passo: number;
  casaAbsoluta: number | null;
  cor: string;
  texto: string;
}

export interface VisualLudo {
  kind: "ludo";
  fase: "rolagem" | "movimento";
  ultimoDado: number | null;
  tamanhoTrilha: number;
  casasSeguras: number[];
  largadas: { absoluto: number; jogadorId: string; cor: string }[];
  peoes: PeaoVisual[];
  opcoes: OpcaoJogada[];
}

export type VisualJogo = VisualGrade | VisualLudo;

export function aceita(mensagem = "Ok"): ValidacaoJogada {
  return { valida: true, mensagem };
}

export function recusa(mensagem: string): ValidacaoJogada {
  return { valida: false, mensagem };
}
