# 7. Documentação Matemática e Contábil — Agro Nezer

> **Por que este documento existe?**
> Toda a confiança entre **Produtor** e **Meeiro** no Agro Nezer depende de **contas exatas, transparentes e fáceis de conferir na ponta do lápis e na Nota Fiscal**.
> Este manual reúne **todas as fórmulas matemáticas e regras contábeis da API**, organizadas da mais simples à mais complexa, explicando **como** cada conta funciona, **por que** ela existe e **exemplos reais com números da roça**.

---

## Sumário Rápido
- [7.1. Nível 1 — Contas Base de Cadastro (Insumos e Preços de Cultura)](#7-1-contas-base)
- [7.2. Nível 2 — Conversão de Unidades Físicas (`L/ml`, `t/Kg/g` e `CX/KG`)](#7-2-conversao-unidades)
- [7.3. Nível 3 — Estoque, Aplicações e o Dilema da Reposição (Nota Fiscal vs. Média)](#7-3-estoque-aplicacoes)
- [7.4. Nível 4 — Contas de Tempo, Carência Sanitária e Janela de 48h](#7-4-tempo-carencia)
- [7.5. Nível 5 — Receita de Colheita e Desconto de Devolução Pós-Venda](#7-5-colheita-devolucao)
- [7.6. Nível 6 — Fechamento do "Acerto a Meia" e Regra do Centavo Exato](#7-6-acerto-a-meia)

---

<a id="7-1-contas-base"></a>
## 7.1. Nível 1 — Contas Base de Cadastro (Insumos e Preços de Cultura)

### 7.1.1. Custo Unitário do Insumo a partir do Valor Total da Nota
Quando o Administrador compra um galão, saco ou carga fechada e prefere digitar o valor total da Nota Fiscal em vez de fazer conta de cabeça:

$$\text{custoUnitario} = \frac{\text{valorTotalCompra}}{\text{quantidadeEstoque}}$$

* **Por que existe:** Evita erro de calculadora na hora de cadastrar um galão de `5 L` ou uma carga de `2 t` de calcário/esterco.
* **Exemplo real:** Compra de um galão de `5 L` por `R$ 310,00` → $\frac{310}{5} = \text{R\$ } 62,00\text{ por Litro}$.

---

### 7.1.2. Valor da Caixa a partir do Preço por Quilo (`CulturaPreco` + `pesoCaixaKg`)
O Administrador sempre cadastra o preço do canal de venda (*Mercado, Atacado, Polpa, Cooperativa, Escola*) **por Quilo (`precoPorKg`)**, e cada cultura tem o peso padrão da sua caixa (`pesoCaixaKg`, padrão `20 kg`):

$$\text{valorCaixa} = \text{precoPorKg} \times \text{pesoCaixaKg}$$

* **Por que existe:** Elimina a confusão entre *"esse preço cadastrado é do quilo ou da caixa?"*, mas mantém a tela de lançamento no padrão da roça (**por Caixa `CX`**).
* **Exemplo real:** Goiaba para Mercado a `R$ 4,00/kg` com caixa de `20 kg` → $4,00 \times 20 = \text{R\$ } 80,00\text{ por caixa}$.

---

<a id="7-2-conversao-unidades"></a>
## 7.2. Nível 2 — Conversão de Unidades Físicas (`config/unidades.js`)

### 7.2.1. Conversão de Volume e Massa nos Insumos (`L ↔ ml` e `t ↔ Kg ↔ g`)
O estoque do insumo é guardado em uma unidade principal (ex.: `L` ou `t`), mas na roça o meeiro pode aplicar uma fração menor (ex.: `500 ml` ou `250 Kg`). O sistema converte primeiro para a menor unidade da família (`ml` ou `g`) e depois divide pelo fator da unidade do estoque:

| Família | Unidade | Fator para Base |
| :--- | :---: | :---: |
| **Volume** | `L` (Litro) | `1.000 ml` |
| **Volume** | `ml` (Mililitro) | `1 ml` |
| **Massa** | `t` (Tonelada) | `1.000.000 g` |
| **Massa** | `Kg` (Quilo) | `1.000 g` |
| **Massa** | `g` (Grama) | `1 g` |
| **Unidade** | `un` (Unidade) | `1 un` |

$$\text{qtdNaUnidadeDoEstoque} = \frac{\text{qtdAplicada} \times \text{fatorOrigem}}{\text{fatorEstoque}}$$

* **Exemplo 1 (Mililitro → Litro):** Estoque em `L`, aplicou `500 ml`:
  $$\frac{500 \times 1}{1000} = 0,5\text{ L}$$
* **Exemplo 2 (Quilo → Tonelada):** Estoque de adubo em `t` (`R$ 2.000,00/t`), aplicou `500 Kg`:
  $$\frac{500 \times 1000}{1000000} = 0,5\text{ t} \implies 0,5 \times 2000 = \text{R\$ } 1.000,00$$
* **Trava de segurança:** O sistema proíbe converter famílias diferentes (ex.: `ml` para `Kg` gera erro imediato).

---

### 7.2.2. Conversão Caixa (`CX`) ↔ Quilo (`KG`) na Colheita e Devolução
Na colheita e na devolução não usamos gramas (`g`) — apenas `CX` (padrão) ou `KG`:

* **Se lançou em Caixas (`CX`):**
  $$\text{caixasEquivalentes} = \text{quantidade}, \qquad \text{pesoKg} = \text{quantidade} \times \text{pesoCaixaKg}$$
* **Se lançou em Quilos (`KG`):**
  $$\text{pesoKg} = \text{quantidade}, \qquad \text{caixasEquivalentes} = \frac{\text{quantidade}}{\text{pesoCaixaKg}}$$

* **Exemplo real:** Meeiro colheu uma sobra final de `25 Kg` de goiaba (caixa de `20 kg`) → `pesoKg = 25 kg` e `caixasEquivalentes = 1,25 caixa`.

---

<a id="7-3-estoque-aplicacoes"></a>
## 7.3. Nível 3 — Estoque, Aplicações e o Dilema da Reposição (Nota Fiscal vs. Média)

### 7.3.1. Custo Congelado de uma Aplicação (Mistura de Tanque)
Em uma pulverização com 1 ou vários insumos misturados no tanque:

$$\text{custoItem} = \text{arredondar}(\text{qtdNaUnidadeDoEstoque} \times \text{custoUnitario}, 2)$$

$$\text{custoTotalAplicacao} = \sum \text{custoItem}$$

* **Por que congela (`custoUnitarioCongelado`):** O valor do dia fica gravado dentro de `AplicacaoInsumo`. Se o produto subir de preço no mês seguinte, nenhuma aplicação antiga muda de valor.

---

### 7.3.2. Baixa de Estoque e Tolerância de Ponto Flutuante (`0.0001`)

$$\text{novoEstoque} = \text{estoqueAtual} - \text{qtdNaUnidadeDoEstoque}$$

* **Por que existe a regra `se novoEstoque <= 0.0001 então novoEstoque = 0 e ativo = false`?**
  Computadores usam ponto flutuante binário (IEEE 754), onde contas como `1.0 - 0.7 - 0.3` podem resultar em `0.00000000000000005` em vez de `0` exato. Sem essa tolerância de `0.0001`, o insumo pareceria ainda ter estoque invisível e não seria desativado automaticamente!

---

### 7.3.3. Regra de Reposição com Sobra de Estoque: Fila por Nota Fiscal / Lote (`PEPS / FIFO`)

Imagine o cenário real na fazenda:
* **Resto no barracão (Nota #1):** `1 L` antigo que custou **`R$ 74,00/L`**.
* **Compra nova (Nota #2):** `5 L` novos que custaram **`R$ 62,00/L`** (`R$ 310,00`).

#### Decisão Oficial Adotada — Fila por Nota Fiscal / Lote (`PEPS / FIFO`: Primeiro que Entra, Primeiro que Sai)
Na tela do meeiro **continua aparecendo 1 único `"Mancozebe (6 L)"`**, sem duplicar opções, mas o sistema controla cada compra em fila (`Lote 1: 1 L a R$ 74,00`, `Lote 2: 5 L a R$ 62,00`):
* Meeiro aplica **`2 L`**:
  * O sistema consome automaticamente o **`1 L` final do Lote 1 (`R$ 74,00`)** — **encerrando o Lote 1 e seu valor antigo para sempre!**
  * Puxa **`1 L` do Lote 2 (`R$ 62,00`)**.
  * Custo exato dessa aplicação: `74,00 + 62,00 = R$ 136,00`.
* Na aplicação seguinte (`4 L` restantes):
  * Sai **100% a `R$ 62,00/L` — batendo centavo por centavo com a Nota Fiscal #2**, sem herdar nunca mais nenhum resíduo do lote antigo!

#### Por que descartamos o Custo Médio Ponderado?
$$\text{custoMedio (descartado)} = \frac{(1 \times 74) + (5 \times 62)}{1 + 5} = \frac{384}{6} = \text{R\$ } 64,00/\text{L}$$

1. **Choque visual com a Nota Fiscal:** Quando o meeiro confere a Nota Fiscal #2 nova (`R$ 62,00/L`) na mesa e vê o sistema cobrando **`R$ 64,00/L`** mesmo depois que o `1 L` antigo já acabou na semana anterior, **gera desconfiança** na parceria.
2. **Efeito "ninho de gato" em reposições seguidas:** Se o Admin repuser novamente antes de zerar, uma média passa a herdar a média anterior (`R$ 63,47` → `R$ 61,83`...), criando valores quebrados que nunca batem com nenhuma Nota Fiscal física.

> **Resumo para defesa do projeto:** O modelo **`PEPS / FIFO` por Lote / Nota Fiscal** mantém a interface limpa (1 único insumo para o meeiro escolher) e preserva **100% de rastreabilidade contábil com a Nota Fiscal física** na hora do Acerto a Meia.

---

<a id="7-4-tempo-carencia"></a>
## 7.4. Nível 4 — Contas de Tempo, Carência Sanitária e Janela de 48h

### 7.4.1. Fim da Carência de um Insumo
$$\text{dataFimCarencia} = \text{dataAplicacao} + \text{carenciaDias}$$

* **Exemplo:** Aplicou em `10/12` um defensivo com `carenciaDias = 7` → `dataFimCarencia = 17/12`.

### 7.4.2. Prevalência da Maior Carência no Talhão
Se na mesma mistura forem usados um defensivo de `10 dias` (`20/12`) e um foliar de `0 dias`, ou se o talhão já tinha uma carência ativa até `25/12`:

$$\text{talhao.carenciaAte} = \max(\text{talhao.carenciaAte atual},\; \text{maior dataFimCarencia da aplicação com carenciaDias > 0})$$

* **Por que existe:** Garante que aplicar um adubo (`0 dias`) nunca "apague" a carência ativa de um veneno aplicado dias antes.

### 7.4.3. Alerta Sanitário na Colheita (Protegido contra Relógio Adiantado)
$$\text{emCarencia} = (\text{talhao.carenciaAte} > \text{dataColheitaValidadaPeloServidor})$$

* Se `dataColheita` vinda do celular estiver no futuro em relação ao relógio real do servidor (`> agoraServidor + 10 min`), o servidor rejeita/corrige para impedir burla adiantando a data do aparelho.

### 7.4.4. Janela de 48 Horas para Correção na Conferência
$$\text{horasDesdeChegada} = \frac{\text{agoraServidor} - \text{colheita.createdAt}}{1000 \times 60 \times 60} \le 48$$

* **Por que usa `createdAt` e não `dataColheita`:** `1000 * 60 * 60 = 3.600.000 ms` (1 hora). Usar `createdAt` (chegada no servidor) garante que uma colheita feita na sexta sem sinal e sincronizada na segunda ainda dê 48h reais para o Admin conferir.

---

<a id="7-5-colheita-devolucao"></a>
## 7.5. Nível 5 — Receita de Colheita e Desconto de Devolução Pós-Venda

Tanto na `Colheita` quanto na `Devolucao`, a base vem sempre do `precoPorKg` (da tabela `CulturaPreco` vigente na data ou confirmado pelo Admin):

1. **Quando lançado em Caixas (`unMedida = 'CX'`, padrão):**
   $$\text{valorCaixaFixado} = \text{arredondar}(\text{precoPorKg} \times \text{pesoCaixaKg}, 2)$$
   $$\text{valorTotal} = \text{arredondar}(\text{quantidadeCaixas} \times \text{valorCaixaFixado}, 2)$$

2. **Quando lançado em Quilos (`unMedida = 'KG'`):**
   $$\text{valorCaixaFixado} = \text{arredondar}(\text{precoPorKg} \times \text{pesoCaixaKg}, 2)$$
   $$\text{valorTotal} = \text{arredondar}(\text{quantidadeKg} \times \text{precoPorKg}, 2)$$

* **Exemplo real:**
  * Goiaba `pesoCaixaKg = 20 kg`, canal Cooperativa `precoPorKg = R$ 3,50/kg` → `valorCaixaFixado = R$ 70,00`.
  * Colheu `50 CX` → `valorTotal = 50 × 70,00 = R$ 3.500,00`.
  * Comprador devolveu `4 CX` por fungo (`Devolucao`) → `valorTotal = 4 × 70,00 = R$ 280,00` (desconto no líquido).

---

<a id="7-6-acerto-a-meia"></a>
## 7.6. Nível 6 — Fechamento do "Acerto a Meia" (`AcertoFinanceiro`)

### 7.6.1. Passo a Passo do Cálculo de Rateio de um Talhão

1. **Receita Bruta (somente colheitas `APROVADA` em aberto daquele talhão):**
   $$\text{receitas} = \sum \text{colheita.valorTotal}$$
   *(Colheitas `PENDENTE` ou `REJEITADA` entram com peso zero — nunca somam aqui.)*

2. **Descontos Separados (somente registros confirmados em aberto daquele talhão):**
   $$\text{descontosInsumos} = \sum \text{aplicacao.custoTotal}$$
   $$\text{descontosDevolucoes} = \sum \text{devolucao.valorTotal}$$
   $$\text{descontos} = \text{descontosInsumos} + \text{descontosDevolucoes}$$

3. **Saldo Líquido da Parceria:**
   $$\text{saldoLiquido} = \text{receitas} - \text{descontos}$$
   * **Trava de Saldo Negativo (`RN14`):** Se $\text{saldoLiquido} \le 0$ (ex.: início de safra com compra de mudas/sementes e adubo, ainda sem colheita suficiente), **não fecha acerto negativo**; os custos continuam abertos acumulando para abater quando vierem as colheitas.

4. **Partilha entre Meeiro e Produtor (Regra do Centavo Exato):**
   $$\text{valorAcerto (Meeiro)} = \text{arredondar}\!\left(\text{saldoLiquido} \times \frac{\text{percentualMeeiro}}{100},\; 2\right)$$
   $$\text{valorProdutor} = \text{arredondar}(\text{saldoLiquido} - \text{valorAcerto},\; 2)$$

   * **Por que `valorProdutor` é calculado por subtração e não multiplicando `50%` de novo?**
     Imagine `saldoLiquido = R$ 100,01` com parceria `50% / 50%`:
     * Metade exata é `50,005`. Se arredondasse os dois lados multiplicando por `50%`, daria `R$ 50,01 + R$ 50,01 = R$ 100,02` (**criaria 1 centavo fantasma do nada!**).
     * Calculando `valorAcerto = R$ 50,01` e `valorProdutor = 100,01 - 50,01 = R$ 50,00`, a soma dá **exatamente `R$ 100,01`** sempre!

5. **Exemplo Completo na Ponta do Lápis (`50% / 50%`):**
   * Colheitas aprovadas (`50 caixas` a `R$ 70,00`): `receitas = R$ 3.500,00`
   * Insumos aplicados no período: `descontosInsumos = R$ 220,00`
   * Perda/Devolução de `4 caixas` (`4 × R$ 70,00`): `descontosDevolucoes = R$ 280,00`
   * Total de descontos: `220 + 280 = R$ 500,00`
   * `saldoLiquido = 3.500,00 - 500,00 = R$ 3.000,00`
   * **Parte do Meeiro (`50%`):** `R$ 1.500,00` *(repare que das 4 caixas devolvidas = R$ 280, o meeiro absorveu metade = R$ 140 e o produtor metade = R$ 140!)*
   * **Parte do Produtor (`50%`):** `R$ 1.500,00`

---

### 7.6.2. Regra do Intervalo de 7 Dias ou Exceção `> R$ 10.000,00`

$$\text{diasPassados} = \frac{\text{agoraServidor} - \text{ultimoAcerto.dataAcerto}}{1000 \times 60 \times 60 \times 24}$$

* **Condição de liberação:**
  $$\text{Pode Fechar Acerto} \iff (\text{sem ultimoAcerto}) \;\lor\; (\text{diasPassados} \ge 7) \;\lor\; (\text{valorAcerto} > 10000)$$
* **Segurança contra erro de digitação:** Como `valorAcerto` só usa colheitas **`APROVADA`** pelo Admin, um erro de digitação do meeiro (`100` caixas em vez de `10`, ainda `PENDENTE`) **nunca** consegue destravar essa regra antes da conferência!
