const db = require('../config/db');
const { DataTypes } = require('sequelize');

// Canais/destinos de venda dinamicos gerenciados pelo Admin (ex: Mercado, Atacado, Polpa, Cooperativa, Escola)
const DestinoVenda = db.define('DestinoVenda', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    nome: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true
    },
    ativo: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true
    }
});

module.exports = DestinoVenda;
