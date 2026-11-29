import type { Prisma, PrismaClient } from "@prisma/client";
import type { EstadoSerializado, Jogador, Jogada } from "@/domain/tipos";
import type { JogadaPersistida, PartidaPersistida, PartidaRepository } from "@/repositories/partida-repository";

type PartidaComRelacoes = Prisma.PartidaGetPayload<{ include: { jogadores: { include: { jogador: true } }; jogadas: true } }>;

export class PrismaPartidaRepository implements PartidaRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async criar(partida: PartidaPersistida): Promise<void> {
    await this.tentar(() =>
      this.prisma.$transaction(async (tx) => {
        for (const jogador of partida.jogadores) {
          await tx.jogador.upsert({
            where: { id: jogador.id },
            update: { nome: jogador.nome },
            create: { id: jogador.id, nome: jogador.nome },
          });
        }

        await tx.partida.create({
          data: {
            id: partida.id,
            tipo: partida.tipo,
            variante: partida.variante,
            estado: partida.estado,
            vencedorId: partida.vencedorId,
            jogadorDaVezId: partida.jogadorDaVezId,
            estadoJogo: json(partida.estadoJogo),
            criadoEm: new Date(partida.criadoEm),
            jogadores: {
              create: partida.jogadores.map((jogador, ordem) => ({
                id: `${partida.id}:${jogador.id}`,
                jogadorId: jogador.id,
                ordem,
                cor: jogador.cor,
                texto: jogador.texto,
                simbolo: jogador.simbolo,
              })),
            },
            jogadas: { create: partida.jogadas.map(paraCriacao) },
          },
        });
      }),
    );
  }

  async salvar(partida: PartidaPersistida): Promise<void> {
    await this.tentar(() =>
      this.prisma.$transaction(async (tx) => {
        await tx.jogadaRegistro.deleteMany({ where: { partidaId: partida.id } });
        await tx.partida.update({
          where: { id: partida.id },
          data: {
            estado: partida.estado,
            variante: partida.variante,
            vencedorId: partida.vencedorId,
            jogadorDaVezId: partida.jogadorDaVezId,
            estadoJogo: json(partida.estadoJogo),
            jogadas: { create: partida.jogadas.map(paraCriacao) },
          },
        });
      }),
    );
  }

  async buscar(id: string): Promise<PartidaPersistida | null> {
    const partida = await this.tentar(() =>
      this.prisma.partida.findUnique({
        where: { id },
        include: {
          jogadores: { include: { jogador: true }, orderBy: { ordem: "asc" } },
          jogadas: { orderBy: { criadoEm: "asc" } },
        },
      }),
    );
    return partida ? mapear(partida) : null;
  }

  async listar(): Promise<PartidaPersistida[]> {
    const partidas = await this.tentar(() =>
      this.prisma.partida.findMany({
        include: {
          jogadores: { include: { jogador: true }, orderBy: { ordem: "asc" } },
          jogadas: { orderBy: { criadoEm: "asc" } },
        },
        orderBy: { criadoEm: "desc" },
      }),
    );
    return partidas.map(mapear);
  }

  /** O Postgres do Docker pode fechar a conexão ociosa; uma reconexão basta. */
  private async tentar<T>(acao: () => Promise<T>): Promise<T> {
    try {
      return await acao();
    } catch (erro) {
      const codigo = (erro as { code?: string }).code;
      if (codigo !== "P1017" && codigo !== "P1001") throw erro;
      await this.prisma.$disconnect();
      await this.prisma.$connect();
      return acao();
    }
  }
}

function json(valor: unknown): Prisma.InputJsonValue {
  return valor as unknown as Prisma.InputJsonValue;
}

function paraCriacao(jogada: JogadaPersistida): Prisma.JogadaRegistroCreateWithoutPartidaInput {
  return {
    id: jogada.id,
    jogadorId: jogada.jogadorId,
    descricao: jogada.descricao,
    payload: json(jogada.payload),
    criadoEm: new Date(jogada.criadoEm),
  };
}

function mapear(partida: PartidaComRelacoes): PartidaPersistida {
  const estado = partida.estadoJogo as unknown as EstadoSerializado;
  const jogadores: Jogador[] = estado.jogadores?.length
    ? estado.jogadores
    : partida.jogadores.map((vinculo) => ({
        id: vinculo.jogadorId,
        nome: vinculo.jogador.nome,
        simbolo: vinculo.simbolo,
        cor: vinculo.cor,
        texto: vinculo.texto,
      }));

  return {
    id: partida.id,
    tipo: estado.tipo ?? (partida.tipo as PartidaPersistida["tipo"]),
    variante: partida.variante,
    estado: partida.estado as PartidaPersistida["estado"],
    vencedorId: partida.vencedorId,
    jogadorDaVezId: partida.jogadorDaVezId,
    estadoJogo: estado,
    jogadores,
    jogadas: partida.jogadas.map((jogada) => ({
      id: jogada.id,
      jogadorId: jogada.jogadorId,
      descricao: jogada.descricao,
      payload: jogada.payload as unknown as Jogada,
      criadoEm: jogada.criadoEm.toISOString(),
    })),
    criadoEm: partida.criadoEm.toISOString(),
    atualizadoEm: partida.atualizadoEm.toISOString(),
  };
}
