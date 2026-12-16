const bcrypt = require('bcrypt');
const { criptografar, descriptografar } = require('../config/crypto');
// Importamos tudo de ../models porque o delete precisa contar se o usuario tem talhoes, aplicacoes, colheitas, acertos ou ocorrencias vinculados!
const {
    db,
    Op,
    Usuario,
    Talhao,
    Aplicacao,
    Colheita,
    Devolucao,
    AcertoFinanceiro,
    refreshToken
} = require('../models');
const { Op: SequelizeOp } = require('sequelize');

// Helper simples para devolver o usuario para a tela sem a senha (o toJSON ja tira) e com cpf/telefone legiveis
function descriptografarUsuario(usuario) {
    if (!usuario) return null;
    const dados = usuario.toJSON();
    if (dados.cpf) dados.cpf = descriptografar(dados.cpf);
    if (dados.telefone) dados.telefone = descriptografar(dados.telefone);
    return dados;
}

const usuarioService = {
    create: async (usuarioData, usuarioLogado = null) => {
        const t = await db.transaction();
        try {
            const { talhaoIds, ...dadosUsuario } = usuarioData;

            dadosUsuario.senha = await bcrypt.hash(dadosUsuario.senha, 10);
            dadosUsuario.cpf = criptografar(dadosUsuario.cpf.replace(/\D/g, ''));

            if (dadosUsuario.email) {
                dadosUsuario.email = dadosUsuario.email.trim().toLowerCase();
            }
            if (dadosUsuario.telefone) {
                dadosUsuario.telefone = criptografar(dadosUsuario.telefone.replace(/\D/g, ''));
            }

            const novoUsuario = await Usuario.create(dadosUsuario, { transaction: t });

            // Se quem criou foi um MEEIRO, vincula o AJUDANTE somente aos talhoes dele (padrao: todos os seus talhoes)
            if (usuarioLogado && usuarioLogado.perfil === 'MEEIRO') {
                let talhoesParaVincular;
                if (Array.isArray(talhaoIds) && talhaoIds.length > 0) {
                    talhoesParaVincular = await Talhao.findAll({
                        where: { id: talhaoIds, usuarioId: usuarioLogado.id },
                        transaction: t
                    });
                    if (talhoesParaVincular.length !== talhaoIds.length) {
                        throw new Error('Você só pode vincular ajudantes aos seus próprios talhões.');
                    }
                } else {
                    talhoesParaVincular = await Talhao.findAll({
                        where: { usuarioId: usuarioLogado.id },
                        transaction: t
                    });
                }

                if (talhoesParaVincular.length > 0) {
                    await novoUsuario.setTalhoesAjudados(talhoesParaVincular, { transaction: t });
                }
            } else if (novoUsuario.perfil === 'AJUDANTE' && Array.isArray(talhaoIds) && talhaoIds.length > 0) {
                // Admin criando ajudante ja passando a lista de talhoes
                await novoUsuario.setTalhoesAjudados(talhaoIds, { transaction: t });
            }

            await t.commit();
            return descriptografarUsuario(novoUsuario);
        } catch (error) {
            await t.rollback();
            throw new Error('Erro ao criar usuário: ' + error.message);
        }
    },

    // Uso interno (ex: auth.service.js precisa da instancia do Sequelize com .senha e .save())
    findById: async (id) => {
        return await Usuario.findByPk(id);
    },

    // Uso da tela do Admin (devolve sem senha e com cpf/telefone descriptografados)
    findByIdPublico: async (id) => {
        const usuario = await Usuario.findByPk(id);
        return descriptografarUsuario(usuario);
    },

    findByCpf: async (cpf) => {
        const cpfCifrado = criptografar(cpf.replace(/\D/g, ''));
        return await Usuario.findOne({ where: { cpf: cpfCifrado } });
    },

    findByEmail: async (email) => {
        return await Usuario.findOne({ where: { email: email.trim().toLowerCase() } });
    },

    findAll: async (incluirInativos = false) => {
        const where = incluirInativos ? {} : { ativo: true };
        const usuarios = await Usuario.findAll({ where });
        return usuarios.map(descriptografarUsuario);
    },

    findArquivados: async () => {
        const usuarios = await Usuario.findAll({ where: { ativo: false } });
        return usuarios.map(descriptografarUsuario);
    },

    // Filtra so os campos permitidos para ninguem alterar senha ou id por aqui
    update: async (id, data) => {
        const usuario = await Usuario.findByPk(id);
        if (!usuario) throw new Error('Usuário não encontrado');

        const allowedFields = ['nome', 'email', 'telefone', 'perfil'];
        const updateData = {};

        for (const field of allowedFields) {
            if (data[field] !== undefined) {
                updateData[field] = data[field];
            }
        }

        if (updateData.email) {
            updateData.email = updateData.email.trim().toLowerCase();
        }
        if (updateData.telefone) {
            updateData.telefone = criptografar(updateData.telefone.replace(/\D/g, ''));
        }

        await usuario.update(updateData);
        return descriptografarUsuario(usuario);
    },

    // Ativa ou desativa/arquiva o meeiro/ajudante (ao desativar: checa pendencias, desvincula talhoes e revoga tokens)
    toggleAtivo: async (id, ativo) => {
        const usuario = await Usuario.findByPk(id);
        if (!usuario) throw new Error('Usuário não encontrado');

        // Se estiver reativando, volta para a lista ativa com o mesmo login e senha
        if (ativo) {
            await usuario.update({ ativo: true });
            return descriptografarUsuario(usuario);
        }

        // 1. Trava financeira: checa pelo(s) talhao(oes) do MEEIRO (e nao pelo operador que apertou o botao no celular,
        // pois um AJUDANTE ou ADMIN pode ter lancado colheita/aplicacao no talhao do meeiro!)
        const acertoPendente = await AcertoFinanceiro.count({
            where: { usuarioId: id, statusPagamento: 'PENDENTE' }
        });

        let lancamentosEmAberto = 0;
        if (usuario.perfil === 'MEEIRO') {
            const talhoesDoMeeiro = await Talhao.findAll({
                where: { usuarioId: id },
                attributes: ['id']
            });
            const talhaoIds = talhoesDoMeeiro.map((t) => t.id);

            if (talhaoIds.length > 0) {
                const [colheitasAbertas, aplicacoesAbertas, devolucoesAbertas] = await Promise.all([
                    Colheita.count({
                        where: {
                            talhaoId: talhaoIds,
                            acertoFinanceiroId: null,
                            statusConferencia: { [SequelizeOp.ne]: 'REJEITADA' }
                        }
                    }),
                    Aplicacao.count({ where: { talhaoId: talhaoIds, acertoFinanceiroId: null } }),
                    Devolucao.count({ where: { talhaoId: talhaoIds, acertoFinanceiroId: null } })
                ]);
                lancamentosEmAberto = colheitasAbertas + aplicacoesAbertas + devolucoesAbertas;
            }
        }

        if (acertoPendente > 0 || lancamentosEmAberto > 0) {
            throw new Error(
                'Não foi possível arquivar este usuário pois possui acertos pendentes ou lançamentos em aberto nos seus talhões.'
            );
        }

        // 2. Desvincula dos talhoes, revoga sessoes (refresh tokens) e marca ativo = false
        const t = await db.transaction();
        try {
            await Talhao.update({ usuarioId: null }, { where: { usuarioId: id }, transaction: t });
            await usuario.setTalhoesAjudados([], { transaction: t });
            await refreshToken.update({ revoked: true }, { where: { usuarioId: id }, transaction: t });
            await usuario.update({ ativo: false }, { transaction: t });
            await t.commit();
            return descriptografarUsuario(usuario);
        } catch (error) {
            await t.rollback();
            throw error;
        }
    },

    // Mantem compatibilidade caso alguma rota DELETE chame delete(id): executa o mesmo arquivamento seguro
    delete: async (id) => {
        return await usuarioService.toggleAtivo(id, false);
    }
};

module.exports = usuarioService;
