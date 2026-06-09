const { Group, GroupMember, User, Message } = require('../../../database/models');
const { Op } = require('sequelize');
const ApiError = require('../../../utils/ApiError');
const { getPagination, generateToken, buildFileUrl } = require('../../../utils/helpers');
const config = require('../../../config');

class GroupService {
  async createGroup(creatorId, { name, description, memberIds = [], isPublic = false }) {
    const group = await Group.create({
      name,
      description: description || null,
      created_by: creatorId,
      is_public: isPublic,
      invite_link: generateToken(16),
    });

    // Add creator as SUPER_ADMIN
    const members = [{ group_id: group.id, user_id: creatorId, role: 'SUPER_ADMIN' }];

    // Add initial members (unique, not creator)
    const uniqueMembers = [...new Set(memberIds)].filter((id) => id !== creatorId);
    for (const uid of uniqueMembers) {
      const user = await User.findByPk(uid);
      if (user) members.push({ group_id: group.id, user_id: uid, role: 'MEMBER' });
    }

    await GroupMember.bulkCreate(members);
    return this.getGroupById(group.id, creatorId);
  }

  async getGroupById(groupId, userId) {
    const member = await GroupMember.findOne({ where: { group_id: groupId, user_id: userId } });
    if (!member) throw ApiError.forbidden('You are not a member of this group');

    return Group.findByPk(groupId, {
      include: [
        { model: User, as: 'Creator', attributes: ['id', 'username', 'full_name', 'avatar'] },
        {
          model: User,
          as: 'Members',
          attributes: ['id', 'username', 'full_name', 'avatar', 'is_online', 'last_seen'],
          through: { attributes: ['role', 'joined_at', 'is_muted'] },
        },
      ],
    });
  }

  async getUserGroups(userId) {
    const memberships = await GroupMember.findAll({
      where: { user_id: userId },
      include: [
        {
          model: Group,
          include: [{ model: User, as: 'Creator', attributes: ['id', 'full_name'] }],
        },
      ],
    });
    return memberships.map((m) => ({ ...m.Group.toJSON(), my_role: m.role }));
  }

  async updateGroup(groupId, userId, data) {
    await this._requireAdmin(groupId, userId);
    await Group.update(data, { where: { id: groupId } });
    return this.getGroupById(groupId, userId);
  }

  async updateGroupAvatar(groupId, userId, filePath) {
    await this._requireAdmin(groupId, userId);
    const url = buildFileUrl(config.appUrl, filePath);
    await Group.update({ avatar: url }, { where: { id: groupId } });
    return this.getGroupById(groupId, userId);
  }

  async addMembers(groupId, requesterId, userIds) {
    await this._requireAdmin(groupId, requesterId);
    const group = await Group.findByPk(groupId);
    const currentCount = await GroupMember.count({ where: { group_id: groupId } });

    if (currentCount + userIds.length > group.max_members) {
      throw ApiError.badRequest(`Cannot exceed maximum group size of ${group.max_members}`);
    }

    const added = [];
    for (const uid of userIds) {
      const user = await User.findByPk(uid);
      if (!user) continue;

      const existing = await GroupMember.findOne({ where: { group_id: groupId, user_id: uid } });
      if (existing) continue;

      await GroupMember.create({ group_id: groupId, user_id: uid, role: 'MEMBER' });
      added.push(uid);
    }

    return added;
  }

  async removeMember(groupId, requesterId, targetUserId) {
    await this._requireAdmin(groupId, requesterId);

    const targetMember = await GroupMember.findOne({ where: { group_id: groupId, user_id: targetUserId } });
    if (!targetMember) throw ApiError.notFound('Member not found in group');
    if (targetMember.role === 'SUPER_ADMIN') throw ApiError.forbidden('Cannot remove the group creator');

    await targetMember.destroy();
  }

  async leaveGroup(groupId, userId) {
    const member = await GroupMember.findOne({ where: { group_id: groupId, user_id: userId } });
    if (!member) throw ApiError.notFound('You are not in this group');

    if (member.role === 'SUPER_ADMIN') {
      // Transfer ownership to next admin or oldest member
      const nextAdmin = await GroupMember.findOne({
        where: { group_id: groupId, user_id: { [Op.ne]: userId }, role: 'ADMIN' },
        order: [['joined_at', 'ASC']],
      });

      if (nextAdmin) {
        await nextAdmin.update({ role: 'SUPER_ADMIN' });
      } else {
        const nextMember = await GroupMember.findOne({
          where: { group_id: groupId, user_id: { [Op.ne]: userId } },
          order: [['joined_at', 'ASC']],
        });
        if (nextMember) {
          await nextMember.update({ role: 'SUPER_ADMIN' });
        } else {
          // Last member — delete group
          await Group.destroy({ where: { id: groupId } });
          return { groupDeleted: true };
        }
      }
    }

    await member.destroy();
    return { groupDeleted: false };
  }

  async assignAdmin(groupId, requesterId, targetUserId) {
    await this._requireSuperAdmin(groupId, requesterId);
    const targetMember = await GroupMember.findOne({ where: { group_id: groupId, user_id: targetUserId } });
    if (!targetMember) throw ApiError.notFound('Member not found');
    await targetMember.update({ role: 'ADMIN' });
  }

  async generateNewInviteLink(groupId, userId) {
    await this._requireAdmin(groupId, userId);
    const inviteLink = generateToken(16);
    await Group.update({ invite_link: inviteLink }, { where: { id: groupId } });
    return inviteLink;
  }

  async joinByInviteLink(inviteLink, userId) {
    const group = await Group.findOne({ where: { invite_link: inviteLink } });
    if (!group) throw ApiError.notFound('Invalid invite link');

    const existing = await GroupMember.findOne({ where: { group_id: group.id, user_id: userId } });
    if (existing) throw ApiError.conflict('Already a member of this group');

    const count = await GroupMember.count({ where: { group_id: group.id } });
    if (count >= group.max_members) throw ApiError.badRequest('Group is full');

    await GroupMember.create({ group_id: group.id, user_id: userId, role: 'MEMBER' });
    return this.getGroupById(group.id, userId);
  }

  // ── Private ─────────────────────────────────────────────────────

  async _requireAdmin(groupId, userId) {
    const member = await GroupMember.findOne({ where: { group_id: groupId, user_id: userId } });
    if (!member) throw ApiError.forbidden('You are not a member of this group');
    if (!['ADMIN', 'SUPER_ADMIN'].includes(member.role)) throw ApiError.forbidden('Admin access required');
  }

  async _requireSuperAdmin(groupId, userId) {
    const member = await GroupMember.findOne({ where: { group_id: groupId, user_id: userId } });
    if (!member || member.role !== 'SUPER_ADMIN') throw ApiError.forbidden('Only the group owner can perform this action');
  }
}

module.exports = new GroupService();
