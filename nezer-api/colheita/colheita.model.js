const db = require('../config/db');
const { DataTypes } = require('sequelize');

const Colheita = db.define('Colheita', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true, // obrigatorio junto com autoIncrement no SQLite
        autoIncrement: true
    },
    dataColheita: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW
    },
    // Nome congelado do destino no momento da colheita (ex: 'Mercado', 'Cooperativa' ou nome personalizado)
    destinoNomeCongelado: {
        type: DataTypes.STRING,
        allowNull: false
    },
    // Preenchido apenas quando o meeiro escolhe 'Outro / Personalizado' (aguarda Admin definir o preco por Kg na conferencia)
    destinoPersonalizadoNome: {
        type: DataTypes.STRING,
        allowNull: true
    },
    // Padrao sempre por caixa ('CX'), aceitando tambem lancamento em quilos ('KG')
    unMedida: {
        type: DataTypes.ENUM('CX', 'KG'),
        allowNull: false,
        defaultValue: 'CX'
    },
    qntCaixas: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false
    },
    // Preco por Kg copiado de CulturaPreco (ou preenchido pelo Admin na conferencia quando personalizado)
    valorKgFixado: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: true
    },
    // Preco equivalente por caixa (valorKgFixado * cultura.pesoCaixaKg) — null ate conferencia se personalizado
    valorCaixaFixado: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: true
    },
    valorTotal: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: true
    },
    urlFoto: {
        type: DataTypes.STRING(500),
        allowNull: true
    },
    latitude: {
        type: DataTypes.STRING,
        allowNull: true
    },
    longitude: {
        type: DataTypes.STRING,
        allowNull: true
    },
    // marca se o talhao estava em periodo de carencia na hora da colheita
    emCarencia: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    // confirma que o meeiro leu o alerta vermelho e aceitou o termo de ciencia
    termoCienciaAceito: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    },
    // toda colheita nasce PENDENTE ate o Admin conferir a foto e aprovar ou rejeitar
    statusConferencia: {
        type: DataTypes.ENUM('PENDENTE', 'APROVADA', 'REJEITADA'),
        allowNull: false,
        defaultValue: 'PENDENTE'
    },
    observacaoAdmin: {
        type: DataTypes.STRING(500),
        allowNull: true
    },
    // guarda quando a colheita chegou no servidor para controlar a janela de 48h de correcao
    conferidoEm: {
        type: DataTypes.DATE,
        allowNull: true
    }
});

module.exports = Colheita;
