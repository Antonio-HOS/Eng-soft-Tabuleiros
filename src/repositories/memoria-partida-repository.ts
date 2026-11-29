import type { PartidaPersistida, PartidaRepository } from "@/repositories/partida-repository";

/** Repositório em memória. Os testes de serviço não dependem do Postgres. */
export class MemoriaPartidaRepository implements PartidaRepository {
  private readonly partidas = new Map<string, PartidaPersistida>();

  async criar(partida: PartidaPersistida): Promise<void> {
    this.partidas.set(partida.id, clonar(partida));
  }

  async salvar(partida: PartidaPersistida): Promise<void> {
    if (!this.partidas.has(partida.id)) {
      throw new Error("Partida ausente no repositório em memória.");
    }
    this.partidas.set(partida.id, clonar(partida));
  }

  async buscar(id: string): Promise<PartidaPersistida | null> {
    const partida = this.partidas.get(id);
    return partida ? clonar(partida) : null;
  }

  async listar(): Promise<PartidaPersistida[]> {
    return [...this.partidas.values()]
      .map((partida) => clonar(partida))
      .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
  }
}

function clonar<T>(valor: T): T {
  return structuredClone(valor);
}
