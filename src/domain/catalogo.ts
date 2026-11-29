import { registroPadrao } from "@/domain/fabrica/fabrica-de-jogos";
import type { TipoJogo } from "@/domain/tipos";

export interface VarianteCatalogo {
  id: string;
  nome: string;
  descricao: string;
}

export interface JogoCatalogo {
  tipo: TipoJogo;
  nome: string;
  resumo: string;
  minimoJogadores: number;
  maximoJogadores: number;
  variantes: VarianteCatalogo[];
}

const RESUMOS: Record<TipoJogo, { nome: string; resumo: string }> = {
  "jogo-da-velha": {
    nome: "Jogo da Velha",
    resumo: "Grade 3×3. X e O se alternam até alguém fechar uma linha ou a grade encher.",
  },
  xadrez: {
    nome: "Xadrez",
    resumo: "Peças clássicas, xeque-mate e afogamento. Sem roque e sem en passant nesta versão.",
  },
  damas: {
    nome: "Damas",
    resumo: "Doze pedras de cada lado nas casas escuras. Captura em salto e promoção na última fileira.",
  },
  ludo: {
    nome: "Ludo",
    resumo: "Trilha de 24 casas, quatro peões e um dado. O 6 tira o peão da base.",
  },
};

export function catalogoJogos(): JogoCatalogo[] {
  return registroPadrao.listar().map((fabrica) => ({
    tipo: fabrica.tipo,
    nome: RESUMOS[fabrica.tipo].nome,
    resumo: RESUMOS[fabrica.tipo].resumo,
    minimoJogadores: fabrica.minimo(),
    maximoJogadores: fabrica.maximo(),
    variantes: fabrica.variantes(),
  }));
}

export function buscarNoCatalogo(tipo: TipoJogo): JogoCatalogo {
  const jogo = catalogoJogos().find((item) => item.tipo === tipo);
  if (!jogo) throw new Error(`Jogo ausente do catálogo: ${tipo}`);
  return jogo;
}

export interface ExplicacaoDidatica {
  generalizacao: string;
  templateMethod: string;
  strategy: string;
  factoryMethod: string;
}

export function explicarPadroes(tipo: TipoJogo, variante: string): ExplicacaoDidatica {
  const jogo = buscarNoCatalogo(tipo);
  const regra = jogo.variantes.find((item) => item.id === variante);
  return {
    generalizacao:
      "A mesa trata a partida como JogoDeTabuleiro. Xadrez, Damas, Jogo da Velha e Ludo são especializações dessa classe.",
    templateMethod:
      "realizarJogada é um Template Method: confere o turno, chama validarJogada, aplica a jogada, chama verificarFimDeJogo e só então troca o jogador.",
    strategy: `A variante "${regra?.nome ?? variante}" é um objeto de regras trocável. ${regra?.descricao ?? ""}`.trim(),
    factoryMethod: `RegistroDeFabricas escolheu a fábrica de ${jogo.nome}. O serviço não instancia a classe concreta.`,
  };
}
