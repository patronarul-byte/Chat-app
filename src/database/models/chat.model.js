'use strict';
// chat.model.js
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Chat extends Model {}

  Chat.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      type: {
        type: DataTypes.ENUM('ONE_TO_ONE', 'GROUP'),
        defaultValue: 'ONE_TO_ONE',
        allowNull: false,
      },
      last_message_id: { type: DataTypes.UUID, allowNull: true, defaultValue: null },
      last_message_at: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
    },
    {
      sequelize,
      modelName: 'Chat',
      tableName: 'chats',
      timestamps: true,
      indexes: [{ fields: ['type'] }, { fields: ['last_message_at'] }],
    }
  );

  return Chat;
};
