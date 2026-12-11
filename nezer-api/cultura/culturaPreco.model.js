const db = require('../config/db');
const { DataTypes } = require('sequelize');

// Tabela de precos por cultura e canal de venda (Admin define sempre o preco por Kg; a caixa e calculada com pesoCaixaKg)
const CulturaPreco = db.define('CulturaPreco', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    precoPorKg: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false
    },
    valeAPartirDe: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW
    },
    ativo: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true
    }
});

module.exports = CulturaPreco;
