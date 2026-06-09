'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Message extends Model {}

  Message.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      sender_id: { type: DataTypes.UUID, allowNull: false, references: { model: 'users', key: 'id' } },
      chat_id: { type: DataTypes.UUID, allowNull: true, defaultValue: null, references: { model: 'chats', key: 'id' } },
      group_id: { type: DataTypes.UUID, allowNull: true, defaultValue: null, references: { model: 'groups', key: 'id' } },
      reply_to_id: { type: DataTypes.UUID, allowNull: true, defaultValue: null },
      type: {
        type: DataTypes.ENUM('TEXT', 'IMAGE', 'VIDEO', 'AUDIO', 'DOCUMENT', 'SYSTEM'),
        defaultValue: 'TEXT',
        allowNull: false,
      },
      content: { type: DataTypes.TEXT, allowNull: true },
      media_url: { type: DataTypes.STRING(500), allowNull: true, defaultValue: null },
      media_name: { type: DataTypes.STRING(255), allowNull: true, defaultValue: null },
      media_size: { type: DataTypes.INTEGER, allowNull: true, defaultValue: null },
      media_mime_type: { type: DataTypes.STRING(100), allowNull: true, defaultValue: null },
      is_edited: { type: DataTypes.BOOLEAN, defaultValue: false },
      edited_at: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
      is_deleted: { type: DataTypes.BOOLEAN, defaultValue: false },
      deleted_at: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
      deleted_for_everyone: { type: DataTypes.BOOLEAN, defaultValue: false },
      metadata: { type: DataTypes.JSON, allowNull: true, defaultValue: null },
    },
    {
      sequelize,
      modelName: 'Message',
      tableName: 'messages',
      timestamps: true,
      indexes: [
        { fields: ['chat_id', 'created_at'] },
        { fields: ['group_id', 'created_at'] },
        { fields: ['sender_id'] },
        { fields: ['is_deleted'] },
        { type: 'FULLTEXT', fields: ['content'], name: 'message_content_fulltext' },
      ],
    }
  );

  return Message;
};
