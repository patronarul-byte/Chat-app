'use strict';

const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

const adminId  = uuidv4();
const user1Id  = uuidv4();
const user2Id  = uuidv4();
const user3Id  = uuidv4();
const chatId   = uuidv4();
const groupId  = uuidv4();
const msg1Id   = uuidv4();
const msg2Id   = uuidv4();

module.exports = {
  async up(queryInterface) {
    const now = new Date();
    const password = await bcrypt.hash('Admin@1234', 12);
    const userPassword = await bcrypt.hash('User@1234', 12);

    // ── Users ────────────────────────────────────────────────────
    await queryInterface.bulkInsert('users', [
      {
        id: adminId, username: 'admin', email: 'admin@chatapp.com',
        password, full_name: 'System Admin', role: 'ADMIN', status: 'ACTIVE',
        email_verified: true, is_online: false,
        created_at: now, updated_at: now,
      },
      {
        id: user1Id, username: 'arulpatron', email: 'arul@chatapp.com',
        password: userPassword, full_name: 'Arul Kumar', role: 'USER', status: 'ACTIVE',
        bio: 'Backend Developer @ Efficient Works', email_verified: true, is_online: false,
        created_at: now, updated_at: now,
      },
      {
        id: user2Id, username: 'alice_dev', email: 'alice@chatapp.com',
        password: userPassword, full_name: 'Alice Johnson', role: 'USER', status: 'ACTIVE',
        bio: 'Full Stack Developer', email_verified: true, is_online: false,
        created_at: now, updated_at: now,
      },
      {
        id: user3Id, username: 'bob_smith', email: 'bob@chatapp.com',
        password: userPassword, full_name: 'Bob Smith', role: 'MODERATOR', status: 'ACTIVE',
        bio: 'DevOps Engineer', email_verified: true, is_online: false,
        created_at: now, updated_at: now,
      },
    ]);

    // ── Direct Chat (user1 ↔ user2) ──────────────────────────────
    await queryInterface.bulkInsert('chats', [
      { id: chatId, type: 'ONE_TO_ONE', last_message_at: now, created_at: now, updated_at: now },
    ]);

    await queryInterface.bulkInsert('chat_members', [
      { id: uuidv4(), chat_id: chatId, user_id: user1Id, created_at: now, updated_at: now },
      { id: uuidv4(), chat_id: chatId, user_id: user2Id, created_at: now, updated_at: now },
    ]);

    // ── Group ────────────────────────────────────────────────────
    await queryInterface.bulkInsert('groups', [
      {
        id: groupId, name: 'Dev Team', description: 'Development team discussion',
        created_by: adminId, max_members: 256, is_public: false,
        invite_link: 'devteam2024xyz', created_at: now, updated_at: now,
      },
    ]);

    await queryInterface.bulkInsert('group_members', [
      { id: uuidv4(), group_id: groupId, user_id: adminId,  role: 'SUPER_ADMIN', joined_at: now, created_at: now, updated_at: now },
      { id: uuidv4(), group_id: groupId, user_id: user1Id,  role: 'ADMIN',       joined_at: now, created_at: now, updated_at: now },
      { id: uuidv4(), group_id: groupId, user_id: user2Id,  role: 'MEMBER',      joined_at: now, created_at: now, updated_at: now },
      { id: uuidv4(), group_id: groupId, user_id: user3Id,  role: 'MEMBER',      joined_at: now, created_at: now, updated_at: now },
    ]);

    // ── Sample Messages ──────────────────────────────────────────
    await queryInterface.bulkInsert('messages', [
      {
        id: msg1Id, sender_id: user1Id, chat_id: chatId,
        type: 'TEXT', content: 'Hey Alice! How are you? 👋',
        is_deleted: false, created_at: now, updated_at: now,
      },
      {
        id: msg2Id, sender_id: user2Id, chat_id: chatId,
        type: 'TEXT', content: "Hey Arul! I'm doing great, thanks! Working on the new feature.",
        is_deleted: false, created_at: new Date(now.getTime() + 30000), updated_at: now,
      },
    ]);

    await queryInterface.bulkInsert('message_statuses', [
      { id: uuidv4(), message_id: msg1Id, recipient_id: user2Id, status: 'READ', delivered_at: now, read_at: now, created_at: now, updated_at: now },
      { id: uuidv4(), message_id: msg2Id, recipient_id: user1Id, status: 'DELIVERED', delivered_at: now, created_at: now, updated_at: now },
    ]);

    // ── Welcome Notifications ────────────────────────────────────
    await queryInterface.bulkInsert('notifications', [
      {
        id: uuidv4(), recipient_id: user1Id, type: 'SYSTEM',
        title: 'Welcome to ChatApp! 🎉',
        body: 'Your account is ready. Start chatting now.',
        is_read: false, created_at: now, updated_at: now,
      },
      {
        id: uuidv4(), recipient_id: user2Id, type: 'SYSTEM',
        title: 'Welcome to ChatApp! 🎉',
        body: 'Your account is ready. Start chatting now.',
        is_read: false, created_at: now, updated_at: now,
      },
    ]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('notifications', null, {});
    await queryInterface.bulkDelete('message_statuses', null, {});
    await queryInterface.bulkDelete('messages', null, {});
    await queryInterface.bulkDelete('group_members', null, {});
    await queryInterface.bulkDelete('groups', null, {});
    await queryInterface.bulkDelete('chat_members', null, {});
    await queryInterface.bulkDelete('chats', null, {});
    await queryInterface.bulkDelete('users', null, {});
  },
};
