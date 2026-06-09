'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class MessageStatus extends Model {}

  MessageStatus.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      message_id: { type: DataTypes.UUID, allowNull: false, references: { model: 'messages', key: 'id' } },
      recipient_id: { type: DataTypes.UUID, allowNull: false, references: { model: 'users', key: 'id' } },
      status: {
        type: DataTypes.ENUM('SENT', 'DELIVERED', 'READ'),
        defaultValue: 'SENT',
        allowNull: false,
      },
      delivered_at: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
      read_at: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
    },
    {
      sequelize,
      modelName: 'MessageStatus',
      tableName: 'message_statuses',
      timestamps: true,
      indexes: [
        { unique: true, fields: ['message_id', 'recipient_id'] },
        { fields: ['recipient_id', 'status'] },
        { fields: ['message_id'] },
      ],
    }
  );

  return MessageStatus;
};
