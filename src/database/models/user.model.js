'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class User extends Model {
    toJSON() {
      const values = { ...this.get() };
      delete values.password;
      return values;
    }
  }

  User.init(
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      username: {
        type: DataTypes.STRING(50),
        allowNull: false,
        unique: true,
        validate: { len: [3, 50], is: /^[a-zA-Z0-9_]+$/ },
      },
      email: {
        type: DataTypes.STRING(255),
        allowNull: false,
        unique: true,
        validate: { isEmail: true },
      },
      password: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      full_name: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      avatar: {
        type: DataTypes.STRING(500),
        allowNull: true,
        defaultValue: null,
      },
      bio: {
        type: DataTypes.STRING(300),
        allowNull: true,
        defaultValue: null,
      },
      phone: {
        type: DataTypes.STRING(20),
        allowNull: true,
        defaultValue: null,
      },
      role: {
        type: DataTypes.ENUM('USER', 'MODERATOR', 'ADMIN'),
        defaultValue: 'USER',
        allowNull: false,
      },
      status: {
        type: DataTypes.ENUM('ACTIVE', 'INACTIVE', 'BANNED', 'DELETED'),
        defaultValue: 'ACTIVE',
        allowNull: false,
      },
      is_online: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      last_seen: {
        type: DataTypes.DATE,
        allowNull: true,
        defaultValue: null,
      },
      socket_id: {
        type: DataTypes.STRING(255),
        allowNull: true,
        defaultValue: null,
      },
      email_verified: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      email_verify_token: {
        type: DataTypes.STRING(255),
        allowNull: true,
        defaultValue: null,
      },
      password_reset_token: {
        type: DataTypes.STRING(255),
        allowNull: true,
        defaultValue: null,
      },
      password_reset_expires: {
        type: DataTypes.DATE,
        allowNull: true,
        defaultValue: null,
      },
    },
    {
      sequelize,
      modelName: 'User',
      tableName: 'users',
      timestamps: true,
      indexes: [
        { unique: true, fields: ['email'] },
        { unique: true, fields: ['username'] },
        { fields: ['is_online'] },
        { fields: ['role'] },
        { fields: ['status'] },
      ],
    }
  );

  return User;
};
