const { db, Insumo, Aplicacao, AplicacaoInsumo, Talhao, Ocorrencia } = require('../models');
const { converterUnidade } = require('../config/unidades');
const notificacaoService = require('../notificacao/notificacao.service');

// Quando o Admin confirma um insumo personalizado que estava PENDENTE_CONFIRMACAO,
// recalcula retroativamente o custo e a carencia das aplicacoes que aguardavam esse insumo.
async function recalcularAplicacoesDeInsumoConfirmado(insumo, transaction) {
    const itensPendentes = await AplicacaoInsumo.findAll({
        where: { insumoId: insumo.id },
        include: [{ model: Aplicacao, where: { status: 'PENDENTE_INSUMO' } }],
        transaction
    });

    if (itensPendentes.length === 0) return;

    const aplicacaoIdsAfetadas = new Set();

    for (const item of itensPendentes) {
        const aplicacao = item.Aplicacao;
        aplicacaoIdsAfetadas.add(aplicacao.id);

        let qtdConvertida = Number(item.quantidadeAplicada);
        try {
            qtdConvertida = converterUnidade(item.quantidadeAplicada, item.unMedida, insumo.unidadeMedida);
        } catch {
            // Se o meeiro lancou em 'un' e o Admin cadastrou em 'L'/'Kg', mantem a quantidade nominal e ajusta a unidade
        }

        const custoUnitario = Number(insumo.custoUnitario);
        const custoItem = Number((qtdConvertida * custoUnitario).toFixed(2));
        const dataBase = new Date(aplicacao.dataAplicacao);
        const dataFimCarencia = new Date(dataBase);
        dataFimCarencia.setDate(dataFimCarencia.getDate() + Number(insumo.carenciaDias));

        await item.update(
            {
                custoUnitarioCongelado: custoUnitario,
                custoItem,
                carenciaDiasAplicada: insumo.carenciaDias,
                dataFimCarencia
            },
            { transaction }
        );

        // Regra da Prevalencia da Maior Carencia no Talhao
        if (insumo.carenciaDias > 0) {
            const talhao = await Talhao.findByPk(aplicacao.talhaoId, { transaction });
            if (talhao && (!talhao.carenciaAte || dataFimCarencia > new Date(talhao.carenciaAte))) {
                await talhao.update(
                    {
                        carenciaAte: dataFimCarencia,
                        ultimoInsumoNome: insumo.nomeInsumo
                    },
                    { transaction }
                );
            }
        }
    }

    // Reavalia o custoTotal e o status de cada Aplicacao afetada
    for (const aplicacaoId of aplicacaoIdsAfetadas) {
        const aplicacao = await Aplicacao.findByPk(aplicacaoId, {
            include: [{ model: AplicacaoInsumo, include: [{ model: Insumo }] }],
            transaction
        });
        if (!aplicacao) continue;

        let novoCustoTotal = 0;
        let aindaTemInsumoPendente = false;

        for (const ai of aplicacao.AplicacaoInsumos || []) {
            novoCustoTotal += Number(ai.custoItem || 0);
            if (ai.Insumo && ai.Insumo.statusCadastro === 'PENDENTE_CONFIRMACAO') {
                aindaTemInsumoPendente = true;
            }
        }

        await aplicacao.update(
            {
                custoTotal: Number(novoCustoTotal.toFixed(2)),
                status: aindaTemInsumoPendente ? 'PENDENTE_INSUMO' : 'REGISTRADA'
            },
            { transaction }
        );

        await notificacaoService.notificar(
            {
                usuarioId: aplicacao.usuarioId,
                tipo: 'INSUMO_CONFIRMADO',
                titulo: `Insumo confirmado: ${insumo.nomeInsumo}`,
                mensagem: `O administrador confirmou o custo e a carência (${insumo.carenciaDias} dias) do insumo "${insumo.nomeInsumo}".`,
                referenciaTipo: 'APLICACAO',
                referenciaId: aplicacao.id
            },
            transaction
        );
    }
}

const insumoService = {
    create: async (insumoData) => {
        try {
            if (
                insumoData.valorTotalCompra !== undefined &&
                Number(insumoData.quantidadeEstoque) > 0 &&
                insumoData.custoUnitario === undefined
            ) {
                insumoData.custoUnitario =
                    Number(insumoData.valorTotalCompra) / Number(insumoData.quantidadeEstoque);
            }

            if (insumoData.quantidadeEstoque !== undefined && insumoData.ativo === undefined) {
                insumoData.ativo = Number(insumoData.quantidadeEstoque) > 0;
            }
            return await Insumo.create(insumoData);
        } catch (error) {
            throw new Error('Erro ao criar insumo: ' + error.message);
        }
    },

    findAll: async (incluirInativos = false) => {
        const where = { statusCadastro: 'CONFIRMADO' };
        if (!incluirInativos) {
            where.ativo = true;
        }
        return await Insumo.findAll({ where });
    },

    findEsgotados: async () => {
        return await Insumo.findAll({
            where: { statusCadastro: 'CONFIRMADO', ativo: false }
        });
    },

    findPendentes: async () => {
        return await Insumo.findAll({
            where: { statusCadastro: 'PENDENTE_CONFIRMACAO' }
        });
    },

    findById: async (id) => {
        return await Insumo.findByPk(id);
    },

    update: async (id, insumoData) => {
        const t = await db.transaction();
        try {
            const insumo = await Insumo.findByPk(id, { transaction: t });
            if (!insumo) throw new Error('Insumo não encontrado');

            const eraPendente = insumo.statusCadastro === 'PENDENTE_CONFIRMACAO';

            if (insumoData.valorTotalCompra !== undefined && insumoData.custoUnitario === undefined) {
                const qtdBase =
                    insumoData.quantidadeEstoque !== undefined
                        ? Number(insumoData.quantidadeEstoque)
                        : Number(insumo.quantidadeEstoque);
                if (qtdBase > 0) {
                    insumoData.custoUnitario = Number(insumoData.valorTotalCompra) / qtdBase;
                }
            }

            if (insumoData.quantidadeEstoque !== undefined) {
                insumoData.ativo = Number(insumoData.quantidadeEstoque) > 0;
            }

            // Se era um insumo personalizado pendente e o Admin esta confirmando agora
            if (eraPendente && insumoData.statusCadastro === 'CONFIRMADO') {
                const custoConfirmado =
                    insumoData.custoUnitario !== undefined
                        ? Number(insumoData.custoUnitario)
                        : Number(insumo.custoUnitario);
                if (Number.isNaN(custoConfirmado) || custoConfirmado < 0) {
                    throw new Error('Informe um custo unitário válido para confirmar o insumo personalizado.');
                }
            }

            await insumo.update(insumoData, { transaction: t });

            if (eraPendente && insumo.statusCadastro === 'CONFIRMADO') {
                await recalcularAplicacoesDeInsumoConfirmado(insumo, t);
            }

            await t.commit();
            return insumo;
        } catch (error) {
            await t.rollback();
            throw error;
        }
    },

    // Reposicao de compra (inclusive quando ainda resta saldo no barracao): soma estoque e calcula Custo Medio Ponderado
    reporEstoque: async (id, dadosCompra = {}) => {
        const insumo = await Insumo.findByPk(id);
        if (!insumo) throw new Error('Insumo não encontrado');

        const qtdComprada = Number(dadosCompra.quantidadeComprada ?? dadosCompra.quantidadeEstoque);
        if (!qtdComprada || Number.isNaN(qtdComprada) || qtdComprada <= 0) {
            throw new Error('Informe a quantidade comprada (maior que zero) para repor o estoque.');
        }

        let custoCompra = dadosCompra.custoUnitarioCompra ?? dadosCompra.custoUnitario;
        if (custoCompra === undefined && dadosCompra.valorTotalCompra !== undefined) {
            custoCompra = Number(dadosCompra.valorTotalCompra) / qtdComprada;
        }
        if (custoCompra === undefined || Number.isNaN(Number(custoCompra)) || Number(custoCompra) < 0) {
            throw new Error('Informe o custo unitário (ou valorTotalCompra) da nova remessa.');
        }
        custoCompra = Number(custoCompra);

        const estoqueAtual = Math.max(0, Number(insumo.quantidadeEstoque) || 0);
        const custoAtual = Math.max(0, Number(insumo.custoUnitario) || 0);
        const novoEstoque = Number((estoqueAtual + qtdComprada).toFixed(2));

        // Custo medio ponderado para nao distorcer nem apagar o saldo restante do galao anterior
        const custoMedioPonderado =
            estoqueAtual > 0
                ? Number(((estoqueAtual * custoAtual + qtdComprada * custoCompra) / novoEstoque).toFixed(2))
                : Number(custoCompra.toFixed(2));

        const updateData = {
            ativo: true,
            statusCadastro: 'CONFIRMADO',
            quantidadeEstoque: novoEstoque,
            custoUnitario: custoMedioPonderado
        };
        if (dadosCompra.urlNotaFiscal !== undefined) {
            updateData.urlNotaFiscal = dadosCompra.urlNotaFiscal;
        }

        return await insumo.update(updateData);
    },

    toggleAtivo: async (id, ativo, dadosReposicao = {}) => {
        const insumo = await Insumo.findByPk(id);
        if (!insumo) throw new Error('Insumo não encontrado');

        if (!ativo) {
            return await insumo.update({ ativo: false });
        }

        return await insumoService.reporEstoque(id, dadosReposicao);
    },

    delete: async (id) => {
        const insumo = await Insumo.findByPk(id);
        if (!insumo) throw new Error('Insumo não encontrado');

        const aplicacaoCount = await AplicacaoInsumo.count({ where: { insumoId: id } });
        const ocorrenciaCount = await Ocorrencia.count({ where: { insumoId: id } });

        if (aplicacaoCount > 0 || ocorrenciaCount > 0) {
            throw new Error('Não foi possível excluir insumo pois possui registros vinculados.');
        }

        await insumo.destroy();
    }
};

module.exports = insumoService;
