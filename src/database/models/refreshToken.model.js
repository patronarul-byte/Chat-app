'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class RefreshToken extends Model {}

  RefreshToken.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      user_id: { type: DataTypes.UUID, allowNull: false, references: { model: 'users', key: 'id' } },
      token: { type: DataTypes.STRING(500), allowNull: false, unique: true },
      device_info: { type: DataTypes.STRING(255), allowNull: true, defaultValue: null },
      ip_address: { type: DataTypes.STRING(50), allowNull: true, defaultValue: null },
      expires_at: { type: DataTypes.DATE, allowNull: false },
      is_revoked: { type: DataTypes.BOOLEAN, defaultValue: false },
      revoked_at: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
    },
    {
      sequelize,
      modelName: 'RefreshToken',
      tableName: 'refresh_tokens',
      timestamps: true,
      indexes: [
        { unique: true, fields: ['token'] },
        { fields: ['user_id'] },
        { fields: ['expires_at'] },
      ],
    }
  );

  return RefreshToken;
};
