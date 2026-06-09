'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class GroupMember extends Model {}

  GroupMember.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      group_id: { type: DataTypes.UUID, allowNull: false, references: { model: 'groups', key: 'id' } },
      user_id: { type: DataTypes.UUID, allowNull: false, references: { model: 'users', key: 'id' } },
      role: {
        type: DataTypes.ENUM('MEMBER', 'ADMIN', 'SUPER_ADMIN'),
        defaultValue: 'MEMBER',
        allowNull: false,
      },
      joined_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
      last_read_at: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
      is_muted: { type: DataTypes.BOOLEAN, defaultValue: false },
    },
    {
      sequelize,
      modelName: 'GroupMember',
      tableName: 'group_members',
      timestamps: true,
      indexes: [
        { unique: true, fields: ['group_id', 'user_id'] },
        { fields: ['user_id'] },
        { fields: ['role'] },
      ],
    }
  );

  return GroupMember;
};
