'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class ChatMember extends Model {}

  ChatMember.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      chat_id: { type: DataTypes.UUID, allowNull: false, references: { model: 'chats', key: 'id' } },
      user_id: { type: DataTypes.UUID, allowNull: false, references: { model: 'users', key: 'id' } },
      last_read_at: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
      is_muted: { type: DataTypes.BOOLEAN, defaultValue: false },
      is_archived: { type: DataTypes.BOOLEAN, defaultValue: false },
    },
    {
      sequelize,
      modelName: 'ChatMember',
      tableName: 'chat_members',
      timestamps: true,
      indexes: [
        { unique: true, fields: ['chat_id', 'user_id'] },
        { fields: ['user_id'] },
      ],
    }
  );

  return ChatMember;
};
