'use strict';

const { Sequelize, DataTypes } = require('sequelize');
const config = require('../../config');
const logger = require('../../utils/logger');

const sequelize = new Sequelize(config.db.name, config.db.user, config.db.password, {
  host: config.db.host,
  port: config.db.port,
  dialect: 'mysql',
  logging: config.env === 'development' ? (msg) => logger.debug(msg) : false,
  pool: { max: 10, min: 0, acquire: 30000, idle: 10000 },
  define: { underscored: true, timestamps: true },
});

// ── Import models ────────────────────────────────────────────────
const User          = require('./user.model')(sequelize, DataTypes);
const Chat          = require('./chat.model')(sequelize, DataTypes);
const ChatMember    = require('./chatMember.model')(sequelize, DataTypes);
const Group         = require('./group.model')(sequelize, DataTypes);
const GroupMember   = require('./groupMember.model')(sequelize, DataTypes);
const Message       = require('./message.model')(sequelize, DataTypes);
const MessageStatus = require('./messageStatus.model')(sequelize, DataTypes);
const Notification  = require('./notification.model')(sequelize, DataTypes);
const RefreshToken  = require('./refreshToken.model')(sequelize, DataTypes);
const BlockedUser   = require('./blockedUser.model')(sequelize, DataTypes);

const db = {
  sequelize,
  Sequelize,
  User,
  Chat,
  ChatMember,
  Group,
  GroupMember,
  Message,
  MessageStatus,
  Notification,
  RefreshToken,
  BlockedUser,
};

// ── Associations ─────────────────────────────────────────────────

// User ↔ RefreshToken
User.hasMany(RefreshToken, { foreignKey: 'user_id', onDelete: 'CASCADE' });
RefreshToken.belongsTo(User, { foreignKey: 'user_id' });

// User ↔ BlockedUser
User.hasMany(BlockedUser, { as: 'Blocking', foreignKey: 'blocker_id', onDelete: 'CASCADE' });
User.hasMany(BlockedUser, { as: 'BlockedBy', foreignKey: 'blocked_id', onDelete: 'CASCADE' });
BlockedUser.belongsTo(User, { as: 'Blocker', foreignKey: 'blocker_id' });
BlockedUser.belongsTo(User, { as: 'Blocked', foreignKey: 'blocked_id' });

// Chat ↔ ChatMember ↔ User
Chat.hasMany(ChatMember, { foreignKey: 'chat_id', onDelete: 'CASCADE' });
ChatMember.belongsTo(Chat, { foreignKey: 'chat_id' });
User.hasMany(ChatMember, { foreignKey: 'user_id', onDelete: 'CASCADE' });
ChatMember.belongsTo(User, { foreignKey: 'user_id' });
Chat.belongsToMany(User, { through: ChatMember, foreignKey: 'chat_id', otherKey: 'user_id', as: 'Members' });
User.belongsToMany(Chat, { through: ChatMember, foreignKey: 'user_id', otherKey: 'chat_id', as: 'Chats' });

// Group ↔ GroupMember ↔ User
Group.hasMany(GroupMember, { foreignKey: 'group_id', onDelete: 'CASCADE' });
GroupMember.belongsTo(Group, { foreignKey: 'group_id' });
User.hasMany(GroupMember, { foreignKey: 'user_id', onDelete: 'CASCADE' });
GroupMember.belongsTo(User, { foreignKey: 'user_id' });
Group.belongsToMany(User, { through: GroupMember, foreignKey: 'group_id', otherKey: 'user_id', as: 'Members' });
User.belongsToMany(Group, { through: GroupMember, foreignKey: 'user_id', otherKey: 'group_id', as: 'Groups' });
User.hasMany(Group, { as: 'CreatedGroups', foreignKey: 'created_by' });
Group.belongsTo(User, { as: 'Creator', foreignKey: 'created_by' });

// Message ↔ Chat / Group / User
Message.belongsTo(User, { as: 'Sender', foreignKey: 'sender_id' });
User.hasMany(Message, { foreignKey: 'sender_id', onDelete: 'CASCADE' });
Message.belongsTo(Chat, { foreignKey: 'chat_id' });
Chat.hasMany(Message, { foreignKey: 'chat_id', onDelete: 'CASCADE' });
Message.belongsTo(Group, { foreignKey: 'group_id' });
Group.hasMany(Message, { foreignKey: 'group_id', onDelete: 'CASCADE' });

// Message self-reference (reply to)
Message.belongsTo(Message, { as: 'ReplyTo', foreignKey: 'reply_to_id' });
Message.hasMany(Message, { as: 'Replies', foreignKey: 'reply_to_id' });

// MessageStatus ↔ Message ↔ User
MessageStatus.belongsTo(Message, { foreignKey: 'message_id', onDelete: 'CASCADE' });
Message.hasMany(MessageStatus, { foreignKey: 'message_id', onDelete: 'CASCADE' });
MessageStatus.belongsTo(User, { foreignKey: 'recipient_id' });
User.hasMany(MessageStatus, { foreignKey: 'recipient_id', onDelete: 'CASCADE' });

// Notification ↔ User
Notification.belongsTo(User, { as: 'Recipient', foreignKey: 'recipient_id' });
Notification.belongsTo(User, { as: 'Sender', foreignKey: 'sender_id' });
User.hasMany(Notification, { as: 'Notifications', foreignKey: 'recipient_id', onDelete: 'CASCADE' });

module.exports = db;
