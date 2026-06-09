'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Notification extends Model {}

  Notification.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      recipient_id: { type: DataTypes.UUID, allowNull: false, references: { model: 'users', key: 'id' } },
      sender_id: { type: DataTypes.UUID, allowNull: true, defaultValue: null },
      type: {
        type: DataTypes.ENUM(
          'NEW_MESSAGE',
          'GROUP_INVITE',
          'MENTION',
          'ADDED_TO_GROUP',
          'REMOVED_FROM_GROUP',
          'SYSTEM'
        ),
        allowNull: false,
      },
      title: { type: DataTypes.STRING(255), allowNull: false },
      body: { type: DataTypes.TEXT, allowNull: true },
      data: { type: DataTypes.JSON, allowNull: true, defaultValue: null },
      is_read: { type: DataTypes.BOOLEAN, defaultValue: false },
      read_at: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
    },
    {
      sequelize,
      modelName: 'Notification',
      tableName: 'notifications',
      timestamps: true,
      indexes: [
        { fields: ['recipient_id', 'is_read'] },
        { fields: ['recipient_id', 'created_at'] },
        { fields: ['type'] },
      ],
    }
  );

  return Notification;
};
