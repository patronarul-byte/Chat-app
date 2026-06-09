'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // ── refresh_tokens ───────────────────────────────────────────
    await queryInterface.createTable('refresh_tokens', {
      id:         { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      user_id:    { type: Sequelize.UUID, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'CASCADE' },
      token:      { type: Sequelize.STRING(500), allowNull: false, unique: true },
      device_info:{ type: Sequelize.STRING(255), allowNull: true },
      ip_address: { type: Sequelize.STRING(50), allowNull: true },
      expires_at: { type: Sequelize.DATE, allowNull: false },
      is_revoked: { type: Sequelize.BOOLEAN, defaultValue: false },
      revoked_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
    });
    await queryInterface.addIndex('refresh_tokens', ['user_id']);
    await queryInterface.addIndex('refresh_tokens', ['expires_at']);

    // ── blocked_users ────────────────────────────────────────────
    await queryInterface.createTable('blocked_users', {
      id:         { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      blocker_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'CASCADE' },
      blocked_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'CASCADE' },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
    });
    await queryInterface.addIndex('blocked_users', ['blocker_id', 'blocked_id'], { unique: true });

    // ── chats ────────────────────────────────────────────────────
    await queryInterface.createTable('chats', {
      id:              { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      type:            { type: Sequelize.ENUM('ONE_TO_ONE', 'GROUP'), defaultValue: 'ONE_TO_ONE' },
      last_message_id: { type: Sequelize.UUID, allowNull: true },
      last_message_at: { type: Sequelize.DATE, allowNull: true },
      created_at:      { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
      updated_at:      { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
    });
    await queryInterface.addIndex('chats', ['last_message_at']);

    // ── chat_members ─────────────────────────────────────────────
    await queryInterface.createTable('chat_members', {
      id:           { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      chat_id:      { type: Sequelize.UUID, allowNull: false, references: { model: 'chats', key: 'id' }, onDelete: 'CASCADE' },
      user_id:      { type: Sequelize.UUID, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'CASCADE' },
      last_read_at: { type: Sequelize.DATE, allowNull: true },
      is_muted:     { type: Sequelize.BOOLEAN, defaultValue: false },
      is_archived:  { type: Sequelize.BOOLEAN, defaultValue: false },
      created_at:   { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
      updated_at:   { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
    });
    await queryInterface.addIndex('chat_members', ['chat_id', 'user_id'], { unique: true });
    await queryInterface.addIndex('chat_members', ['user_id']);

    // ── groups ───────────────────────────────────────────────────
    await queryInterface.createTable('groups', {
      id:          { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      name:        { type: Sequelize.STRING(100), allowNull: false },
      description: { type: Sequelize.STRING(500), allowNull: true },
      avatar:      { type: Sequelize.STRING(500), allowNull: true },
      created_by:  { type: Sequelize.UUID, allowNull: false, references: { model: 'users', key: 'id' } },
      max_members: { type: Sequelize.INTEGER, defaultValue: 256 },
      is_public:   { type: Sequelize.BOOLEAN, defaultValue: false },
      invite_link: { type: Sequelize.STRING(255), allowNull: true, unique: true },
      created_at:  { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
      updated_at:  { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
    });
    await queryInterface.addIndex('groups', ['created_by']);
    await queryInterface.addIndex('groups', ['invite_link'], { unique: true });

    // ── group_members ────────────────────────────────────────────
    await queryInterface.createTable('group_members', {
      id:           { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      group_id:     { type: Sequelize.UUID, allowNull: false, references: { model: 'groups', key: 'id' }, onDelete: 'CASCADE' },
      user_id:      { type: Sequelize.UUID, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'CASCADE' },
      role:         { type: Sequelize.ENUM('MEMBER', 'ADMIN', 'SUPER_ADMIN'), defaultValue: 'MEMBER' },
      joined_at:    { type: Sequelize.DATE, defaultValue: Sequelize.fn('NOW') },
      last_read_at: { type: Sequelize.DATE, allowNull: true },
      is_muted:     { type: Sequelize.BOOLEAN, defaultValue: false },
      created_at:   { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
      updated_at:   { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
    });
    await queryInterface.addIndex('group_members', ['group_id', 'user_id'], { unique: true });
    await queryInterface.addIndex('group_members', ['user_id']);

    // ── messages ─────────────────────────────────────────────────
    await queryInterface.createTable('messages', {
      id:                  { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      sender_id:           { type: Sequelize.UUID, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'CASCADE' },
      chat_id:             { type: Sequelize.UUID, allowNull: true, references: { model: 'chats', key: 'id' }, onDelete: 'CASCADE' },
      group_id:            { type: Sequelize.UUID, allowNull: true, references: { model: 'groups', key: 'id' }, onDelete: 'CASCADE' },
      reply_to_id:         { type: Sequelize.UUID, allowNull: true },
      type:                { type: Sequelize.ENUM('TEXT','IMAGE','VIDEO','AUDIO','DOCUMENT','SYSTEM'), defaultValue: 'TEXT' },
      content:             { type: Sequelize.TEXT, allowNull: true },
      media_url:           { type: Sequelize.STRING(500), allowNull: true },
      media_name:          { type: Sequelize.STRING(255), allowNull: true },
      media_size:          { type: Sequelize.INTEGER, allowNull: true },
      media_mime_type:     { type: Sequelize.STRING(100), allowNull: true },
      is_edited:           { type: Sequelize.BOOLEAN, defaultValue: false },
      edited_at:           { type: Sequelize.DATE, allowNull: true },
      is_deleted:          { type: Sequelize.BOOLEAN, defaultValue: false },
      deleted_at:          { type: Sequelize.DATE, allowNull: true },
      deleted_for_everyone:{ type: Sequelize.BOOLEAN, defaultValue: false },
      metadata:            { type: Sequelize.JSON, allowNull: true },
      created_at:          { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
      updated_at:          { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
    });
    await queryInterface.addIndex('messages', ['chat_id', 'created_at']);
    await queryInterface.addIndex('messages', ['group_id', 'created_at']);
    await queryInterface.addIndex('messages', ['sender_id']);
    await queryInterface.addIndex('messages', ['is_deleted']);

    // ── message_statuses ─────────────────────────────────────────
    await queryInterface.createTable('message_statuses', {
      id:           { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      message_id:   { type: Sequelize.UUID, allowNull: false, references: { model: 'messages', key: 'id' }, onDelete: 'CASCADE' },
      recipient_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'CASCADE' },
      status:       { type: Sequelize.ENUM('SENT','DELIVERED','READ'), defaultValue: 'SENT' },
      delivered_at: { type: Sequelize.DATE, allowNull: true },
      read_at:      { type: Sequelize.DATE, allowNull: true },
      created_at:   { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
      updated_at:   { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
    });
    await queryInterface.addIndex('message_statuses', ['message_id', 'recipient_id'], { unique: true });
    await queryInterface.addIndex('message_statuses', ['recipient_id', 'status']);

    // ── notifications ────────────────────────────────────────────
    await queryInterface.createTable('notifications', {
      id:           { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      recipient_id: { type: Sequelize.UUID, allowNull: false, references: { model: 'users', key: 'id' }, onDelete: 'CASCADE' },
      sender_id:    { type: Sequelize.UUID, allowNull: true, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL' },
      type:         { type: Sequelize.ENUM('NEW_MESSAGE','GROUP_INVITE','MENTION','ADDED_TO_GROUP','REMOVED_FROM_GROUP','SYSTEM') },
      title:        { type: Sequelize.STRING(255), allowNull: false },
      body:         { type: Sequelize.TEXT, allowNull: true },
      data:         { type: Sequelize.JSON, allowNull: true },
      is_read:      { type: Sequelize.BOOLEAN, defaultValue: false },
      read_at:      { type: Sequelize.DATE, allowNull: true },
      created_at:   { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
      updated_at:   { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
    });
    await queryInterface.addIndex('notifications', ['recipient_id', 'is_read']);
    await queryInterface.addIndex('notifications', ['recipient_id', 'created_at']);
  },

  async down(queryInterface) {
    const tables = [
      'notifications', 'message_statuses', 'messages',
      'group_members', 'groups', 'chat_members', 'chats',
      'blocked_users', 'refresh_tokens',
    ];
    for (const table of tables) {
      await queryInterface.dropTable(table, { cascade: true });
    }
  },
};
