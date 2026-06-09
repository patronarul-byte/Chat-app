'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Group extends Model {}

  Group.init(
    {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      name: { type: DataTypes.STRING(100), allowNull: false },
      description: { type: DataTypes.STRING(500), allowNull: true, defaultValue: null },
      avatar: { type: DataTypes.STRING(500), allowNull: true, defaultValue: null },
      created_by: { type: DataTypes.UUID, allowNull: false, references: { model: 'users', key: 'id' } },
      max_members: { type: DataTypes.INTEGER, defaultValue: 256 },
      is_public: { type: DataTypes.BOOLEAN, defaultValue: false },
      invite_link: { type: DataTypes.STRING(255), allowNull: true, defaultValue: null, unique: true },
    },
    {
      sequelize,
      modelName: 'Group',
      tableName: 'groups',
      timestamps: true,
      indexes: [{ fields: ['created_by'] }, { fields: ['name'] }, { unique: true, fields: ['invite_link'] }],
    }
  );

  return Group;
};
