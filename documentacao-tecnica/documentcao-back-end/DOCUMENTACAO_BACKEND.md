# 1. Documentação Técnica — Back-end (`nezer-api`)

> **O que é este documento e como ele facilita a compreensão do código?**
> Este arquivo concentra toda a engenharia, arquitetura e regras de negócio do Back-end (`nezer-api`) em um único lugar. Ele segue uma hierarquia de leitura (`1.` Back-end -> `1.1` Módulo/Lógica -> `1.1.1` Detalhe/Arquivo) para que você ou qualquer avaliador do TCC entenda rapidamente onde está cada regra e o porquê de cada decisão técnica.

---

## Sumário Rápido (Clique para ir direto ao trecho)
- [1. Visão Geral e Arquitetura em Camadas](#1-visao-geral)
- [1.1. Módulos e Entidades do Back-end](#1-1-modulos)
  - [1.1.1. Módulo `talhao/` (Quadras, Percentual, Carência e Área)](#1-1-1-talhao)
  - [1.1.2. Módulos `cultura/` e `insumo/` (Preços Fixados e Bula Sanitária)](#1-1-2-cultura-insumo)
  - [1.1.3. Módulos `aplicacao/` e `colheita/` (Manejo, Fotos e Conferência)](#1-1-3-aplicacao-colheita)
  - [1.1.4. Módulo `acerto/` (Fechamento "Acerto a Meia" e PIX)](#1-1-4-acerto)
  - [1.1.5. Módulos `usuario/` e `auth/` (Perfis Admin/Meeiro e JWT)](#1-1-5-usuario-auth)
  - [1.1.6. Módulos `ocorrencia/` e `notificacao/` (Pragas, Pedidos e Caixa de Entrada Única)](#1-1-6-ocorrencia-notificacao)
    - 🎓 **[Aula Sênior: Guia Didático do Módulo `notificacao/` e Próximos Conceitos](./AULA_NOTIFICACOES_E_CONCEITOS.md)**
- [1.2. Lógicas Complexas de Negócio](#1-2-logicas)
  - [1.2.1. Integridade Referencial e Bloqueio de Exclusão (`409 Conflict`)](#1-2-1-bloqueio-409)
  - [1.2.2. Prevalência da Maior Carência e Custo Congelado (`db.transaction`)](#1-2-2-carencia-custo)
  - [1.2.3. Regra do Acerto a Meia: Prazo de 7 Dias ou Exceção > R$ 10.000,00](#1-2-3-acerto-7-dias)
  - [1.2.4. Decisões de Tipagem no Banco (`ENUM`, `STRING` e `DECIMAL`)](#1-2-4-tipagem-banco)
  - [1.2.5. Por que decidimos assim? (Guia de Defesa para Banca / Futuro)](#1-2-5-decisoes-devolucao-precos)
  - [1.2.6. Mapa de Atenção antes de Implementar o Back-end (O que pode falhar vs. O que não é falha)](#1-2-6-mapa-atencao-backend)

---

<a id="1-visao-geral"></a>
## 1. Visão Geral e Arquitetura em Camadas

O `nezer-api` é construído com **Node.js + Express 5 + Sequelize + SQLite3 + JWT + Multer**, seguindo exatamente a mesma arquitetura modular em 4 camadas da Biblioteca (`jwt-api`):

```text
modulo/
├── modulo.model.js       # Define a tabela e os tipos de colunas no SQLite via Sequelize
├── modulo.service.js     # Contém TODA a regra de negócio, cálculos, travas e db.transaction()
├── modulo.controller.js  # Recebe req/res do Express e devolve o status HTTP correto (200, 201, 204, 400, 404, 409)
└── modulo.router.js      # Define as rotas REST e aplica middlewares (verifyToken / verifyAdmin)
```

### Por que usamos o estilo enxuto no `service.js` (`findAll` e `findById`)?
Nos métodos de leitura (`findAll` e `findById`), retornamos diretamente a consulta do Sequelize sem envolver em `try/catch` redundante nem lançar `throw new Error` quando não encontra o ID:
* Se o registro não existir, `findByPk` retorna `null` e o `controller` trata `if (!registro) return res.status(404)...`.
* Se usássemos `try/catch` com `throw` no `findById` do service, o erro cairia no `catch` do controller como **`500 Internal Server Error`** em vez de **`404 Not Found`**.

---

<a id="1-1-modulos"></a>
## 1.1. Módulos e Entidades do Back-end

<a id="1-1-1-talhao"></a>
### 1.1.1. Módulo `talhao/` (Quadras, Percentual, Carência e Área)

O projeto nasceu da vivência real no campo com **Goiaba, Tomate e Quiabo** (culturas de ciclo rápido e colheita múltipla), mas como `Talhao` se liga dinamicamente à tabela `Cultura` (`culturaId`), o sistema suporta **qualquer cultura agrícola** — incluindo **grãos (soja, milho)** e **tubérculos (batata, mandioca)**.

#### Por que cada campo mora dentro de `talhao.model.js`?

1. **Por que `percentualMeeiro` fica no `Talhao` (e não no `Usuario`)?**
   * No campo e pelo **Estatuto da Terra (Lei nº 4.504/1964)**, a proporção da parceria é combinada **por quadra plantada (Talhão)**.
   * O padrão é **50% / 50%** (`defaultValue: 50.0`), mas um mesmo meeiro pode cuidar de um talhão de Goiaba a `50%` e de uma estufa de Tomate altamente tecnificada a `40%`. Ao gerar o acerto daquele talhão, o sistema já lê `talhao.percentualMeeiro` direto.

2. **Por que `carenciaAte` e `ultimoInsumoNome` ficam no `Talhao`?**
   * Quem fica em período de carência após a pulverização é a **lavoura (o Talhão)**.
   * Guardar `carenciaAte` e `ultimoInsumoNome` direto no `Talhao` garante:
     * **Leitura instantânea:** Para exibir o selo **VERDE ("Liberado")** ou **VERMELHO ("Em carência até DD/MM")**, o sistema não precisa varrer todo o histórico de aplicações; basta checar `talhao.carenciaAte > hoje`.
     * **Funcionamento Offline:** Quando o celular do meeiro salva a lista de talhões no `localStorage`, o status sanitário e o nome do último defensivo já vão juntos.
     * **Explicação imediata no alerta:** O formulário de colheita já sabe mostrar na hora qual defensivo causou a carência sem precisar fazer `JOIN` pesado.

3. **Por que `area` é uma `STRING` (e não uma URL ou imagem)?**
   * Na agronomia, **`area`** é o tamanho físico do lote plantado — em `STRING` para aceitar tanto `"1.5 ha"` (hectares, comum em grãos/mandioca) quanto `"1.200 pés"` (comum em goiaba/tomate).
   * **Onde ficam as imagens (`urlFoto`)?** Ficam nas operações que exigem auditoria visual:
     * `Aplicacao.urlFoto` (foto da aplicação do defensivo);
     * `Colheita.urlFoto` (foto das caixas colhidas para o Admin conferir);
     * `AcertoFinanceiro.urlComprovantePix` (comprovante do pagamento PIX).

4. **Uso do `include` no `talhao.service.js` e Meeiros Ajudantes (`N:M`):**
   Tanto no `findAll` quanto no `findById`, incluímos `{ model: Cultura }`, `{ model: Usuario }` (o **Meeiro Responsável**, que recebe o Acerto Financeiro) e `{ model: Usuario, as: 'ajudantes' }` (relação `N:M` via tabela `TalhaoAjudante` para os **Meeiros Ajudantes** que também podem registrar aplicações e colheitas naquele talhão).

---

<a id="1-1-2-cultura-insumo"></a>
### 1.1.2. Módulos `cultura/` e `insumo/` (Preços Fixados, Ícone e Bula Sanitária)

* **`cultura.model.js`:** Possui `nomeCultura` (único), `descricao`, **`icone`** (`STRING`, default `'padrao'` — guarda apenas o identificador do SVG da galeria do front-end, ex: `'goiaba'`, `'tomate'`, mantendo o banco leve e seguro) e os **3 preços fixados pelo Admin** por canal de escoamento:
  * `precoMercado` (fruta de mesa / primeira linha, maior valor);
  * `precoAtacado` (CEASA / grandes volumes);
  * `precoPolpa` (fruta madura para indústria / suco / doce).
  * O meeiro nunca digita valor em R$ na colheita; ele escolhe o destino e a API puxa o preço da Cultura.
* **`insumo.model.js`:** Possui `nomeInsumo` (único), `tipoInsumo` (`DEFENSIVO`, `FERTILIZANTE`, `BIOLOGICO`, `OUTRO`), `unidadeMedida` (`L`, `ml`, `Kg`, `g`, `t`, `un`), `custoUnitario` (em R$ por **1 unidade** da `unidadeMedida`, usado nos descontos do Acerto Financeiro), **`quantidadeEstoque`** (`DECIMAL(10, 2)`), `carenciaDias` (dias de carência da bula oficial), **`urlNotaFiscal`** (caminho opcional da Nota Fiscal em **PDF ou imagem** enviada via `multer` para transparência do custo), **`statusCadastro`** (`ENUM('CONFIRMADO', 'PENDENTE_CONFIRMACAO')`) e **`ativo`** (`BOOLEAN` — quando `quantidadeEstoque` chega a `0` após as aplicações, `ativo` muda automaticamente para `false`, sumindo da tela de **Aplicação** e passando a aparecer apenas na tela de **Registrar Praga** para que o meeiro possa pedir reposição; insumos que ainda estão em estoque ficam bloqueados de serem pedidos novamente).
  * **Conversão Automática de Unidades (`config/unidades.js`):** Se o insumo está cadastrado em `L` (ex: 5 L no estoque a R$ 200,00/L) e o meeiro aplica `500 ml`, o sistema converte `500 ml -> 0.5 L` automaticamente antes de descontar do estoque (`4.5 L`) e calcular o custo da aplicação (`0.5 * 200 = R$ 100,00`), suportando Volume (`L <-> ml`), Massa (`t <-> Kg <-> g`) e `un`.
  * **Cálculo Automático e Reativação Segura:** Tanto no cadastro (`POST`) quanto na edição/reativação (`PUT` ou `PATCH /:id/ativo`), o Admin pode informar `custoUnitario` direto ou `valorTotalCompra` (que divide automaticamente pela `quantidadeEstoque`). Para reativar um insumo esgotado, é **obrigatório** informar `quantidadeEstoque > 0` e confirmar o `custoUnitario`.

---

<a id="1-1-3-aplicacao-colheita"></a>
### 1.1.3. Módulos `aplicacao/` e `colheita/` (Manejo, Fotos e Conferência)

* **`aplicacao.model.js` + `aplicacaoInsumo.model.js` (Múltiplos Insumos por Aplicação — "Mistura de Tanque"):**
  * Uma única `Aplicacao` no campo pode conter **1 ou vários insumos** (relação `N:M` via tabela intermediária `AplicacaoInsumo`).
  * **`Aplicacao` (cabeçalho da operação):** Registra `dataAplicacao`, `custoTotal` (soma dos itens da aplicação), `urlFoto`, `latitude`, `longitude`, `status` (`'REGISTRADA'` ou `'PENDENTE_INSUMO'` quando há item personalizado aguardando o Admin) e as FKs `talhaoId`, `usuarioId` e `acertoFinanceiroId` (nullable).
  * **`AplicacaoInsumo` (cada insumo usado naquela mistura):** Registra `aplicacaoId`, `insumoId`, `quantidadeAplicada`, `unMedida`, `custoUnitarioCongelado`, `custoItem`, `carenciaDiasAplicada` e `dataFimCarencia`.
  * **Fluxo do Insumo Personalizado na Hora:** Se o insumo não estiver na lista, o meeiro informa um nome personalizado (sem definir preço/carência). O sistema cria um pré-cadastro com `statusCadastro = 'PENDENTE_CONFIRMACAO'` (ou marca a aplicação como `'PENDENTE_INSUMO'`). Quando o **Admin** confirma o insumo preenchendo os dados completos (custo, carência da bula e Nota Fiscal em PDF/imagem), o sistema recalcula automaticamente o custo da aplicação (para entrar nos descontos do Acerto) e atualiza a carência do talhão!
* **`colheita.model.js`:** Registra `dataColheita`, `tipoDestino` (`MERCADO`, `ATACADO`, `POLPA`), `qntCaixas`, `valorCaixaFixado`, `valorTotal`, `urlFoto`, `latitude`, `longitude`, `emCarencia`, `termoCienciaAceito`, `statusConferencia` (`PENDENTE`, `APROVADA`, `REJEITADA`), `observacaoAdmin` e as FKs `talhaoId`, `usuarioId` e `acertoFinanceiroId`.
  * Toda colheita nasce `PENDENTE`. O Admin abre a foto (`urlFoto`), confere a quantidade e chama `PATCH /v1/colheitas/:id/conferir` para aprovar ou rejeitar. **Só colheitas `APROVADA` entram no Acerto Financeiro.**

---

<a id="1-1-4-acerto"></a>
### 1.1.4. Módulo `acerto/` (Fechamento "Acerto a Meia" e PIX)

* **`acerto.model.js`:** Armazena `dataAcerto`, `receitas`, `descontos`, `saldoLiquido`, `percentualMeeiro`, `valorAcerto` (Meeiro), `valorProdutor`, `statusPagamento` (`PENDENTE`, `PAGO`), `urlComprovantePix` (nullable) e as FKs `talhaoId` e `usuarioId`.
* Ao fechar o acerto dentro de `db.transaction()`, todas as colheitas aprovadas e aplicações incluídas têm seu `acertoFinanceiroId` preenchido com o ID do acerto recém-criado — impedindo cobrança ou pagamento duplicado no mês seguinte.

---

<a id="1-1-5-usuario-auth"></a>
### 1.1.5. Módulos `usuario/` e `auth/` (Perfis Admin/Meeiro/Ajudante, `mustChangePassword` e JWT)

* **`usuario.model.js`:** Armazena `nome`, `email` (opcional, único), `telefone` (`STRING`), `cpf` (obrigatório, único — usado no login), `senha` (hash bcrypt), **`perfil` (`ENUM('ADMIN', 'MEEIRO', 'AJUDANTE')`, default `'MEEIRO'`)**, `ativo` (`false` bloqueia o login preservando o histórico) e **`mustChangePassword`** (`BOOLEAN`, default `true`). Sobrescreve `toJSON()` para nunca retornar `senha` no JSON.
  * **Por que `perfil` (`ENUM`) em vez de `isAdmin` (`BOOLEAN`)?** Como existem 3 níveis de acesso (`ADMIN`, `MEEIRO` e `AJUDANTE`), um booleano não conseguiria separar o `MEEIRO` (que vê demonstrativos financeiros) do `AJUDANTE` (que só lança campo).
* **`auth/` (`auth.router.js`, `auth.controller.js`, `auth.service.js`, `auth.middleware.js`, `refreshToken.model.js`, `logoutList.model.js`):**
  * **Login flexível (`CPF` ou `E-mail`):** Aceita um único campo `identificador`; se contiver `@`, busca por e-mail; caso contrário, limpa a pontuação e busca por CPF.
  * **Fluxo do primeiro acesso (`mustChangePassword`):** Quando o Admin pré-cadastra um meeiro com senha temporária, `mustChangePassword` nasce `true`. O `login` e o `/me` devolvem essa flag para o Front-end redirecionar o usuário à tela de definição de senha, que chama `PATCH /v1/auth/trocar-senha` (atualizando a senha com `bcrypt` e marcando `mustChangePassword = false`).
  * **Por que existem dois middlewares de permissão (`verifyAdmin` e `verifyUser`) além do `verifyToken`?**
    1. `verifyToken`: Garante que o usuário está logado (usado em rotas que todos os 3 perfis usam, como registrar aplicações e colheitas).
    2. `verifyAdmin`: Exige `perfil === 'ADMIN'` (protege cadastros de culturas, preços, insumos, talhões, usuários, conferência de colheitas e criação de acertos).
    3. `verifyUser`: Libera para `ADMIN` e `MEEIRO`, bloqueando `AJUDANTE` (`403 Forbidden`) — usado para proteger a consulta do **Acerto Financeiro / Demonstrativo** (já que o ajudante não vê valores financeiros) e para permitir que o `MEEIRO` também cadastre o próprio `AJUDANTE` em `POST /v1/usuarios` (travado no controller para aceitar somente `perfil: 'AJUDANTE'`).

---

<a id="1-1-6-ocorrencia-notificacao"></a>
### 1.1.6. Módulos `ocorrencia/` e `notificacao/` (Pragas, Pedidos de Insumo e Mensageria)

Seguindo **Clean Code (Princípio da Responsabilidade Única)**, separamos o registro agrícola de campo da caixa de entrada de avisos do usuário:

* **`ocorrencia.model.js` (Domínio de Campo):** Registra pragas ou doenças encontradas no talhão (`dataOcorrencia`, `descricao`, `urlFoto`, `insumoSugerido`, `status`: `ENUM('ABERTA', 'INSUMO_SOLICITADO', 'INSUMO_DISPONIVEL', 'RESOLVIDA')`, `observacaoAdmin`) ligadas a `talhaoId`, `usuarioId` e `insumoId` (opcional). O meeiro pode pedir um insumo já existente **ou** sugerir um nome personalizado (`insumoSugerido`); quando o produto chega, o Admin realiza o cadastro completo (custo e carência da bula) e confirma que chegou — assim o meeiro já seleciona o insumo pronto na hora de aplicar sem preencher bula.
* **`notificacao.model.js` (Caixa de Entrada Única):** Centraliza os avisos para **Meeiros** (`COLHEITA_APROVADA`, `COLHEITA_AJUSTADA`, `COLHEITA_REJEITADA`, `INSUMO_DISPONIVEL`, `INSUMO_CONFIRMADO`, `ACERTO_GERADO`, `ACERTO_PAGO`) e para o **Administrador** (`COLHEITA_REGISTRADA`, `APLICACAO_REGISTRADA`, `INSUMO_PENDENTE`, `PRAGA_REPORTADA`, `AJUDANTE_REGISTRADO`), com `lida`, `referenciaTipo`/`referenciaId` e `dadosExtras` (`JSON`, ex: `{ antes: 40, depois: 38 }`).
  * **Diferença entre `INSUMO_DISPONIVEL` e `INSUMO_CONFIRMADO`:** `INSUMO_DISPONIVEL` nasce na `Ocorrencia` (o Admin comprou/separou o insumo pedido para uma praga e avisa que chegou no barracão); já `INSUMO_CONFIRMADO` nasce no `Insumo` (o meeiro já havia aplicado um insumo personalizado fora da lista, e o Admin validou o cadastro preenchendo custo e carência da bula).
  * **Zero duplicação:** O `notificacao.service.js` expõe uma função única `notificar(...)` que é chamada pelos demais services (`colheita`, `aplicacao`, `ocorrencia`, `insumo`, `acerto`, `usuario`), mantendo o sininho do front-end conectado a um único endpoint (`/v1/notificacoes`).

---

<a id="1-2-logicas"></a>
## 1.2. Lógicas Complexas de Negócio

<a id="1-2-1-bloqueio-409"></a>
### 1.2.1. Integridade Referencial e Bloqueio de Exclusão (`409 Conflict`)

Nunca podemos excluir uma entidade que esteja vinculada a um usuário ou a registros operacionais, pois isso quebraria a rastreabilidade exigida pela **INC nº 02/2018 (MAPA/ANVISA)** e o histórico financeiro do produtor.

No `talhao.service.js`, o método `delete(id)` executa **duas travas antes de destruir**:
```javascript
delete: async (id) => {
    const talhao = await Talhao.findByPk(id);
    if (!talhao) throw new Error('Talhão não encontrado');

    // 1. Verifica se existe um usuario (meeiro) vinculado a este talhao
    if (talhao.usuarioId) {
        throw new Error('Não foi possível excluir talhão pois possui registros vinculados (meeiro responsável ativo neste talhão).');
    }

    // 2. Verifica se ja existem aplicacoes, colheitas ou acertos registrados neste talhao
    const aplicacaoCount = await Aplicacao.count({ where: { talhaoId: id } });
    const colheitaCount = await Colheita.count({ where: { talhaoId: id } });
    const acertoCount = await AcertoFinanceiro.count({ where: { talhaoId: id } });

    if (aplicacaoCount > 0 || colheitaCount > 0 || acertoCount > 0) {
        throw new Error('Não foi possível excluir talhão pois possui registros vinculados (aplicações, colheitas ou acertos).');
    }

    await talhao.destroy();
}
```
E o `talhao.controller.js` intercepta `'possui registros vinculados'` e devolve **`HTTP 409 Conflict`**. O mesmo padrão de trava `409` se aplica a:
* **`Cultura`:** Bloqueia se `Talhao.count({ where: { culturaId: id } }) > 0`.
* **`Insumo`:** Bloqueia se `AplicacaoInsumo.count({ where: { insumoId: id } }) > 0`.
* **`Usuario` (Soft Delete / Arquivamento via `ativo`):** Só bloqueia (`409`) se o usuário possuir `AcertoFinanceiro` com `statusPagamento: 'PENDENTE'` ou `Colheita`/`Aplicacao` em aberto (`acertoFinanceiroId: null`). Se estiver tudo quitado, `toggleAtivo(id, false)` **desvincula os talhões automaticamente**, revoga os Refresh Tokens e oculta o usuário (`ativo = false`) na aba de Arquivados — podendo ser reativado depois com o mesmo login e senha (`ativo = true`).

> **Desvinculação manual de Talhão (`PATCH /v1/talhoes/:id/desvincular`):** O Admin também pode desvincular um meeiro de um talhão específico (sem arquivar o meeiro e sem apagar o talhão). Quando um talhão fica sem meeiro (`usuarioId = null`), ele fica sob gestão direta do Administrador (sem necessidade de Acerto a Meia), mantendo o registro de colheitas/insumos para controle próprio e futuro export em CSV (ex: Imposto de Renda).

> **Evoluções Futuras (Pós-MVP):**
> * **Exportação em CSV:** Geração de relatórios `.csv` filtrados por talhão, meeiro específico ou geral (todos os meeiros) por ano, mês ou período de datas.
> * **Armazenamento em Nuvem (Cloudflare R2) + Compressão:** Migração do `uploads/` local para **Cloudflare R2** (10 GB gratuitos no plano free, gerando links públicos S3-compatíveis) combinada com compressão de imagens para **WebP** no front-end (`<canvas>`) ou no back-end (`sharp`).

---

<a id="1-2-2-carencia-custo"></a>
### 1.2.2. Prevalência da Maior Carência e Custo Congelado (`db.transaction`)

No `aplicacao.service.js`, tudo roda dentro de `const t = await db.transaction()`:
1. **Custo Unitário Congelado (por item):** Para cada insumo da lista enviada na aplicação, copia `insumo.custoUnitario` para `custoUnitarioCongelado` em `AplicacaoInsumo`, calcula `custoItem = quantidadeAplicada * custoUnitarioCongelado` e soma tudo em `aplicacao.custoTotal`. Se o preço do insumo subir no mês seguinte, o passado financeiro nunca muda.
2. **Prevalência da Maior Carência (entre todos os insumos da mistura):**
   * Se na mesma aplicação (ou no mesmo dia) forem usados um defensivo de **10 dias** de carência e um adubo de **0 dias**, o talhão **não pode cair para 0 dias**!
   * Regra: Para cada item da aplicação, calcula `dataFimCarencia` e compara a **maior** delas com `talhao.carenciaAte`. Só atualiza `talhao.carenciaAte` e `talhao.ultimoInsumoNome` se `insumo.carenciaDias > 0` **E** (`!talhao.carenciaAte` **OU** `maiorDataFimCarencia > new Date(talhao.carenciaAte)`).

---

<a id="1-2-3-acerto-7-dias"></a>
### 1.2.3. Regra do Acerto a Meia: Prazo de 7 Dias ou Exceção > R$ 10.000,00

No `acerto.service.js`, dentro de `db.transaction()` (somente para talhões com meeiro vinculado `talhao.usuarioId !== null`, filtrando os lançamentos pelo `talhaoId` para incluir registros feitos também por `AJUDANTE` ou `ADMIN`):
1. Verifica se não há aplicações pendentes (`status: 'PENDENTE_INSUMO'`) naquele talhão. Caso existam colheitas `PENDENTE`, elas **não bloqueiam** o acerto — apenas ficam de fora deste fechamento (com aviso prévio ao Admin na interface) e entram no próximo acerto após aprovadas.
2. Soma `receitas` (colheitas `APROVADA` do talhão com `acertoFinanceiroId: null`), `descontosInsumos` (aplicações do talhão com `acertoFinanceiroId: null`) e `descontosDevolucoes` (`Devolucao` do talhão com `acertoFinanceiroId: null`).
3. Calcula `descontos = descontosInsumos + descontosDevolucoes` e `saldoLiquido = receitas - descontos`. Se `saldoLiquido <= 0` (ex.: início de safra só com custos de adubação/defensivos), **bloqueia o fechamento** mantendo os custos acumulados em aberto para abater nas próximas colheitas.
4. Calcula `valorAcerto = saldoLiquido * (talhao.percentualMeeiro / 100)` e `valorProdutor = saldoLiquido - valorAcerto`. Dessa forma, perdas e devoluções pós-venda abatem no líquido e são divididas na proporção da parceria (ex.: 50/50), sem alterar a `Colheita` original.
3. Busca o `ultimoAcerto` do talhão e calcula `diasPassados`:
   * Se `diasPassados < 7` **E** `valorAcerto <= 10000` -> **Bloqueia (`400 Bad Request`)** com a mensagem: *"O intervalo mínimo entre acertos é de 7 dias. Acertos antecipados só são permitidos quando o valor ultrapassa R$ 10.000,00."*
   * Se `diasPassados >= 7` **OU** `valorAcerto > 10000` -> **Libera o Acerto!**

---

<a id="1-2-4-tipagem-banco"></a>
### 1.2.4. Decisões de Tipagem no Banco (`ENUM`, `STRING` e `DECIMAL`)

Decisões aplicadas diretamente nos `.model.js` para garantir integridade e compatibilidade com o SQLite:

1. **O que é `ENUM` e por que ele foi a escolha correta (em vez de `ARRAY`, `STRING` ou `BOOLEAN`)?**
   * **O que é:** `DataTypes.ENUM('OPCAO_A', 'OPCAO_B', ...)` restringe a coluna para aceitar **apenas 1 valor** dentre uma lista fechada de opções pré-definidas.
   * **Por que não `DataTypes.ARRAY`?** Além de só funcionar no PostgreSQL (quebra no SQLite), `ARRAY` serve para guardar *vários itens dentro da mesma célula*, enquanto caixas de seleção (`<select>`) precisam salvar *uma única opção escolhida*.
   * **Onde o `ENUM` resolveu problemas reais do projeto:**
     * **`Usuario.perfil` (`'ADMIN'`, `'MEEIRO'`, `'AJUDANTE'`):** Um `BOOLEAN` (`isAdmin`) não conseguiria distinguir o `MEEIRO` (que vê o financeiro) do `AJUDANTE` (que só lança campo).
     * **Fluxos e opções fixas:** `Colheita.unMedida` (`'CX'`, `'KG'`, com padrão `'CX'` e conversão via `cultura.pesoCaixaKg`), `Colheita.statusConferencia` (`'PENDENTE'`, `'APROVADA'`, `'REJEITADA'`), `AcertoFinanceiro.statusPagamento` (`'PENDENTE'`, `'PAGO'`) e `Insumo.statusCadastro` (`'CONFIRMADO'`, `'PENDENTE_CONFIRMACAO'`). Os canais de venda deixam de ser `ENUM` fixo e passam a ser dinâmicos em `DestinoVenda` + `CulturaPreco` (sempre precificados por `precoPorKg`), suportando também o destino `"Outro / Personalizado"` fechado pelo Admin na conferência. Assim, o próprio banco impede gravações inválidas vindas de fora do front-end.

2. **Por que `cpf` e `telefone` são `STRING` (e nunca `DECIMAL` ou `INTEGER`)?**
   * Tipos numéricos apagam **zeros à esquerda** (como CPFs iniciados em `0` ou DDDs como `011`) e impedem armazenar formatação. Como `cpf` é usado no login, ele também recebe `unique: true`.

3. **Por que `DECIMAL(10, 2)` em dinheiro e quantidades?**
   * Garante precisão exata de **2 casas decimais (centavos)** em preços, custos congelados e acertos, evitando distorções de arredondamento de ponto flutuante (`FLOAT`) ou truncamento de `DECIMAL` sem escala.


4. **Dados espelhados nos Models para funcionar Offline:**
   * Alguns campos ficam salvos direto nas tabelas principais para o celular conseguir operar sem internet usando apenas o cache local (`localStorage`/IndexedDB):
     * `Talhao.carenciaAte` e `Talhao.ultimoInsumoNome`: o app sabe na hora se o talhão está em carência e qual defensivo causou o bloqueio sem precisar consultar o histórico de `Aplicacao`.
     * `Cultura` (`pesoCaixaKg`), `DestinoVenda` + `CulturaPreco` (`precoPorKg`) e `Insumo` (`unidadeMedida`, `carenciaDias`): permitem calcular estimativas e alertas localmente no campo antes mesmo de sincronizar.

5. **Segurança / LGPD — `bcrypt` vs. Criptografia Reversível (`config/crypto.js`):**
   * **`senha` (`bcrypt` — Hash irreversível):** Usa `bcrypt.hash(senha, 10)` ao criar/trocar senha e `bcrypt.compare(digitada, hashDoBanco)` no login. O `bcrypt` não tem volta e gera um *salt* diferente a cada execução (o fator `10` fica embutido dentro do próprio hash, por isso o `compare` não precisa recebê-lo). Nunca é descriptografada e nunca sai no `toJSON()`.
   * **`cpf` e `telefone` (`AES-256-CBC` em `config/crypto.js` — Criptografia reversível):** Por serem dados pessoais sensíveis (LGPD) que ainda precisam ser **buscados no login** (`findByCpf`) e **exibidos** no Demonstrativo/contato, não podemos usar `bcrypt`. Usamos criptografia simétrica com chave `CRYPTO_SECRET` do `.env`, permitindo buscar o CPF cifrado no SQLite e descriptografar apenas quando necessário no servidor.

---

<a id="1-2-5-decisoes-devolucao-precos"></a>
### 1.2.5. Por que decidimos assim? (Guia de Defesa para Banca / Futuro)

Esta seção registra o **porquê** das escolhas de modelagem e o **porquê de termos descartado alternativas** que causariam problemas no campo ou no código:

1. **Por que `Devolucao` é uma entidade separada (em vez de editar `Colheita` ou usar `tipo = 'DEVOLUCAO'` na mesma tabela)?**
   * **O problema real:** A conferência na câmara fria acontece no dia da colheita, mas perdas por fungo, apodrecimento ou recusa do comprador só aparecem dias depois na entrega.
   * **Por que não editar a `Colheita` original:** Apagaria o histórico real da câmara fria, geraria desconfiança no meeiro e quebraria a janela de 48h.
   * **Por que não misturar na mesma tabela `Colheita`:** Exigiria encher o `colheita.service.js` de exceções (`if (tipo !== 'DEVOLUCAO')`) para não disparar carência, foto obrigatória de colheita nem distorcer o volume colhido. Como tabela separada, `Devolucao` fica limpa e entra apenas no cálculo do `AcertoFinanceiro`.

2. **Por que `Devolucao` abate no saldo líquido geral (50/50) em vez de "repor caixas" na próxima colheita?**
   * **Por que descartamos a reposição automática de caixas:** Se o meeiro colhe `20` caixas em um dia para uma entrega e o sistema descontasse `5` caixas antigas ali dentro (pagando `15`), confundiria o conferente na câmara fria e geraria atrito com o meeiro.
   * **Por que abater no líquido (50/50):** Mantém toda colheita física 100% fiel ao que entrou no dia (`20` colhidas = `20` conferidas = `20` contabilizadas) e lança as perdas separadamente no Demonstrativo de Rateio (`Receita Bruta − Insumos − Devoluções = Saldo Líquido`). Como o saldo líquido é dividido pela parceria (ex.: 50/50), o prejuízo da perda é repartido igualmente entre produtor e meeiro.

3. **Por que `DestinoVenda` + `CulturaPreco` em `precoPorKg` (com padrão `CX` no lançamento)?**
   * **Por que saímos das 3 colunas fixas (`precoMercado`, `precoAtacado`, `precoPolpa`):** Sempre que surgisse um novo comprador/canal (como **Cooperativa** ou **Escola**), seria necessário alterar o banco (`ENUM` e colunas) e o código. Com `DestinoVenda` + `CulturaPreco`, o Admin cria quantos canais quiser sem mexer no código.
   * **Por que o Admin cadastra o preço sempre por `Kg` (`precoPorKg`), mas o padrão do campo continua em Caixa (`CX`):** Padronizar a base em `Kg` evita ambiguidade na tabela de preços, e o campo `cultura.pesoCaixaKg` (padrão `20.00 kg`) converte automaticamente para o valor da caixa (`precoPorKg * pesoCaixaKg`). No dia a dia da roça, o lançamento padrão continua sendo em `CX` (aceitando também `KG` com decimais, mas descartando gramas `g` por não fazer sentido no rateio).
   * **Por que `"Outro / Personalizado"` não deixa o meeiro digitar R$:** Mantém a regra antifraude e antierro de o meeiro nunca digitar valor financeiro. Ele informa apenas o nome do local e o **Admin preenche e confirma o valor do Kg** na conferência.

4. **Por que Arquitetura em Camadas (`Router → Controller → Service → Model`) em vez de Clean Architecture / DDD ou NestJS?**
   * Para um MVP de TCC desenvolvido por 1 pessoa, a arquitetura em camadas entrega separação clara de responsabilidades (HTTP no `Controller`, regras e transações no `Service`, schema no `Model`) sem o excesso de interfaces, mappers e boilerplate de Clean Architecture/DDD, mantendo o código pronto para evoluir para repositórios desacoplados no futuro.

5. **Por que Banco Dual-Mode (`PostgreSQL` via `DATABASE_URL` + `SQLite` local)?**
   * Evita depender de Docker ou internet para programar e testar localmente (`SQLite` zero-configuração), enquanto permite subir em produção na nuvem com `PostgreSQL` (Neon) apenas configurando `DATABASE_URL` no `.env`, sem reescrever queries.

6. **Por que Upload com `Multer` (memória) + `Sharp` (WebP) + `Cloudflare R2` (fallback `uploads/`)?**
   * **Por que não salvar foto dentro do banco (`BLOB`)?** Deixa o banco pesado, lento para backups e caro no plano gratuito.
   * **Por que não salvar só em disco local em produção?** Servidores em nuvem gratuitos costumam apagar arquivos locais a cada deploy/reinício. Comprimir para **WebP (`1280px`)** antes de enviar ao R2 economiza dados móveis no campo e espaço no storage.

7. **Por que Alerta Sanitário com Termo de Ciência em vez de bloqueio total da colheita?**
   * Na rotina agrícola real, pode existir colheita para descarte, amostra ou liberação técnica excepcional. Bloquear 100% travaria o registro real; exigir o **Termo de Ciência** + destacar em vermelho para o Admin garante rastreabilidade, proteção jurídica e controle sanitário sem impedir o registro.

8. **Por que Criptografia Determinística (`AES-256-CBC`) no CPF em vez de `bcrypt`?**
   * Senha usa `bcrypt` (hash irreversível com *salt* aleatório) porque nunca precisa ser lida de volta nem buscada por igualdade. Já o `cpf` precisa ser **buscado no login** (`findByCpf`) e **exibido** no demonstrativo; com AES-256-CBC determinístico protegemos o dado em repouso (LGPD) mantendo busca e `unique: true` no banco.

9. **Blindagens extras contra Furos de Regra de Negócio:**
   * **Confirmação retroativa de Insumo Personalizado (`insumo.service.js`):** Ao confirmar um insumo `PENDENTE_CONFIRMACAO`, uma transação recalcula automaticamente o `custoItem` e a carência das aplicações que estavam em `PENDENTE_INSUMO`, destravando o `Talhao` para o próximo acerto e notificando o meeiro.
   * **Fila por Nota Fiscal / Lote (`PEPS / FIFO`) na reposição de estoque (`PATCH /v1/insumos/:id/repor`):** Se o Admin compra mais insumo antes de o galão anterior zerar, o meeiro continua vendo 1 única opção unificada na tela, mas o consumo esgota primeiro o resto do lote antigo pelo preço da nota antiga e depois aplica 100% o preço exato da Nota Fiscal nova — evitando o efeito "ninho de gato" do Custo Médio Ponderado, que distorce o preço unitário em relação à nota física na mesa.
   * **Titularidade financeira pelo `talhaoId` e trava na troca de Meeiro (`409 Conflict`):** Como `AJUDANTE` e `ADMIN` também lançam aplicações/colheitas no talhão, o dono financeiro dos lançamentos é sempre o `MEEIRO` responsável pelo `Talhao` (`talhao.usuarioId`). Por isso, o sistema bloqueia (`409`) trocar ou desvincular o meeiro responsável de um talhão enquanto houver lançamentos em aberto (`acertoFinanceiroId = null`), evitando que receitas/despesas de um meeiro migrem para outro.
   * **Trava de Saldo Negativo (`saldoLiquido <= 0`):** Em meses de plantio/tratamento sem colheita suficiente, impede gerar "pagamento negativo" e mantém os custos em aberto acumulando para abater nas colheitas seguintes.

---

<a id="1-2-6-mapa-atencao-backend"></a>
### 1.2.6. Mapa de Atenção antes de Implementar o Back-end (O que pode falhar vs. O que não é falha)

> **Como usar esta seção:** Leia estes pontos **antes** de programar os módulos restantes (`colheita/`, `acerto/`, `devolucao/`, `destino/`, `ocorrencia/` e `relatorio/`). Nenhum código novo foi gerado para eles ainda — esta lista existe para você enxergar as armadilhas antes de escrever!

#### A. O que PODE FALHAR se você não tratar na hora de programar

1. **`acerto.service.js` — Colheitas `PENDENTE` no momento do Acerto (`RN05` e `RN17`):**
   * **A regra real do campo:** É comum o meeiro colher no mesmo dia em que o Admin vai fechar o acerto das colheitas anteriores já confirmadas. Por isso, colheitas `PENDENTE` **não bloqueiam** o fechamento do acerto, mas **nunca entram** na soma (nem contam para destravar a regra de `> R$ 10.000,00`, evitando que um erro de digitação de `100` caixas em vez de `10` libere ou infle o acerto!).
   * **Como implementar quando codar:** O endpoint/tela informa quantas colheitas `PENDENTE` existem no talhão com o aviso *"Existem X colheitas pendentes que não entrarão neste acerto"*, fechando apenas as `APROVADA`. Enquanto uma colheita ainda estiver `PENDENTE` (ou na fila offline), o autor ou o Admin também pode excluí-la caso tenha sido lançada errada.

2. **`colheita.service.js` + `cultura/` — Preço mudando no servidor enquanto a colheita estava Offline (`RN18`):**
   * **O risco:** Meeiro colhe na sexta offline (`R$ 4,00/kg`). No sábado o Admin muda o preço para `R$ 3,00/kg`. Na segunda o celular sincroniza. Se o `colheita.service.js` buscar apenas `{ ativo: true }` sobrescrito, a colheita de sexta recebe o preço errado de sábado.
   * **Como evitar quando codar:** Em `CulturaPreco`, ao mudar preço, desative/mantenha o anterior e crie nova linha com `valeAPartirDe`; no `colheita.service.js`, busque o preço onde `valeAPartirDe <= dataColheita` ordenado por `valeAPartirDe DESC`.

3. **`aplicacao.service.js` + Sincronização Offline — Estoque insuficiente no sistema para veneno JÁ aplicado na planta:**
   * **O risco:** Dois meeiros sem internet usam o galão do barracão (ou o Admin demorou para lançar a Nota Fiscal de compra no sistema). Quando o celular sincroniza horas depois, `Estoque insuficiente` barra a aplicação — mas **o defensivo já foi pulverizado na roça** e o talhão ficaria sem o alerta de carência!
   * **Como tratar:** Ou orientar no fluxo de `Envios (ERRO)` que o Admin reponha o estoque (`PATCH /v1/insumos/:id/repor`) para o meeiro tocar em *"Tentar novamente"*, ou evoluir futuramente para um status `PENDENTE_ESTOQUE` que já aplica a carência sanitária imediatamente no talhão.

4. **`devolucao.service.js` — Associação ao Meeiro/Talhão e Entrada no Próximo Acerto (`RN19`):**
   * **Por que não amarrar a uma `colheitaId` obrigatória:** Na entrega, caixas podem vir misturadas ou a colheita original já ter sido paga via PIX. Nunca se reabre acerto `PAGO` nem se pede devolução de PIX.
   * **Como implementar quando codar:** Associar a `Devolucao` ao **Meeiro (`usuarioId`) e Talhão** (deixando o campo `observacao` livre para anotar qual entrega/dia gerou a devolução) com `acertoFinanceiroId: null`, entrando automaticamente como desconto no **próximo** acerto financeiro.

5. **`talhao.service.js` e `ocorrencia.service.js` — Troca de Cultura pelo Admin e Aprovação/Recusa de Sugestão de Insumo:**
   * **Troca de Cultura liberada para o Admin:** Se uma lavoura der perda por doença ou encerrar ciclo antes do prazo do acerto, o **Admin** pode trocar a `culturaId` do talhão sem bloqueio (pois as colheitas anteriores já guardam seus preços e pesos congelados em `Colheita`).
   * **Sugestão de Insumo em Pragas (`RF16`):** No módulo `ocorrencia/`, lembrar de permitir ao Admin tanto **aprovar** (comprando/disponibilizando o insumo) quanto **negar/recusar** a sugestão do meeiro com justificativa em `observacaoAdmin`, disparando notificação ao meeiro.

6. **Validação de Data do Relógio do Celular ("efeito Subway Surfers" — `dataColheita` / `dataAplicacao`):**
   * **O risco:** Usuário adiantar o relógio do celular offline para tentar registrar colheita fingindo que a data de carência já passou.
   * **Como implementar quando codar:** Todas as travas críticas (como verificar carência ativa e validar se a data está no futuro) devem sempre comparar contra a **data/hora real do servidor** na sincronização, rejeitando datas futuras em relação ao servidor e recalculando `emCarencia` pelo banco.

---

#### B. O que NÃO É FALHA (Não precisa perder tempo se preocupando no MVP)

* **Diferença de 1 centavo na divisão 50/50 (ex.: `R$ 10,01`):** Ao calcular `valorAcerto = Number((saldoLiquido * percentual / 100).toFixed(2))` e `valorProdutor = Number((saldoLiquido - valorAcerto).toFixed(2))`, a soma dos dois bate 100% com o `saldoLiquido` sem sumir nem criar centavos.
* **Escalabilidade para milhares de requisições por segundo:** A rotina de uma propriedade rural tem dezenas de registros por dia. O uso correto de `db.transaction()` no Sequelize já garante consistência sem precisar de filas RabbitMQ/Kafka ou Redis no MVP.
* **Exclusão de registros antigos:** Como você já usa travas `409 Conflict` e `ativo = false` (arquivamento), não há risco de `CASCADE DELETE` apagar histórico financeiro acidentalmente.
