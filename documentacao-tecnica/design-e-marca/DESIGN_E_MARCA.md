# 6. Design, Identidade Visual, Brief, Tema Noturno e Telas — Agro Nezer

> **O que é este documento?**
> Aqui estão reunidos o **Brief oficial do produto**, o **Guia Rápido da Marca**, as **Cores oficiais do Tema Claro e Tema Noturno (Carvão)** com validação WCAG, o **Guia de Componentes**, todas as **Telas do Aplicativo Mobile (Meeiro/Ajudante)**, as **Telas do Painel Administrativo** e os **Estudos de Tema Noturno**.

---

## Sumário Rápido (Clique para ir direto ao trecho)
- [6.1. Visão Geral do Produto e Propósito da Marca](#6-1-visao-geral)
- [6.2. Públicos, Perfis e Contexto de Campo](#6-2-publicos-perfis)
- [6.3. Personalidade, Tom de Voz e Vocabulário Seguro](#6-3-tom-de-voz)
- [6.4. Identidade Visual, Cores (Tema Claro + Tema Noturno Carvão) e Contraste WCAG](#6-4-identidade-visual)
- [6.5. Guia de Componentes UI e Navegação](#6-5-guia-componentes)
- [6.6. Telas do Aplicativo Mobile (Meeiro, Ajudante e Campo)](#6-6-telas-mobile)
- [6.7. Telas do Painel Administrativo (Desktop e Mobile)](#6-7-telas-admin)
- [6.8. Tema Noturno (Estudos de Paleta e Versão Carvão)](#6-8-tema-noturno)
- [6.9. Fluxos Críticos, UX de Campo e Requisitos de Design](#6-9-fluxos-ux)
- [6.10. Decisões Tomadas e Matriz de Riscos](#6-10-decisoes-riscos)

---

<a id="6-1-visao-geral"></a>
## 6.1. Visão Geral do Produto e Propósito da Marca

O **Agro Nezer** é um app web *mobile-first* e *offline-first* que tira do caderno a parceria "a meia" entre produtor e meeiro: controla a carência dos defensivos e calcula o acerto financeiro com prova de foto e GPS.

* **Público inicial:** Pequenas e médias propriedades de multicultura (**goiaba, tomate, quiabo, limão e mamão**), começando pelo **Sítio Ebenézer**, da própria família.
* **As duas dores que o sistema resolve:**
  1. **Risco sanitário:** Colher dentro do prazo de carência e vender alimento com resíduo de defensivo.
  2. **Insegurança no acerto a meia:** Erro de conta, desconfiança e atrito na divisão de receitas e custos de insumo.
* **Promessa da marca:** *a meia, às claras* — tudo o que entra e sai do talhão fica visível para quem planta e para quem é dono da terra.
* **Origem do nome:** *"Nezer"* é a abreviação de **Ebenézer**, o nome do sítio da família. **"Agro Nezer"** une o campo e essa história.
* **Estágio atual:** TCC de Análise e Desenvolvimento de Sistemas (fundador único com vivência na rotina agrícola da família), projetado para atender à banca acadêmica e ao uso real no campo.

---

<a id="6-2-publicos-perfis"></a>
## 6.2. Públicos, Perfis e Contexto de Campo

| Perfil | Quem é | Onde usa | O que mais importa |
| :--- | :--- | :--- | :--- |
| **Admin** | Produtor, dono da terra e gestor da parceria | Celular e computador do escritório | Conferir colheitas pela foto, controlar a carência, corrigir registros em até 48h, fechar acertos sem erro |
| **Meeiro responsável** | Parceiro agrícola autônomo, 100% responsável pelos próprios talhões | Celular no talhão, muitas vezes sem sinal | Registrar aplicação e colheita em poucos toques e entender o rateio |
| **Ajudante** | Pessoa indicada pelo meeiro, com acesso aos talhões dele | Celular no talhão | Registrar aplicações e colheitas; não vê nem mexe no acerto financeiro |

* **Condições de uso no campo:** Sol forte na tela, mãos sujas ou com luva, celulares de entrada com pouca memória, sinal intermitente e pouca familiaridade com sistemas.
* **Primeiro acesso do Meeiro:** O Admin pré-cadastra e o Meeiro valida o cadastro criando a própria senha.

---

<a id="6-3-tom-de-voz"></a>
## 6.3. Personalidade, Tom de Voz e Vocabulário Seguro

A marca soa como um contador de confiança que conhece a roça: **justa, transparente, confiável, prática, do campo e moderna**.

* **Botões curtos no imperativo:** `"Registrar colheita"`, `"Aprovar"`, `"Anexar PIX"`.
* **Alertas firmes, sem alarde:** `"Talhão em carência até 12/12 — último insumo: Mancozebe"`.
* **Números sempre com unidade e moeda:** `"48 caixas"`, `"R$ 3.240,00"`.
* **Erros que orientam:** `"Sem sinal. A colheita foi salva e será enviada quando a internet voltar."`

### Vocabulário da Parceria (Estatuto da Terra — RNF06)

| Usar (termo seguro) | Nunca usar | Por quê |
| :--- | :--- | :--- |
| **Parceiro agrícola, meeiro** | Funcionário, trabalhador, empregado | Sugere vínculo de emprego (CLT) |
| **Demonstrativo de Rateio da Parceria** | Holerite digital, folha, contracheque | Documentos trabalhistas (CLT) |
| **Saldo de Partilha do Parceiro** | Salário líquido, pagamento | A receita é dividida, não paga |
| **Evidência de Rastreabilidade do Manejo** | Prova de trabalho, ponto | Soa como controle de subordinação |
| **Alerta Sanitário com Termo de Ciência** | Trava punitiva, bloqueio | Protege o alimento sem punir o parceiro |
| **Talhão** | Setor, área de trabalho | Termo do campo e da rastreabilidade (INC 02/2018) |

---

<a id="6-4-identidade-visual"></a>
## 6.4. Identidade Visual, Cores (Tema Claro + Tema Noturno Carvão) e Contraste WCAG

A logo é **"metade fruta, metade letra"**: no lugar do **O**, meia goiaba cortada (polpa e sementes) e meia fruta inteira verde (que também remete ao limão) — duas metades de um mesmo fruto, como a parceria.

### Guia Rápido da Marca
![Guia Rápido da Marca - Agro Nezer](./logos/guia-da-marca.png)

### Acabamento, Splash e Ícone no Celular
![Acabamento da Marca - Agro Nezer](./logos/agro-nezer-acabamento.png)

### Aplicações da Marca (App, Site e Caixas de Colheita — Implementação Futura)
> *Nota: A aplicação da marca nas caixas físicas de colheita é uma visão de **implementação futura** pós-MVP.*

![Aplicações da Marca - Agro Nezer](./logos/aplicacoes.jpg)

### Paleta de Cores — Tema Claro e Tema Noturno (Carvão)

Cada linha representa um **papel** na interface. Quando o app alterna para o modo noturno, troca-se a cor de cada papel da coluna **Claro** para a coluna **Noturno (Carvão)**, mantendo o restante do layout intacto.

#### 1. Fundos e superfícies

| Papel | Onde aparece | Claro | Noturno (Carvão) |
| :--- | :--- | :---: | :---: |
| Fundo da tela | Fundo de todas as telas, atrás dos cartões | `#FFF4E8` | `#111513` |
| Cartão | Cartões de talhão, listas, formulários, menu flutuante, botão do sino | `#FFFFFF` | `#1B201D` |
| Cartão elevado | Folha do Registrar, pop-ups (sessão expirada), campos dentro de cartão | `#FFFFFF` | `#252B27` |
| Cartão de saldo | Cartão "Saldo de Partilha" no Início, faixa "Sem internet" | `#0E3B26` | `#1E4A33` |
| Verde suave | Item ativo do menu, fundo de ícone, opção marcada (Mercado, Talhão 1) | `#E6F0EA` | `#1E3328` |
| Goiaba suave | Fundo do ícone de goiaba e de tomate nos talhões | `#FDECE9` | `#3A2421` |
| Desativado | Botão desligado ("Tire a foto para salvar"), seta de mês bloqueada | `#E5DED4` | `#262B28` |
| Escurecimento atrás de pop-up | Camada por trás da folha do Registrar e dos avisos | `rgba(14,59,38,0.45)` | `rgba(0,0,0,0.60)` |

#### 2. Textos

| Papel | Onde aparece | Claro | Noturno (Carvão) |
| :--- | :--- | :---: | :---: |
| Texto principal | Títulos, nomes de talhão, valores | `#0E3B26` | `#ECEFEC` |
| Texto secundário | Subtítulos, datas, explicações, item do menu não ativo | `#4A5A50` | `#A6B0A9` |
| Texto desativado | Texto do botão desligado | `#6B6258` | `#7E8781` |
| Texto sobre verde | Texto e ícone dentro do botão verde e do cartão de saldo | `#FFFFFF` | `#FFFFFF` (não muda) |
| Texto claro do cartão de saldo | "Saldo de Partilha · novembro" | `#CFE3D7` | `#CFE3D7` (não muda) |
| Aviso do cartão de saldo | "2 colheitas aguardando conferência" | `#F7B8AE` | `#F7B8AE` (não muda) |

#### 3. Verde da marca e ações

| Papel | Onde aparece | Claro | Noturno (Carvão) |
| :--- | :--- | :---: | :---: |
| Botão principal | Fundo dos botões verdes (Registrar, Entrar, Salvar) e do botão redondo do menu | `#1F6B45` | `#2A8256` |
| Verde de destaque | Links, item ativo do menu (ícone e nome), borda do botão contornado, ícones de destaque | `#1F6B45` | `#74D6A3` |
| Goiaba (acento) | Ícones de fruta, detalhes da marca | `#D9564C` | `#F49A8D` |
| Bolinha de aviso | Ponto no sino, número de Envios no menu (texto branco) | `#D9564C` | `#D9564C` (não muda) |

#### 4. Linhas e bordas

| Papel | Onde aparece | Claro | Noturno (Carvão) |
| :--- | :--- | :---: | :---: |
| Linha divisória | Linhas entre itens de lista e de histórico | `#F0E6D8` | `#323A35` |
| Borda de campo | Contorno dos campos de texto e opções não marcadas | `#C9BBA9` | `#4A544E` |
| Anel do botão Registrar | Anel em volta do botão redondo do menu | `#FFFFFF` | `#1B201D` (cor do cartão) |
| Sombra do menu flutuante | Sombra embaixo do menu | `rgba(14,59,38,0.18)` | `rgba(0,0,0,0.50)` + borda 1 px `#323A35` |

#### 5. Selos de status e avisos coloridos (Sempre com Ícone + Texto)

| Status | Claro (texto / fundo) | Noturno (texto / fundo) |
| :--- | :---: | :---: |
| **Liberado** | `#15803D` / `#DCF2E3` | `#6EE7A0` / `#123B26` |
| **Carência / Erro** | `#B91C1C` / `#FBE1E1` | `#FF9A90` / `#4A1A1A` |
| **Pendente / Ajustada** | `#B45309` / `#FCEBD3` | `#FBC46A` / `#42300E` |
| **Rejeitada** | `#4B5563` / `#E7E9EC` | `#C5CBD3` / `#2D3238` |
| **Pago** | `#1D4ED8` / `#DEE7FB` | `#9DBEFF` / `#1B2C52` |

| Papel | Onde aparece | Claro | Noturno (Carvão) |
| :--- | :--- | :---: | :---: |
| Contorno de cartão em carência | Borda do cartão do talhão em carência | `#F3C4C4` | `#6B2626` |
| Contorno de item na fila | Borda dos itens guardados em Envios | `#F2D3A8` | `#5C4416` |
| Texto dentro do aviso amarelo | "Carência de 7 dias…" no registro de aplicação | `#6B3A06` | `#FFE2B8` |
| Texto dentro do aviso vermelho | Termo de ciência no alerta sanitário | `#7F1414` | `#FFD0CA` |
| Faixa do alerta sanitário | Faixa vermelha cheia no topo do alerta (texto branco) | `#B91C1C` | `#B91C1C` (não muda) |

#### 6. Tipografia, Ícones, Logo e Regras do Tema Noturno

* **Tipografia:** **DM Sans** (Google Fonts) — Bold para títulos/valores, Regular para textos. Mínimo `16px` no celular e `24px+` nos valores do acerto.
* **Ícones SVG:** Traço único e cantos arredondados (**Lucide**), usando `currentColor` para herdar a cor do papel onde estão (no noturno, `#ECEFEC` padrão e `#74D6A3` em destaque).
* **PNGs de frutas/ícones:** No claro, versão `verde-mata`; no noturno, `tema-escuro-creme` (ou `tema-escuro-verde` para destaque).
* **Logo:** No noturno, usar a versão horizontal reversa (branca); o símbolo colorido da goiaba funciona nos dois temas.
* **Fotos e carimbo da câmera:** Não mudam com o tema.
* **Regras rápidas do tema:**
  1. O app segue o tema do celular, e o Perfil oferece a opção **Claro / Escuro / Automático**.
  2. Nunca usar preto puro (`#000000`) — o fundo mais escuro é `#111513`.
  3. No noturno, a sombra perde força; o que separa o cartão do fundo é o tom mais claro do cartão (`#1B201D` sobre `#111513`).
  4. Status nunca aparece apenas pela cor: sempre vem acompanhado de ícone e texto.

#### 7. Validação de Contraste (WCAG — Tema Carvão)

Todas as combinações do tema Carvão foram validadas (mínimo `4,5 : 1` para texto e `3 : 1` para botões):

| Teste | Resultado |
| :--- | :---: |
| Texto secundário no cartão | `7,4 : 1` |
| Texto branco no botão verde | `4,7 : 1` |
| Botão verde contra o fundo | `3,9 : 1` |
| Carência no cartão | `8,1 : 1` |
| Todos os selos de status | Acima de `4,5 : 1` |

---

<a id="6-5-guia-componentes"></a>
## 6.5. Guia de Componentes UI e Navegação

| Guia de Componentes | Menu Flutuante e Headers |
| :---: | :---: |
| ![Guia de Componentes - Agro Nezer](./telas/sistema/guia-componentes.png) | ![Menu Flutuante e Headers - Agro Nezer](./telas/sistema/menu-flutuante-e-headers.png) |

---

<a id="6-6-telas-mobile"></a>
## 6.6. Telas do Aplicativo Mobile (Meeiro, Ajudante e Campo)

### 6.6.1. Entrada, Acesso e Navegação Principal

| Splash do App | 1 · Primeiro Acesso | 13 · Login e Esqueci a Senha |
| :---: | :---: | :---: |
| ![Splash do App](./telas/mobile/00-splash-do-app.png) | ![1 Primeiro Acesso](./telas/mobile/01-primeiro-acesso.png) | ![13 Login e Esqueci a Senha](./telas/mobile/13-login-esqueci-senha.png) |

| 2 · Início (Meus Talhões) | 15 · Detalhe do Talhão | 22 · Menu Registrar Aberto |
| :---: | :---: | :---: |
| ![2 Início Meus Talhões](./telas/mobile/02-inicio-meus-talhoes.png) | ![15 Detalhe do Talhão](./telas/mobile/15-detalhe-do-talhao.png) | ![22 Menu Registrar Aberto](./telas/mobile/22-menu-registrar-aberto.png) |

### 6.6.2. Fluxos de Campo (Aplicação, Colheita, Alerta Sanitário, Câmera e Pragas)

| 3 · Registrar Aplicação | 4 · Colheita com Alerta Sanitário | 5 · Câmera com Carimbo GPS/Hora |
| :---: | :---: | :---: |
| ![3 Registrar Aplicação](./telas/mobile/03-registrar-aplicacao.png) | ![4 Colheita com Alerta Sanitário](./telas/mobile/04-colheita-alerta-sanitario.png) | ![5 Câmera com Carimbo](./telas/mobile/05-camera-com-carimbo.png) |

| 14 · Colheita Salva | 10 · Registrar Praga e Pedir Insumo |
| :---: | :---: |
| ![14 Colheita Salva](./telas/mobile/14-colheita-salva.png) | ![10 Registrar Praga e Pedir Insumo](./telas/mobile/10-registrar-praga-pedir-insumo.png) |

### 6.6.3. Fila Offline, Erros e Permissões

| 6 · Fila Offline | 18 · Estado Vazio (Tudo Enviado) | 19 · Erro Sem Internet e Falha no Envio |
| :---: | :---: | :---: |
| ![6 Fila Offline](./telas/mobile/06-fila-offline.png) | ![18 Estado Vazio](./telas/mobile/18-estado-vazio-tudo-enviado.png) | ![19 Erro Sem Internet](./telas/mobile/19-erro-sem-internet-falha-envio.png) |

| 20 · Sem Permissão de Câmera e GPS | 21 · Sessão Expirada |
| :---: | :---: |
| ![20 Sem Permissão Câmera e GPS](./telas/mobile/20-sem-permissao-camera-gps.png) | ![21 Sessão Expirada](./telas/mobile/21-sessao-expirada.png) |

### 6.6.4. Rateio Financeiro, Notificações, Perfil e Visão do Ajudante

| 7 · Demonstrativo de Rateio | 8 · Notificação Colheita Ajustada | 9 · Colheita Rejeitada |
| :---: | :---: | :---: |
| ![7 Demonstrativo de Rateio](./telas/mobile/07-demonstrativo-de-rateio.png) | ![8 Notificação Colheita Ajustada](./telas/mobile/08-notificacao-colheita-ajustada.png) | ![9 Colheita Rejeitada](./telas/mobile/09-colheita-rejeitada.png) |

| 11 · Notificação Insumo Chegou | 12 · Lista de Notificações | 16 · Perfil | 17 · Versão do Ajudante |
| :---: | :---: | :---: | :---: |
| ![11 Notificação Insumo Chegou](./telas/mobile/11-notificacao-insumo-chegou.png) | ![12 Lista de Notificações](./telas/mobile/12-lista-de-notificacoes.png) | ![16 Perfil](./telas/mobile/16-perfil.png) | ![17 Versão do Ajudante](./telas/mobile/17-versao-ajudante.png) |

---

<a id="6-7-telas-admin"></a>
## 6.7. Telas do Painel Administrativo (Desktop e Mobile)

| Admin · Painel Geral | Admin · Conferência (Desktop) | Admin · Conferência no Celular |
| :---: | :---: | :---: |
| ![Admin Painel](./telas/admin/admin-painel.png) | ![Admin Conferência](./telas/admin/admin-conferencia.png) | ![Admin Conferência no Celular](./telas/admin/admin-conferencia-celular.png) |

| Admin · Cadastro de Parceiro | Admin · Cadastro de Produto | Admin · Cadastro de Talhão |
| :---: | :---: | :---: |
| ![Admin Cadastro de Parceiro](./telas/admin/admin-cadastro-parceiro.png) | ![Admin Cadastro de Produto](./telas/admin/admin-cadastro-produto.png) | ![Admin Cadastro de Talhão](./telas/admin/admin-cadastro-talhao.png) |

| Admin · Pragas e Pedidos de Insumo | Admin · Preços | Admin · Rastreabilidade | Admin · Rateio por Parceiro |
| :---: | :---: | :---: | :---: |
| ![Admin Pragas e Pedidos de Insumo](./telas/admin/admin-pragas-pedidos-insumo.png) | ![Admin Preços](./telas/admin/admin-precos.png) | ![Admin Rastreabilidade](./telas/admin/admin-rastreabilidade.png) | ![Admin Rateio por Parceiro](./telas/admin/admin-rateio-por-parceiro.png) |

---

<a id="6-8-tema-noturno"></a>
## 6.8. Tema Noturno (Estudos de Paleta e Versão Carvão)

A paleta escolhida para produção é a **Escuro B · Carvão** (detalhada na seção 6.4), comparada abaixo com as variações **Mata Noturna (A)** e **Terra (C)**:

![Paletas do Tema Noturno](./telas/tema-noturno/paletas-tema-noturno.png)

### Tema Escolhido: Escuro B · Carvão
| Carvão · Início | Carvão · Perfil |
| :---: | :---: |
| ![Escuro B Carvão Início](./telas/tema-noturno/escuro-b-carvao-inicio.png) | ![Escuro B Carvão Perfil](./telas/tema-noturno/escuro-b-carvao-perfil.png) |

### Estudos Comparativos (Escuro A · Mata Noturna e Escuro C · Terra)
| Mata Noturna · Início | Mata Noturna · Colheita com Alerta | Mata Noturna · Detalhe do Talhão | Mata Noturna · Rateio | Terra · Início |
| :---: | :---: | :---: | :---: | :---: |
| ![Escuro A Mata Noturna Início](./telas/tema-noturno/escuro-a-mata-noturna-inicio.png) | ![Escuro A Colheita com Alerta](./telas/tema-noturno/escuro-a-colheita-alerta.png) | ![Escuro A Detalhe do Talhão](./telas/tema-noturno/escuro-a-detalhe-talhao.png) | ![Escuro A Rateio](./telas/tema-noturno/escuro-a-rateio.png) | ![Escuro C Terra Início](./telas/tema-noturno/escuro-c-terra-inicio.png) |

---

<a id="6-9-fluxos-ux"></a>
## 6.9. Fluxos Críticos, UX de Campo e Requisitos de Design

* **Alvos de toque grandes:** Botões com pelo menos `56px` de altura e ação principal fixa na base da tela, ao alcance do polegar.
* **Alto contraste:** Contraste mínimo `7:1` (nível AAA) nas telas de campo para uso sob sol forte e validação WCAG no tema Carvão.
* **Poucos passos:** Registrar uma colheita em até 5 toques e 1 foto; lembrar último talhão e destino usados.
* **Offline visível:** Indicador fixo (`"Sem sinal · 3 registros na fila"`), estado individual por registro e botão `"Enviar agora"`.
* **Foto direto da câmera:** `capture="environment"` sem acesso à galeria, com compressão antes de salvar e carimbo de data, hora e GPS gerados pelo app.
* **Critérios de sucesso:** Um meeiro sem treino registra uma colheita sozinho em menos de 1 minuto; o Admin fecha um acerto em menos de 5 minutos; nenhuma colheita em carência passa sem alerta.

---

<a id="6-10-decisoes-riscos"></a>
## 6.10. Decisões Tomadas e Matriz de Riscos

### Decisões Consolidadas
| Tema | Decisão | Impacto no Sistema / Design |
| :--- | :--- | :--- |
| **Nome e Marca** | Agro Nezer (abreviação de Ebenézer) | Usado em telas, monografia e repositório |
| **Preços por Cultura** | Mercado, Atacado e Polpa com `"vale a partir de"` e histórico | Vale o preço da **data da colheita** (meeiro vê, nunca digita) |
| **Equipe do Talhão** | 1 Meeiro Responsável + Ajudantes vinculados | `"Ajudante de [nome]"` só registra; não entra no acerto |
| **Acesso por Talhão** | Meeiro/Ajudante só vê os próprios talhões | Listas filtradas por usuário |
| **Correção pelo Admin** | Só o Admin corrige em até **48h** após chegada ao servidor | Contador visível; meeiro vê o antes/depois nas notificações |
| **Demonstrativo** | Exibido na tela do celular (sem PDF no MVP) | Layout limpo pensado para leitura no mobile |
| **Tema Noturno** | Paleta **Escuro B (Carvão)** com suporte Claro / Escuro / Automático | Contraste WCAG validado; fundo `#111513` sem preto puro |

### Principais Riscos Mapeados
* **Resistência do meeiro (sensação de vigilância):** Mitigado mostrando primeiro o benefício dele (quanto vai receber e demonstrativo transparente).
* **Burla de foto:** Mitigado exigindo câmera ao vivo (sem galeria) + carimbo de data/hora/GPS + conferência do Admin.
* **Conflito offline e espaço no celular:** Mitigado com compressão de imagem, aviso de `"atualizado em DD/MM às HH:MM"` e limpeza automática após envio.
