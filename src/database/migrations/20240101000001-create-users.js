'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('users', {
      id:                     { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      username:               { type: Sequelize.STRING(50), allowNull: false, unique: true },
      email:                  { type: Sequelize.STRING(255), allowNull: false, unique: true },
      password:               { type: Sequelize.STRING(255), allowNull: false },
      full_name:              { type: Sequelize.STRING(100), allowNull: false },
      avatar:                 { type: Sequelize.STRING(500), allowNull: true },
      bio:                    { type: Sequelize.STRING(300), allowNull: true },
      phone:                  { type: Sequelize.STRING(20), allowNull: true },
      role:                   { type: Sequelize.ENUM('USER', 'MODERATOR', 'ADMIN'), defaultValue: 'USER' },
      status:                 { type: Sequelize.ENUM('ACTIVE', 'INACTIVE', 'BANNED', 'DELETED'), defaultValue: 'ACTIVE' },
      is_online:              { type: Sequelize.BOOLEAN, defaultValue: false },
      last_seen:              { type: Sequelize.DATE, allowNull: true },
      socket_id:              { type: Sequelize.STRING(255), allowNull: true },
      email_verified:         { type: Sequelize.BOOLEAN, defaultValue: false },
      email_verify_token:     { type: Sequelize.STRING(255), allowNull: true },
      password_reset_token:   { type: Sequelize.STRING(255), allowNull: true },
      password_reset_expires: { type: Sequelize.DATE, allowNull: true },
      created_at:             { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
      updated_at:             { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
    });

    await queryInterface.addIndex('users', ['email'], { unique: true });
    await queryInterface.addIndex('users', ['username'], { unique: true });
    await queryInterface.addIndex('users', ['is_online']);
    await queryInterface.addIndex('users', ['role']);
    await queryInterface.addIndex('users', ['status']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('users');
  },
};
