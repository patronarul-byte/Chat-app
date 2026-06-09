'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class BlockedUser extends Model {}

  BlockedUser.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      blocker_id: { type: DataTypes.UUID, allowNull: false, references: { model: 'users', key: 'id' } },
      blocked_id: { type: DataTypes.UUID, allowNull: false, references: { model: 'users', key: 'id' } },
    },
    {
      sequelize,
      modelName: 'BlockedUser',
      tableName: 'blocked_users',
      timestamps: true,
      indexes: [
        { unique: true, fields: ['blocker_id', 'blocked_id'] },
        { fields: ['blocker_id'] },
      ],
    }
  );

  return BlockedUser;
};
