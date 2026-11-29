import { PrismaPartidaRepository } from "@/repositories/prisma-partida-repository";
import { PartidaService } from "@/services/partida-service";
import { prisma } from "@/lib/prisma";

export function obterServico(): PartidaService {
  return new PartidaService(new PrismaPartidaRepository(prisma));
}
