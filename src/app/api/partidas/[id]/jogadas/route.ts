import { esquemaJogada, normalizarJogada } from "@/lib/esquemas";
import { respostaDeErro } from "@/lib/http";
import { obterServico } from "@/lib/container";

export const dynamic = "force-dynamic";

export async function POST(requisicao: Request, contexto: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await contexto.params;
    const jogada = normalizarJogada(esquemaJogada.parse(await requisicao.json()));
    const resultado = await obterServico().jogar(id, jogada);
    return Response.json(resultado);
  } catch (erro) {
    return respostaDeErro(erro);
  }
}
