const db = require('../config/db');
const { DataTypes } = require('sequelize');

const Devolucao = db.define('Devolucao', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    dataOcorrencia: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW
    },
    // Padrao sempre por caixa ('CX'), aceitando tambem lancamento em quilos ('KG')
    unMedida: {
        type: DataTypes.ENUM('CX', 'KG'),
        allowNull: false,
        defaultValue: 'CX'
    },
    quantidade: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false
    },
    // Herda o preco por Kg do canal/cultura ou recebe o valor por Kg confirmado pelo Admin
    valorKgFixado: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: true
    },
    // Valor equivalente por caixa (valorKgFixado * cultura.pesoCaixaKg)
    valorCaixaFixado: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false
    },
    // Abatido do saldo liquido no Acerto a Meia (dividido na proporcao da parceria, ex: 50/50)
    valorTotal: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false
    },
    motivo: {
        type: DataTypes.STRING(500),
        allowNull: false
    },
    observacao: {
        type: DataTypes.TEXT,
        allowNull: true
    }
});

module.exports = Devolucao;
