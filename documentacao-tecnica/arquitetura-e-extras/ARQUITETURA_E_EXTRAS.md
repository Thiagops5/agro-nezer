# 5. Arquitetura de Dados, Rotas da API e Glossário — Nezer Agro

> **O que é este documento e como ele facilita a compreensão do código?**
> Este arquivo reúne em um só lugar as documentações complementares de alto valor para o TCC: o **DER (Modelo Entidade-Relacionamento)**, o **Dicionário de Dados**, o **Catálogo de Endpoints REST**, os **Diagramas de Sequência** e o **Glossário Agronômico e Jurídico**.

---

## 5.1. Modelo Entidade-Relacionamento (DER)

```mermaid
erDiagram
    USUARIO ||--o{ TALHAO : "responsavel por (usuarioId)"
    USUARIO ||--o{ APLICACAO : "registra (usuarioId)"
    USUARIO ||--o{ COLHEITA : "colhe (usuarioId)"
    USUARIO ||--o{ ACERTO_FINANCEIRO : "recebe (usuarioId)"

    CULTURA ||--o{ TALHAO : "plantada em (culturaId)"
    CULTURA ||--o{ CULTURA_PRECO : "define precoPorKg (culturaId)"
    DESTINO_VENDA ||--o{ CULTURA_PRECO : "canal de venda (destinoId)"
    DESTINO_VENDA |o--o{ COLHEITA : "destino oficial (destinoId)"
    DESTINO_VENDA |o--o{ DEVOLUCAO : "canal (destinoId)"

    TALHAO ||--o{ APLICACAO : "recebe manejo (talhaoId)"
    TALHAO ||--o{ COLHEITA : "produz (talhaoId)"
    TALHAO ||--o{ DEVOLUCAO : "perda/refugo (talhaoId)"
    TALHAO ||--o{ ACERTO_FINANCEIRO : "apura rateio (talhaoId)"

    USUARIO ||--o{ DEVOLUCAO : "meeiro atribuido (usuarioId)"
    COLHEITA |o--o{ DEVOLUCAO : "origem opcional (colheitaId)"

    INSUMO ||--o{ APLICACAO_INSUMO : "compoe (insumoId)"
    APLICACAO ||--|{ APLICACAO_INSUMO : "possui itens (aplicacaoId)"

    ACERTO_FINANCEIRO |o--o{ APLICACAO : "desconta (acertoFinanceiroId)"
    ACERTO_FINANCEIRO |o--o{ COLHEITA : "contabiliza (acertoFinanceiroId)"
    ACERTO_FINANCEIRO |o--o{ DEVOLUCAO : "desconta perda (acertoFinanceiroId)"

    TALHAO ||--o{ OCORRENCIA : "registra praga (talhaoId)"
    USUARIO ||--o{ OCORRENCIA : "reporta (usuarioId)"
    INSUMO |o--o{ OCORRENCIA : "atende pedido (insumoId)"
    USUARIO ||--o{ NOTIFICACAO : "recebe (usuarioId)"
```

---

## 5.2. Catálogo de Endpoints da API REST (`/v1/*`)

| Módulo | Rota | Permissão | Descrição |
| :--- | :--- | :---: | :--- |
| **Auth** | `POST /v1/auth/login` / `refresh` / `logout` \| `GET/PUT /me` \| `PATCH /trocar-senha` | Pública / Logado | Login (CPF/E-mail), edição do próprio perfil e troca de senha no 1º acesso. |
| **Usuários** | `GET`, `GET /arquivados`, `POST`, `PUT`, `PATCH /:id/ativo`, `DELETE /v1/usuarios` | Admin \| Meeiro (só Ajudante no `POST`) | Gestão de perfis (`ADMIN`, `MEEIRO`, `AJUDANTE`) e arquivamento seguro. |
| **Culturas** | `GET /v1/culturas` \| `POST`, `PUT`, `DELETE` | Logado \| Admin | Cadastro de culturas, `icone`, `pesoCaixaKg` e preços por `Kg` em canais dinâmicos (`CulturaPreco`). |
| **Destinos** | `GET /v1/destinos` \| `POST`, `PUT`, `PATCH /:id/ativo` | Logado \| Admin | Canais dinâmicos de venda (*Mercado, Atacado, Polpa, Cooperativa, Escola*, etc.). |
| **Insumos** | `GET /v1/insumos` (`/pendentes`, `/esgotados`) \| `POST`, `PUT`, `PATCH /:id/ativo`, `PATCH /:id/repor`, `DELETE` | Logado \| Admin | Catálogo, estoque, reposição por fila de Nota Fiscal (`PEPS / FIFO`), conversão de unidades e confirmação retroativa de insumo pendente. |
| **Talhões** | `GET /v1/talhoes` \| `POST`, `PUT`, `PATCH /:id/desvincular`, `DELETE` | Logado (filtrado) \| Admin | Quadras de plantio, `ajudantes`, desvinculação e status de carência. |
| **Aplicações** | `GET`, `POST /v1/aplicacoes` | Logado | Registro de aplicação com foto, custo congelado e atualização de carência. |
| **Colheitas** | `GET`, `POST /v1/colheitas` \| `PATCH /:id/conferir` | Logado \| Admin | Registro (`CX` padrão ou `KG`), Termo de Ciência e conferência (com preço por `Kg` quando `"Outro"`). |
| **Devoluções** | `GET`, `POST /v1/devolucoes` \| `DELETE` | Logado \| Admin | Perdas/devoluções pós-venda abatidas do saldo líquido (50/50) no acerto. |
| **Acertos** | `GET /v1/acertos` \| `POST` \| `PATCH /:id/pagar` | Logado \| Admin | Fechamento do Acerto a Meia (7 dias ou > R$ 10k) descontando insumos e devoluções + anexo PIX. |
| **Ocorrências** | `GET`, `POST /v1/ocorrencias` \| `PATCH /:id` | Logado \| Admin | Registro de pragas com foto/pedido de insumo e aviso de chegada. |
| **Notificações** | `GET /v1/notificacoes` \| `PATCH /:id/lida` | Logado | Caixa de entrada única de avisos do usuário. |
| **Relatórios** | `GET /v1/relatorios/dashboard` | Logado | Indicadores consolidados para os cards do Dashboard. |

---

## 5.3. Diagramas de Sequência das Transações Críticas

```mermaid
sequenceDiagram
    actor Meeiro
    participant App as nezer-app
    participant Service as aplicacao.service.js
    participant DB as SQLite (db.transaction)

    Meeiro->>App: Seleciona Talhão, Insumo, Quantidade e Foto
    App->>Service: POST /v1/aplicacoes
    Service->>DB: Inicia Transação (t)
    Note over Service: Congela custoUnitarioCongelado<br/>Calcula dataFimCarencia = hoje + carenciaDias
    Service->>DB: Cria Aplicacao (transaction: t)
    alt insumo.carenciaDias > 0 E dataFimCarencia > talhao.carenciaAte
        Service->>DB: Atualiza talhao.carenciaAte e talhao.ultimoInsumoNome
    end
    Service->>DB: t.commit()
    Service-->>App: HTTP 201 Created
```

---

## 5.4. Glossário Agronômico e Jurídico (Estatuto da Terra & ANVISA)

* **INC nº 02/2018 (MAPA/ANVISA):** Norma que obriga a rastreabilidade de frutas e hortaliças frescas por lote/talhão.
* **Período de Carência (`carenciaDias` / `carenciaAte`):** Intervalo mínimo de dias entre a última aplicação de defensivo e a colheita para respeitar o Limite Máximo de Resíduo (LMR).
* **Vocabulário Jurídico (Estatuto da Terra — Lei nº 4.504/1964):**
  * Usar **Meeiro / Parceiro Agrícola** (nunca "Funcionário/CLT");
  * Usar **Demonstrativo de Rateio da Parceria ("Acerto a Meia")** (nunca "Holerite");
  * Usar **Evidência de Rastreabilidade do Manejo** (nunca "Controle de Ponto").

---

## 5.5. Implementações Futuras e Visão de Produto (Pós-MVP)

Após a conclusão e validação do MVP acadêmico (focado em uma única propriedade — Sítio Ebenézer), o **Agro Nezer** possui um roadmap estruturado para evoluir de projeto de TCC para um produto comercial (**SaaS**):

### 5.5.1. Evolução para SaaS Multi-tenant (Múltiplas Fazendas)
* **Entidade `Fazenda` (Tenant):** Criação da tabela `Fazenda` para armazenar nome da propriedade, documento do produtor, plano e status da assinatura (`TRIAL`, `ATIVA`, `BLOQUEADA`).
* **Isolamento por `fazendaId`:** Inclusão da chave estrangeira `fazendaId` nas tabelas operacionais (`Usuario`, `Cultura`, `Insumo`, `Talhao`, `Aplicacao`, `Colheita`, `AcertoFinanceiro`, `Ocorrencia` e `Notificacao`), estendendo a mesma lógica de isolamento já usada hoje para o `MEEIRO`:
  * `ADMIN` passa a visualizar apenas os registros pertencentes à sua `fazendaId`, sem qualquer conexão ou visibilidade entre fazendas distintas.
  * `MEEIRO` e `AJUDANTE` continuam restritos aos seus talhões dentro da respectiva `fazendaId`.
  * Arquivos no **Cloudflare R2** passam a ser organizados por prefixo da propriedade (`fazenda-${fazendaId}/...`).
* **Perfil `SUPER_ADMIN`:** Criação de um painel administrativo global (`fazendaId = null`) exclusivo para cadastrar novas fazendas, gerenciar períodos de teste, ativar/suspender contas e acompanhar o uso da plataforma.
* **Segurança e Testes:** Inclusão de `fazendaId` no payload do token JWT, middleware de verificação de assinatura ativa e suíte de testes automatizados garantindo isolamento total entre propriedades (prevenção de IDOR / vazamento *cross-tenant*).

### 5.5.2. Estratégia Comercial Inicial (Landing Page + Teste Guiado de 1 Mês)
* **Landing Page de Produto:** Desenvolvimento de página web dedicada para apresentar a proposta do Agro Nezer, fluxos reais de campo, controle de carência e demonstrativo de rateio.
* **Acesso Fechado com Onboarding Assistido (*Concierge*):** Inicialmente, o acesso ao sistema não será aberto por autocadastro público — produtores interessados entram em contato diretamente pelo canal da Landing Page para receberem uma conta configurada.
* **Teste de 30 Dias em Campo:** Liberação de um período de avaliação de **1 mês** para que o produtor cadastre seus talhões, culturas, insumos e meeiros e valide o sistema na rotina real antes da contratação.
* **Automação Financeira (Etapa Posterior):** Integração com gateway de pagamento recorrente (Asaas, Mercado Pago ou Stripe) após validação do modelo com os primeiros produtores-piloto.

### 5.5.3. Expansões de Produto Já Mapeadas
* **Aplicativo Mobile Nativo:** Versão mobile dedicada para complementar o **Agro Nezer (Web / PWA)**.
* **Exportação em CSV:** Geração de relatórios filtrados por talhão, meeiro ou período para apoio contábil e Imposto de Renda.
* **Identidade Física:** Aplicação da marca nas caixas físicas de colheita (conforme especificado em `DESIGN_E_MARCA.md`).
