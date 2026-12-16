const { Op } = require('sequelize');
// Importamos os models com letra maiuscula la do nosso models/index.js
const {
    Talhao,
    Cultura,
    Usuario,
    Aplicacao,
    Colheita,
    Devolucao,
    Ocorrencia,
    AcertoFinanceiro
} = require('../models');

function validarPercentualMeeiro(percentual) {
    if (percentual === undefined || percentual === null) return;
    const valor = Number(percentual);
    if (Number.isNaN(valor) || valor <= 0 || valor > 100) {
        throw new Error('O percentual do meeiro deve ser maior que 0 e no máximo 100%.');
    }
}

async function garantirSemLancamentosEmAbertoNoTalhao(talhaoId) {
    const [aplicacoes, colheitas, devolucoes] = await Promise.all([
        Aplicacao.count({ where: { talhaoId, acertoFinanceiroId: null } }),
        Colheita.count({
            where: {
                talhaoId,
                acertoFinanceiroId: null,
                statusConferencia: { [Op.ne]: 'REJEITADA' }
            }
        }),
        Devolucao.count({ where: { talhaoId, acertoFinanceiroId: null } })
    ]);

    if (aplicacoes > 0 || colheitas > 0 || devolucoes > 0) {
        throw new Error(
            'Não é possível trocar ou desvincular o meeiro responsável pois este talhão possui lançamentos em aberto (feche o Acerto a Meia antes).'
        );
    }
}

const talhaoService = {
    create: async (talhaoData) => {
        try {
            validarPercentualMeeiro(talhaoData.percentualMeeiro);
            const newTalhao = await Talhao.create(talhaoData);

            // se o admin mandou uma lista de ids de meeiros ajudantes, faz a ligacao N:M na tabela intermediaria
            if (talhaoData.ajudantes && talhaoData.ajudantes.length > 0) {
                await newTalhao.setAjudantes(talhaoData.ajudantes);
            }

            return newTalhao;
        } catch (error) {
            throw new Error('Erro ao criar talhão: ' + error.message);
        }
    },

    findAll: async (usuarioLogado = null) => {
        const where = {};
        const include = [
            { model: Cultura },
            { model: Usuario, attributes: ['id', 'nome', 'perfil'] },
            {
                model: Usuario,
                as: 'ajudantes',
                attributes: ['id', 'nome', 'perfil'],
                through: { attributes: [] }
            }
        ];

        // MEEIRO so ve os proprios talhoes; AJUDANTE so ve os talhoes em que esta vinculado
        if (usuarioLogado && usuarioLogado.perfil === 'MEEIRO') {
            where.usuarioId = usuarioLogado.id;
        } else if (usuarioLogado && usuarioLogado.perfil === 'AJUDANTE') {
            include[2].where = { id: usuarioLogado.id };
            include[2].required = true;
        }

        return await Talhao.findAll({ where, include });
    },

    findById: async (id, usuarioLogado = null) => {
        const talhao = await Talhao.findByPk(id, {
            include: [
                { model: Cultura },
                { model: Usuario, attributes: ['id', 'nome', 'perfil'] },
                {
                    model: Usuario,
                    as: 'ajudantes',
                    attributes: ['id', 'nome', 'perfil'],
                    through: { attributes: [] }
                }
            ]
        });

        if (!talhao) return null;

        // Bloqueia acesso se o MEEIRO ou AJUDANTE tentar abrir talhao de outro parceiro pela URL
        if (usuarioLogado && usuarioLogado.perfil === 'MEEIRO' && talhao.usuarioId !== usuarioLogado.id) {
            throw new Error('Acesso negado: este talhão pertence a outro meeiro.');
        }
        if (usuarioLogado && usuarioLogado.perfil === 'AJUDANTE') {
            const ehAjudante = talhao.ajudantes?.some((a) => a.id === usuarioLogado.id);
            if (!ehAjudante) {
                throw new Error('Acesso negado: você não está vinculado a este talhão.');
            }
        }

        return talhao;
    },

    update: async (id, talhaoData) => {
        const talhao = await Talhao.findByPk(id);
        if (!talhao) throw new Error('Talhão não encontrado');

        validarPercentualMeeiro(talhaoData.percentualMeeiro);

        // Se estiver trocando ou removendo o meeiro responsavel atual, exige fechar os lancamentos em aberto primeiro
        if (
            talhao.usuarioId &&
            talhaoData.usuarioId !== undefined &&
            Number(talhaoData.usuarioId || 0) !== Number(talhao.usuarioId)
        ) {
            await garantirSemLancamentosEmAbertoNoTalhao(id);
        }

        await talhao.update(talhaoData);

        // atualiza os meeiros ajudantes vinculados ao talhao se o array vier no body
        if (talhaoData.ajudantes) {
            await talhao.setAjudantes(talhaoData.ajudantes);
        }

        return talhao;
    },

    // Desvincula o meeiro responsavel (ou ajudantes) deste talhao sem apagar o talhao nem o usuario
    desvincularMeeiro: async (id, usuarioId = null) => {
        const talhao = await Talhao.findByPk(id);
        if (!talhao) throw new Error('Talhão não encontrado');

        if (!usuarioId || talhao.usuarioId === Number(usuarioId)) {
            if (talhao.usuarioId) {
                await garantirSemLancamentosEmAbertoNoTalhao(id);
            }
            await talhao.update({ usuarioId: null });
        }
        if (usuarioId) {
            await talhao.removeAjudante(Number(usuarioId));
        }

        return await talhaoService.findById(id);
    },

    delete: async (id) => {
        const talhao = await Talhao.findByPk(id);
        if (!talhao) throw new Error('Talhão não encontrado');

        // 1. Verifica se existe um meeiro responsavel ou meeiros ajudantes vinculados a este talhao
        const ajudantesCount = await talhao.countAjudantes();
        if (talhao.usuarioId || ajudantesCount > 0) {
            throw new Error('Não foi possível excluir talhão pois possui registros vinculados (meeiro responsável ou ajudantes ativos neste talhão).');
        }

        // 2. Verifica se ja existem aplicacoes, colheitas, devolucoes, ocorrencias ou acertos registrados neste talhao
        const [aplicacaoCount, colheitaCount, devolucaoCount, ocorrenciaCount, acertoCount] = await Promise.all([
            Aplicacao.count({ where: { talhaoId: id } }),
            Colheita.count({ where: { talhaoId: id } }),
            Devolucao.count({ where: { talhaoId: id } }),
            Ocorrencia.count({ where: { talhaoId: id } }),
            AcertoFinanceiro.count({ where: { talhaoId: id } })
        ]);

        if (aplicacaoCount > 0 || colheitaCount > 0 || devolucaoCount > 0 || ocorrenciaCount > 0 || acertoCount > 0) {
            throw new Error('Não foi possível excluir talhão pois possui registros vinculados (aplicações, colheitas, devoluções, ocorrências ou acertos).');
        }

        await talhao.destroy();
    }
};

module.exports = talhaoService;
