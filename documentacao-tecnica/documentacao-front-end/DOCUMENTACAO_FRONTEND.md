# 2. Documentação Técnica — Front-end (`nezer-app`)

> **O que é este documento e como ele facilita a compreensão do código?**
> Este arquivo concentra toda a arquitetura, fluxos de sessão e lógicas de campo do Front-end (`nezer-app`) em um único documento. Ele segue a hierarquia `2.` Front-end -> `2.1` Arquitetura / `2.2` Lógicas de Campo -> `2.1.1` / `2.2.1` Detalhes de implementação.

---

## Sumário Rápido (Clique para ir direto ao trecho)
- [2. Visão Geral da Estrutura (`nezer-app`)](#2-visao-geral)
- [2.1. Arquitetura Next.js (App Router)](#2-1-arquitetura-nextjs)
  - [2.1.1. Server Components, Server Actions e `useActionState`](#2-1-1-server-components)
  - [2.1.2. Controle de Sessão, Refresh Token e Proteção de Rotas (`proxy.ts`)](#2-1-2-sessao-rotas)
- [2.2. Lógicas de Campo (Mobile-First e Offline)](#2-2-logicas-campo)
  - [2.2.1. Alerta Sanitário Reativo no `<select>` e Termo de Ciência Obrigatório](#2-2-1-alerta-sanitario)
  - [2.2.2. Fila Offline (`IndexedDB` + Compressão), Câmera Traseira e GPS](#2-2-2-offline-camera-gps)
  - [2.2.3. Mapa de Atenção antes de Implementar o Front-end (O que pode falhar vs. O que não é falha)](#2-2-3-mapa-atencao-frontend)

---

<a id="2-visao-geral"></a>
## 2. Visão Geral da Estrutura (`nezer-app`)

O `nezer-app` utiliza **Next.js (App Router) + React + TypeScript + Tailwind CSS**, espelhando exatamente a organização da Biblioteca (`jwt-app`), com todas as rotas e Server Actions em português:

```text
nezer-app/
├── actions/                  # Server Actions (login, logout, usuario, cultura, insumo, talhao, aplicacao, colheita, acerto)
├── app/
│   ├── login/page.tsx
│   └── dashboard/
│       ├── page.tsx          # Cards de resumo (Talhões em carência, colheitas pendentes, total partilhado)
│       ├── culturas/         # Culturas e 3 preços (Mercado, Atacado, Polpa) [Admin]
│       ├── insumos/          # Catálogo de insumos e dias de carência [Admin]
│       ├── talhoes/          # Lista com selo VERDE (Liberado) ou VERMELHO (Em carência até DD/MM)
│       ├── meeiros/          # Cadastro e ativação/desativação de meeiros [Admin]
│       ├── aplicacoes/       # Registro de aplicação com câmera traseira e GPS
│       ├── colheitas/        # Registro de colheita + Alerta Sanitário + Conferência do Admin
│       └── acertos/          # Fechamento "Acerto a Meia", comprovante PIX e Demonstrativo de Rateio
├── components/               # Componentes reutilizáveis (ex: LogoutButton.tsx)
├── lib/                      # session.ts, refresh.ts, data.ts, ui.ts
└── proxy.ts                  # Middleware de proteção de rotas por perfil (Admin vs Meeiro)
```

---

<a id="2-1-arquitetura-nextjs"></a>
## 2.1. Arquitetura Next.js (App Router)

<a id="2-1-1-server-components"></a>
### 2.1.1. Server Components, Server Actions e `useActionState`

Cada funcionalidade dentro de `app/dashboard/<modulo>/` separa claramente leitura e escrita:
1. **`page.tsx` (Server Component):** Roda no servidor do Next.js, busca as listas autenticadas no `nezer-api` via `lib/data.ts` e renderiza a tabela na tela.
2. **`<Modulo>Form.tsx` (Client Component `'use client'`):** Recebe as opções auxiliares por props e utiliza o hook `useActionState` conectado a uma *Server Action* da pasta `actions/`:
   * A Server Action envia o `POST`/`PUT`/`PATCH` para o `nezer-api` com o token do cookie, chama `revalidatePath(...)` para atualizar a listagem automaticamente e retorna feedback visual amigável.

<a id="2-1-2-sessao-rotas"></a>
### 2.1.2. Controle de Sessão, Refresh Token e Proteção de Rotas (`proxy.ts`)

* **`lib/session.ts`:** Gerencia os cookies `httpOnly` com `accessToken` e `refreshToken` e extrai os dados da sessão (`id`, `nome`, `identificador`, `perfil`).
* **`lib/refresh.ts`:** Se a API responder `401` por expiração do token de acesso, renova o token automaticamente usando `/v1/auth/refresh` sem deslogar o meeiro no meio do campo.
* **`proxy.ts`:** Bloqueia acesso anônimo a `/dashboard/*`, impede que não-admins (`perfil !== 'ADMIN'`) acessem rotas exclusivas do produtor (`/dashboard/culturas`, `/dashboard/insumos`, `/dashboard/meeiros`) e bloqueia o acesso de `AJUDANTE` à rota financeira (`/dashboard/acertos`).

---

<a id="2-2-logicas-campo"></a>
## 2.2. Lógicas de Campo (Mobile-First e Offline)

<a id="2-2-1-alerta-sanitario"></a>
### 2.2.1. Alerta Sanitário Reativo no `<select>` e Termo de Ciência Obrigatório

Na tela de **Nova Colheita (`/dashboard/colheitas`)**:
1. O primeiro campo do formulário é o `<select>` de **Talhão**. Cada talhão carregado (seja da API ou do cache offline) já possui `carenciaAte` e `ultimoInsumoNome`.
2. Ao selecionar o talhão, o componente verifica imediatamente:
   ```tsx
   const emCarencia =
     talhaoSelecionado?.carenciaAte &&
     new Date(talhaoSelecionado.carenciaAte) > new Date();
   ```
3. Se `emCarencia` for verdadeiro, abre na mesma hora um **Card Vermelho de Alerta Sanitário** mostrando até qual data vai a carência, qual defensivo foi aplicado (`ultimoInsumoNome`) e exigindo a marcação do checkbox obrigatório:
   `[ ] Estou ciente de que este talhão está em período de carência e confirmo o registro desta colheita.`
4. Na tabela do Admin, colheitas registradas nessas condições recebem destaque visual em vermelho (`ALERTA SANITÁRIO`).

<a id="2-2-2-offline-camera-gps"></a>
### 2.2.2. Fila Offline (`IndexedDB` + Compressão de Foto), Câmera Traseira e GPS

* **Câmera Traseira Nativa (Obrigatória Online e Offline):** Os inputs de foto em `AplicacaoForm.tsx` e `ColheitaForm.tsx` usam `accept="image/*" capture="environment" required` para abrir direto a câmera traseira do celular (sem acesso à galeria). A foto nunca é opcional no modo offline para evitar brechas de fraude.
* **Por que `IndexedDB` (com `Dexie.js`) no lugar de `localStorage` para a fila:** O `localStorage` tem limite de ~5 MB e trava a interface ao gravar imagens grandes; no campo, os usuários podem ficar sem sinal ~90% do tempo e acumular várias fotos. O **IndexedDB** suporta grande volume de dados binários (`Blob`/WebP) de forma assíncrona no navegador. (O `localStorage` pode ficar restrito apenas a preferências leves, enquanto registros pendentes + fotos ficam no IndexedDB.)
* **Compressão antes de salvar no dispositivo:** Antes de gravar o registro no IndexedDB, a imagem passa por compressão no próprio navegador (`<canvas>` ou `browser-image-compression`, convertendo para WebP ~100–150 KB, largura máxima ~1280px) para economizar espaço e acelerar o envio posterior sem perder legibilidade da foto e do carimbo.
* **Carimbo (Data/Hora e GPS) no momento do clique:** Um `useEffect` aciona `navigator.geolocation.getCurrentPosition` ao abrir o formulário. **Regra crítica:** a data/hora exata da ação (`dataAplicacao` / `dataColheita`) e as coordenadas (`latitude` / `longitude`) são gravadas dentro do registro no IndexedDB **no exato momento em que o usuário registra no campo** — nunca na hora da sincronização posterior.
* **Fila de Sincronização Cronológica (FIFO) e Idempotência:**
  * Cada item salvo localmente recebe um `idempotencyKey` (`crypto.randomUUID()`) e um status individual: `PENDENTE | SINCRONIZANDO | SINCRONIZADO | ERRO`.
  * Quando o navegador detecta conexão estável (evento `online` ou botão manual `"Enviar agora"`), a rotina envia os itens `PENDENTE` **em ordem cronológica de criação (FIFO)** — garantindo, por exemplo, que uma aplicação suba antes de uma colheita feita depois dela no mesmo talhão.
  * Após confirmação do servidor (`200`/`201`, ou resposta idempotente para a mesma `idempotencyKey`), o registro é marcado como `SINCRONIZADO` e **a foto armazenada localmente é removida do IndexedDB** (ou registros `SINCRONIZADO` são limpos automaticamente após o prazo configurado) para não lotar a memória de celulares de entrada.
  * Se algum item falhar por regra de negócio (`400`/`403`/`409`), ele fica marcado como `ERRO` com o motivo visível na tela de Envios para o usuário corrigir, sem travar o envio dos demais itens da fila.
* **Vocabulário Jurídico (Estatuto da Terra):** Todas as telas e impressões usam **"Demonstrativo de Rateio da Parceria (Acerto a Meia)"** e **"Meeiro / Parceiro"** (nunca "Holerite" ou "Salário").

---

<a id="2-2-3-mapa-atencao-frontend"></a>
### 2.2.3. Mapa de Atenção antes de Implementar o Front-end (O que pode falhar vs. O que não é falha)

> **Como usar esta seção:** Leia estes pontos **antes** de construir as telas e hooks do `nezer-app`. Eles cobrem falhas reais de uso em celular na roça para você já programar do jeito certo.

#### A. O que PODE FALHAR no Front-end se você não se atentar

1. **Sessão / Token JWT expirando enquanto o meeiro está Offline com itens na fila (sem abrir brecha de segurança!):**
   * **Nenhuma rota `POST` fica aberta sem token:** Enquanto o celular está sem sinal, ele **não** chama a API — ele apenas grava no `IndexedDB` local do aparelho.
   * **Quando a internet volta:** Antes de enviar qualquer `POST` da fila, o sincronizador chama `/v1/auth/refresh` para pegar um `accessToken` novo. Se até o `refreshToken` de 7 dias tiver vencido, abre o modal `21 · Sessão expirada` pedindo a senha do usuário, gera um token novo e **só então** dispara os `POST`s da fila autenticados — mantendo 100% da segurança da API e zero perda de dados.

2. **Travamento do formulário quando o GPS demora ou não pega satélite:**
   * **O risco:** Em dias nublados, fundos de vale ou dentro do barracão metálico, `navigator.geolocation.getCurrentPosition` sem `timeout` pode ficar pendente indefinidamente e impedir o meeiro de salvar.
   * **Como implementar certo:**
     * Sempre passe `{ enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }`.
     * Diferencie **`PERMISSION_DENIED`** (mostrar a tela `20 · Sem permissão de câmera e GPS` ensinando a liberar) de **`TIMEOUT` / `POSITION_UNAVAILABLE`** (permitir salvar com `latitude: null` para não travar a colheita, exibindo na conferência do Admin que o sinal de GPS estava indisponível no momento).

3. **Formulários de Campo: 1 único fluxo em Client Component (`'use client'`) em vez de duplicar com Server Actions:**
   * **Por que não usar `<form action={serverAction}>` nas telas de campo:** *Server Actions* exigem internet na hora do clique.
   * **Não precisa criar dois formulários (um online e outro offline):** Em `AplicacaoForm`, `ColheitaForm` e `OcorrenciaForm`, usa-se **um único handler `onSubmit` no cliente**: se `navigator.onLine` estiver ativo, envia direto para a API (e se a rede falhar no meio, cai no `catch` salvando no `IndexedDB`); se estiver sem sinal, salva direto no `IndexedDB`. Já os cadastros online do Painel Admin podem usar *Server Actions* normalmente.

4. **Memória RAM estourando ao abrir a câmera em celulares Android simples:**
   * **O risco:** Fotos modernas têm `4000x3000px` (~5–8 MB) e em celulares de 2–3 GB de RAM o navegador mobile às vezes recarrega a aba ao voltar do app da câmera!
   * **Como implementar certo:** Comprima a foto (`1280px` WebP) imediatamente no `onChange` do input de arquivo e salve um rascunho leve dos campos selecionados (`talhaoId`, `destinoId`, `quantidade`) para não perder o preenchimento caso o Android recarregue a página.

5. **Filtro de Destinos Dinâmicos na tela de Colheita:**
   * **O risco:** Mostrar canais sem preço cadastrado para aquela cultura (gerando colheita com `R$ 0,00`).
   * **Como implementar certo:** Filtrar no `<select>` apenas os canais de `CulturaPreco` ativos da cultura daquele talhão + a opção `"Outro / Personalizado"`. Se só existir 1 canal oficial ativo, deixá-lo pré-selecionado por padrão.

---

#### B. O que NÃO É FALHA no Front-end (Não precisa complicar)

* **Conflito de edição offline (CRDT / Merge complexo):** Como o meeiro nunca edita colheitas ou aplicações antigas (apenas cria novas, e só o Admin ajusta online na conferência), você não precisa programar resolução de conflito de edição simultânea.
* **Queda de sinal no meio do envio da fila:** Como cada item tem sua `idempotencyKey` e só sai de `PENDENTE` após resposta `200/201`, se o 3G cair no meio do upload de uma foto, basta manter como `PENDENTE` e reenviar na próxima tentativa sem risco de duplicar.
