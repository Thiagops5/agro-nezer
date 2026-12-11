# 3. Engenharia de Requisitos (RF, RNF e RN) — Nezer Agro

> **O que é este documento e como ele facilita a compreensão do código?**
> Este documento reúne em um único lugar os **Requisitos Funcionais (RF)**, **Requisitos Não Funcionais (RNF)** e **Regras de Negócio (RN)** do TCC. Ele funciona como o "contrato oficial" entre o que foi prometido na monografia e o que está implementado no `nezer-api` e no `nezer-app`.

---

## 3.1. Requisitos Funcionais (RF)

| Código | Requisito Funcional | Perfil | Prioridade |
| :---: | :--- | :---: | :---: |
| **RF01** | **Autenticação, Refresh Token e Primeiro Acesso:** Login via **CPF ou E-mail** e `senha`, com renovação automática de token, bloqueio de usuários com `ativo = false` e troca obrigatória de senha temporária no primeiro acesso (`mustChangePassword`). | Todos | Essencial |
| **RF02** | **Gestão de Usuários e Arquivamento (`Usuario`):** Admin cadastra, lista, edita, arquiva (`ativo = false`, com desvinculação de talhões) e reativa contas (`ADMIN`, `MEEIRO`, `AJUDANTE`); o `MEEIRO` também pode cadastrar seu próprio `AJUDANTE` (notificando o Admin). | Admin / Meeiro (só Ajudante) | Essencial |
| **RF03** | **Gestão de Culturas, `pesoCaixaKg` e Preços Dinâmicos por Canal (`Cultura`, `DestinoVenda`, `CulturaPreco`):** Cadastrar culturas com `icone`, `pesoCaixaKg` (padrão `20.00 kg`) e definir `precoPorKg` para canais dinâmicos gerenciados pelo Admin (*Mercado, Atacado, Polpa, Cooperativa, Escola*, etc.), com cálculo automático do valor por caixa (`precoPorKg * pesoCaixaKg`). | Somente Admin | Essencial |
| **RF04** | **Gestão de Insumos, Estoque Automático e Nota Fiscal (`Insumo`):** Cadastrar defensivos e fertilizantes com unidade (`L`, `ml`, `Kg`, `g`, `t`, `un`), `custoUnitario` (ou calculado via `valorTotalCompra`), `quantidadeEstoque`, `carenciaDias` e **Nota Fiscal (PDF/imagem)**; desativar automaticamente (`ativo = false`) quando zerar, exigir nova quantidade e confirmação de custo ao reativar, e converter unidades na aplicação (`config/unidades.js`). | Somente Admin | Essencial |
| **RF05** | **Gestão de Talhões (`Talhao`):** Cadastrar talhões vinculando Cultura, Meeiro responsável, Meeiros Ajudantes (`N:M`), área e `percentualMeeiro` (padrão 50%), permitindo desvincular o meeiro do talhão sem apagar o talhão. | Admin (Escrita) / Todos (Leitura) | Essencial |
| **RF06** | **Monitoramento Visual de Carência:** Exibir selo verde ("Liberado") ou vermelho ("Em carência até DD/MM" + último insumo) nos talhões. | Admin e Meeiro | Essencial |
| **RF07** | **Registro de Aplicação com Múltiplos Insumos (`Aplicacao`):** Registrar aplicação selecionando **1 ou mais insumos** (ou informando um insumo personalizado para confirmação posterior do Admin), quantidades, foto obrigatória (`urlFoto`) e GPS, congelando custos e atualizando a carência pela maior data. | Meeiro e Admin | Essencial |
| **RF08** | **Alerta Sanitário e Termo de Ciência:** Ao selecionar talhão em carência na colheita, exibir card vermelho e exigir aceite do Termo de Ciência. | Meeiro e Admin | Essencial |
| **RF09** | **Registro de Colheita (`Colheita`):** Registrar colheita (por Meeiro, Ajudante ou Admin) escolhendo um dos destinos ativos com preço naquela cultura (se houver só 1, vem selecionado/travado) ou **"Outro / Personalizado"** (informando apenas o nome do local), quantidade em `CX` (padrão) ou `KG`, foto obrigatória e GPS. | Meeiro, Ajudante e Admin | Essencial |
| **RF10** | **Conferência de Colheita pelo Admin:** Permitir ao Admin visualizar a foto das caixas e aprovar (`APROVADA`), ajustar quantidade com observação ou rejeitar (`REJEITADA`); se o destino for **"Outro / Personalizado"**, exibe aviso destacado exigindo que o Admin informe e confirme o **valor do Kg** antes de aprovar. | Somente Admin | Essencial |
| **RF11** | **Geração do Acerto a Meia (`AcertoFinanceiro`):** Somar colheitas `APROVADA` em aberto, descontar aplicações em aberto e devoluções/perdas em aberto (`Devolucao`), e partilhar o saldo líquido pelo `percentualMeeiro` (ex.: 50/50). | Somente Admin | Essencial |
| **RF12** | **Comprovante PIX e Quitação:** Anexar comprovante PIX (`urlComprovantePix`) e atualizar status do acerto para `PAGO`. | Somente Admin | Essencial |
| **RF13** | **Demonstrativo de Rateio da Parceria:** Exibir demonstrativo detalhado do Acerto a Meia respeitando o vocabulário do Estatuto da Terra. | Admin e Meeiro | Essencial |
| **RF14** | **Dashboard de Indicadores:** Exibir cards com talhões em carência, colheitas com alerta sanitário, colheitas pendentes e total partilhado. | Admin e Meeiro | Importante |
| **RF15** | **Fila de Sincronização Offline:** Cache local de talhões/insumos e fila cronológica no `IndexedDB` (com compressão WebP e carimbo no momento do clique) para uso sem sinal no campo. | Meeiro | Importante |
| **RF16** | **Registro de Ocorrências (Pragas) e Pedido de Insumo (`Ocorrencia`):** Permitir registrar pragas com foto, pedir reposição de um insumo **esgotado (`ativo = false`)** — bloqueando pedir o que já está em estoque — ou sugerir um nome personalizado ao Admin; o Admin cadastra/repõe e avisa quando o produto chega. | Meeiro/Ajudante e Admin | Importante |
| **RF17** | **Central de Notificações (`Notificacao`):** Notificar usuários sobre conferência/ajuste de colheitas, chegada de insumos, confirmação de insumo personalizado e acertos financeiros. | Todos | Importante |
| **RF18** | **Registro de Perda, Refugo e Devolução Pós-Venda (`Devolucao`):** Permitir ao Admin registrar perdas/devoluções identificadas após a conferência (fungo, refugo, recusa na entrega), vinculadas a `Talhao`, `Usuario` (Meeiro), unidade (`CX` padrão ou `KG`) e preço do canal/cultura, preservando intacta a `Colheita` original. | Somente Admin | Essencial |

---

## 3.2. Requisitos Não Funcionais (RNF)

| Código | Requisito Não Funcional | Categoria | Implementação no Código |
| :---: | :--- | :---: | :--- |
| **RNF01** | **Atomicidade Transacional (ACID):** Aplicações e Acertos devem gravar múltiplas tabelas em transação única. | Confiabilidade | `await db.transaction()` no Sequelize. |
| **RNF02** | **Segurança e Proteção de Dados Sensíveis (LGPD):** Senhas com hash irreversível `bcrypt` (ocultadas no `toJSON()`) e `cpf`/`telefone` criptografados com `AES-256-CBC` (`config/crypto.js`). | Segurança / LGPD | `bcrypt.hash` + `toJSON()` + `config/crypto.js`. |
| **RNF03** | **Controle de Acesso (RBAC em 3 Perfis):** Rotas administrativas bloqueiam não-admins e rotas financeiras/acertos bloqueiam o perfil `AJUDANTE` retornando `403 Forbidden`. | Segurança | `verifyToken`, `verifyAdmin` e `verifyUser` em `auth.middleware.js`. |
| **RNF04** | **Integridade Referencial:** Bloquear exclusão de registros com vínculos ativos retornando `409 Conflict`. | Integridade | Verificação de vínculos/FKs nos services + `res.status(409)`. |
| **RNF05** | **Usabilidade Mobile-First:** Interface responsiva para uso em celular no campo com abertura direta da câmera traseira. | Usabilidade | Tailwind CSS + `capture="environment"`. |
| **RNF06** | **Conformidade Legal:** Alinhamento ao Estatuto da Terra (Lei nº 4.504/1964) e à INC nº 02/2018 (MAPA/ANVISA). | Legal | Vocabulário de parceria autônoma e rastreabilidade por talhão. |

---

## 3.3. Regras de Negócio (RN)

* **RN01 (Preços Fixados por Kg e Destinos Dinâmicos):** O meeiro nunca digita valor em R$; o Admin cadastra os canais (`DestinoVenda`) e define o `precoPorKg` por cultura (`CulturaPreco`). Na colheita, o padrão é lançamento em caixas (`CX`, convertendo automático com `pesoCaixaKg`), e o canal `"Outro / Personalizado"` fica com preço pendente até o Admin confirmar o valor do `Kg` na conferência.
* **RN02 (Custo Congelado):** O custo unitário do insumo é congelado na `Aplicacao` no momento do registro.
* **RN03 (Prevalência da Maior Carência):** Insumos de carência menor ou zero nunca reduzem uma carência ativa maior no `Talhao`.
* **RN04 (Termo de Ciência Obrigatório):** Colheitas em talhão com `carenciaAte > hoje` exigem `termoCienciaAceito === true` (senão retorna HTTP `400`).
* **RN05 (Filtro de Conferência):** Apenas colheitas `APROVADA` e com `acertoFinanceiroId === null` entram no Acerto Financeiro.
* **RN06 (Regra dos 7 Dias ou > R$ 10.000,00):** Não é permitido gerar novo acerto para o mesmo talhão com menos de 7 dias desde o último acerto, **exceto** se `valorAcerto > 10000`.
* **RN07 (Confirmação de Insumo Personalizado antes do Acerto):** Se um meeiro registrar uma aplicação com um insumo não cadastrado (personalizado), o valor e a carência definitivos dependem da confirmação do Admin; o sistema não deve fechar o Acerto Financeiro daquele talhão enquanto houver aplicação com insumo pendente de confirmação.
* **RN08 (Arquivamento Seguro de Usuário):** Um usuário só pode ser arquivado (`ativo = false`) se não possuir `AcertoFinanceiro` com `statusPagamento = 'PENDENTE'` nem colheitas/aplicações em aberto (`acertoFinanceiroId = null`). Ao arquivar, o sistema desvincula seus talhões automaticamente e revoga seus tokens, podendo reativá-lo futuramente com o mesmo login e senha.
* **RN09 (Restrição do Perfil Ajudante):** O perfil `AJUDANTE` pode registrar aplicações, colheitas e ocorrências apenas nos talhões em que está vinculado, mas não participa do rateio e é bloqueado de visualizar acertos financeiros.
* **RN10 (Janela de Correção de 48h pelo Admin):** Apenas o Admin pode ajustar registros de colheita na conferência, dentro do prazo de até 48 horas contadas da chegada/sincronização no servidor.
* **RN11 (Reposição Obrigatória de Valor/Estoque e Bloqueio em Praga):** Um insumo esgotado (`ativo = false`) só pode ser reativado informando `quantidadeEstoque > 0` e confirmando o `custoUnitario` (ou `valorTotalCompra`). Na tela de Ocorrência/Praga, só é permitido pedir reposição de insumos esgotados (`ativo = false`) ou sugerir um novo nome, bloqueando pedir o que já há em estoque.
* **RN12 (Conversão Caixa ↔ Quilo na Colheita e Devolução):** Cada `Cultura` possui `pesoCaixaKg` (padrão `20.00 kg`). O lançamento padrão é sempre por caixa (`CX`), aceitando também quilos (`KG` com decimais, sem gramas `g`). O sistema converte entre `CX` e `KG` via `converterColheita()` usando o `precoPorKg` para calcular `valorCaixaFixado` e `valorTotal`.
* **RN13 (Devolução como Desconto no Líquido 50/50):** Perdas/devoluções pós-venda registradas em `Devolucao` não alteram a `Colheita` original; entram como desconto financeiro separado (junto com os insumos) antes da divisão do saldo líquido no `AcertoFinanceiro`, repartindo o prejuízo na proporção da parceria (ex.: 50% meeiro / 50% produtor).
