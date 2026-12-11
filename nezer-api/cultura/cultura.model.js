const db = require('../config/db');
const { DataTypes } = require('sequelize');

const Cultura = db.define('Cultura', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    nomeCultura: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true
    },
    descricao: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    // guarda o identificador opcional do icone escolhido no front (ex: 'goiaba', 'tomate', 'quiabo', 'limao', 'mamao')
    icone: {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: 'padrao'
    },
    // peso medio de 1 caixa fechada dessa cultura em quilos (usado para converter Kg <-> CX na colheita e devolucao)
    pesoCaixaKg: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 20.00
    }
});

module.exports = Cultura;
