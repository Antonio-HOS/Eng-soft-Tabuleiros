# Tabuleiros

Sistema didático para criar e jogar partidas de **jogo da velha**, **xadrez**, **damas** e **ludo**. Ele implementa o cenário do relatório *Introdução a Design Patterns*: uma classe geral `JogoDeTabuleiro`, especializações por jogo, **Strategy** para regras que variam e **Factory Method** para criar a partida sem o restante do sistema conhecer a classe concreta.

A interface é uma mesa local, no mesmo navegador. Não há contas: os dois (ou até quatro, no Ludo) jogadores se alternam na mesma tela. O estado fica no PostgreSQL.

## O que o relatório pede e onde isso está no código

| Ideia do relatório | Onde vive |
| --- | --- |
| Classe geral com tabuleiro, jogadores, estado, `iniciarPartida`, `realizarJogada`, `validarJogada` e `verificarFimDeJogo` | `src/domain/jogo-de-tabuleiro.ts` |
| Especializações Xadrez, Damas, Jogo da Velha e Ludo | `src/domain/jogos/` |
| Strategy para trocar regras sem mexer na estrutura | `src/domain/estrategias/` |
| Factory Method para criar a partida a partir do tipo escolhido | `src/domain/fabrica/fabrica-de-jogos.ts` |
| A aplicação principal não depende do miolo de cada jogo | `src/services/partida-service.ts` fala só com `RegistroDeFabricas` e com `JogoDeTabuleiro` |

```mermaid
flowchart TD
  ui[Mesa no navegador] --> api[Rotas Next.js]
  api --> servico[PartidaService]
  servico --> registro[RegistroDeFabricas]
  registro --> fabrica[Fabrica concreta]
  fabrica --> jogo[JogoDeTabuleiro]
  jogo --> estrategia[Strategy da variante]
  servico --> repo[PartidaRepository]
  repo --> postgres[(Postgres no Docker)]
```

## Padrões usados

### Generalização e especialização

`JogoDeTabuleiro` é abstrata. Ela guarda jogadores, variante, estado (`em_andamento`, `finalizada`, `empate`) e de quem é a vez. Xadrez, Damas, Jogo da Velha e Ludo herdam isso e implementam o tabuleiro e as regras. A mesa e o serviço recebem a abstração: incluir outro jogo não exige reescrever a tela inteira.

### Template Method

`realizarJogada` tem a ordem fixa:

1. a partida ainda está em andamento?
2. é a vez de quem enviou o lance?
3. `validarJogada`
4. `aplicarJogada`
5. `verificarFimDeJogo`
6. se o gancho `manterTurno` não pedir o contrário, passa a vez

Damas usa o gancho para a cadeia de captura. Ludo usa para o dado em aberto e para o turno extra no 6. O teste `tests/domain/jogo-de-tabuleiro.test.ts` trava essa ordem com uma subclasse sonda.

### Strategy

A classe do jogo não muda quando a regra muda. Muda o objeto injetado:

| Jogo | Variante | O que muda |
| --- | --- | --- |
| Jogo da velha | `classica` | Fechar linha vence |
| Jogo da velha | `invertida` | Fechar linha perde (misère) |
| Xadrez | `classica` | Xeque, xeque-mate e afogamento |
| Xadrez | `captura-do-rei` | Xeque não impede o lance; capturar o rei vence |
| Damas | `classica` | Captura obrigatória e cadeia com a mesma peça |
| Damas | `captura-opcional` | Dá para ignorar uma captura |
| Ludo | `classica` | Captura e turno extra no 6 |
| Ludo | `sem-captura` | Peões não se expulsam |
| Ludo | `sem-turno-extra` | O 6 ainda tira da base, mas a vez passa |

### Factory Method

`FabricaDeJogos.criarPartida` valida jogadores e variante, chama o factory method `instanciarJogo` e só então `iniciarPartida`. As subclasses `FabricaJogoDaVelha`, `FabricaXadrez`, `FabricaDamas` e `FabricaLudo` são o único lugar que dá `new` no jogo concreto. `RegistroDeFabricas` escolhe a fábrica pelo texto `"xadrez"`, `"damas"`, `"jogo-da-velha"` ou `"ludo"`.

Há também um repositório (`PartidaRepository`) com duas implementações: memória, usada nos testes, e Prisma/Postgres, usada pela API.

## Regras implementadas e o que ficou de fora

O relatório avisa que um exemplo de sala de aula não substitui o regulamento inteiro. Este projeto joga de verdade, com limites explícitos.

**Jogo da velha.** Grade 3×3 completa, inclusive empate e a variante invertida.

**Xadrez.** Posição inicial, peão (passo simples, duplo e captura), torre, cavalo, bispo, rainha e rei, bloqueio de caminho, promoção automática a rainha, xeque, xeque-mate e afogamento. Não há roque, en passant nem escolha de peça na promoção.

**Damas.** Tabuleiro 8×8, doze pedras de cada lado nas casas escuras. A pedra anda uma diagonal para a frente. A captura é um salto de uma casa, para a frente ou para trás. Na variante clássica a captura é obrigatória e continua com a mesma peça. Ao chegar na última fileira a pedra vira dama e passa a andar uma casa em qualquer diagonal. Não é a dama voadora do regulamento brasileiro.

**Ludo.** Trilha compartilhada de 24 casas, reta final privada de 4 e quatro peões por jogador. Só o 6 tira um peão da base. As casas 0, 6, 12 e 18 são seguras. Fora delas, cair em cima de um adversário manda o peão de volta à base. Entrar na chegada exige o número exato. De dois a quatro jogadores. É uma redução didática do Ludo de 52 casas.

## Arquitetura

```
src/domain          regras puras, sem Next e sem Prisma
src/services        caso de uso: criar, ler e jogar
src/repositories    memória e Postgres
src/app/api         HTTP
src/app/docs        Swagger UI
src/components      mesa, formulário e tabuleiros
prisma/schema.prisma
docker-compose.yml
tests               especificações em Vitest
```

O tabuleiro serializado vai para a coluna `estado_jogo` (`Json`). As tabelas `jogadores`, `partidas`, `partida_jogadores` e `jogadas` existem para consultar a partida sem reimplementar as regras em SQL. Reidratar uma partida é devolver o JSON para a fábrica correspondente.

## Pré-requisitos

- Node.js 20 ou mais recente
- npm
- Docker Desktop, com o daemon em execução

O Postgres do projeto é publicado na porta **5433** do computador, para não disputar a porta 5432 com outro Postgres que já esteja instalado. Dentro do container a porta continua 5432.

## Como rodar

No PowerShell, na raiz do repositório:

```powershell
copy .env.example .env
npm install
npm run db:up
npm run db:push
npm test
npm run dev
```

- Aplicação: http://localhost:3000
- Swagger: http://localhost:3000/docs
- Especificação crua: http://localhost:3000/api/openapi
- Saúde do banco: http://localhost:3000/api/saude

`npm run db:up` executa `docker compose up -d`. O container se chama `tabuleiros-postgres`, com usuário, senha e banco `tabuleiro`. A senha está em `.env.example` porque o banco é local e didático. `.env` fica de fora do Git.

Para parar o banco:

```powershell
npm run db:down
```

`npm run db:studio` abre o Prisma Studio.

## Testes e TDD

Os testes em `tests/` foram escritos como especificação do comportamento, antes de servirem como rede de segurança:

1. a ordem do Template Method, inclusive jogada recusada e turno que não avança
2. as regras de cada jogo e a troca de Strategy
3. a fábrica, o catálogo e a reidratação
4. o serviço com repositório em memória, sem Docker

```powershell
npm test
```

```powershell
npm run test:watch
```

O domínio não importa Prisma. Dá para rodar a suíte sem o container. A API e a mesa é que usam o Postgres.

O dado do Ludo, nos testes, é um `DadoSequencial`: a sequência é injetada na Strategy. Na rota HTTP esse campo não existe; quando o jogador pede `rolar`, o servidor sorteia de 1 a 6. O serviço ainda aceita `dado` para o teste determinístico não depender de `Math.random`.

## API

A especificação OpenAPI 3 está em `src/lib/openapi.ts` e é servida em `/api/openapi`. A página `/docs` renderiza o Swagger UI em cima dela.

| Método | Caminho | Função |
| --- | --- | --- |
| GET | `/api/jogos` | Catálogo, limites de jogadores e variantes |
| POST | `/api/partidas` | Cria uma partida |
| GET | `/api/partidas` | Lista as partidas |
| GET | `/api/partidas/{id}` | Estado, visual, histórico e texto dos padrões |
| POST | `/api/partidas/{id}/jogadas` | Executa um lance |
| GET | `/api/saude` | Confere o Postgres |

Criar uma partida no PowerShell:

```powershell
$partida = Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/partidas -ContentType "application/json" -Body '{"tipo":"jogo-da-velha","jogadores":[{"nome":"Ana"},{"nome":"Bruno"}]}'
$partida.id
```

Marcar o centro:

```powershell
$corpo = @{ jogadorId = $partida.jogadores[0].id; destino = @{ linha = 1; coluna = 1 } } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri "http://localhost:3000/api/partidas/$($partida.id)/jogadas" -ContentType "application/json" -Body $corpo
```

No xadrez e nas damas, origem e destino também aceitam notação algébrica (`"e2"`, `"e4"`). Uma jogada ilegal responde **422** com `{ "erro": "..." }` e não entra no histórico. Partida ausente responde **404**. Pedido malformado responde **400**.

## Como acrescentar um jogo

O desenho do relatório é extensível se o caminho for este:

1. Escreva os testes da regra nova em `tests/domain`.
2. Crie a Strategy, se houver variante, em `src/domain/estrategias`.
3. Crie a classe estendendo `JogoDeTabuleiro` e implemente `validarJogada`, `aplicarJogada`, `verificarFimDeJogo` e a serialização.
4. Crie uma `Fabrica` com mínimo, máximo e variantes, e registre em `registroPadrao`.
5. Inclua o tipo em `TIPOS_DE_JOGO` e um resumo em `src/domain/catalogo.ts`.
6. Se o visual não for uma grade nem a trilha do Ludo, acrescente um ramo na mesa.

O serviço, o repositório e o Swagger de listagem passam a enxergar o jogo pelo catálogo. Não é preciso um `if` novo no caso de uso para dar `new` na classe.

## Decisões

- Next.js App Router e TypeScript, com as regras de jogo fora das rotas. Assim o mesmo domínio roda no Vitest e na API.
- Prisma com `db push` em vez de uma cadeia longa de migrations: o schema em `prisma/schema.prisma` é a documentação do banco para um trabalho deste tamanho.
- Swagger escrito à mão em OpenAPI 3, não gerado por anotação escondida, para a especificação poder ser lida junto com o código.
- Hot-seat de propósito. Autenticação não faz parte do problema que o relatório descreve.
- Simplificações de xadrez, damas e ludo estão nomeadas nas variantes e neste arquivo, em vez de parecerem um regulamento completo.
