const { Events } = require('discord.js');
const config = require('../config/config');
const ticketUtil = require('../utils/tickets');

let lastJoinedMember = null;
let lastJoinTimestamp = 0;

module.exports = {
  name: Events.MessageCreate,
  async execute(message, client) {
    if (message.author.bot || !message.guild) return;

    const now = Date.now();

    const ticket = ticketUtil.getTicket(message.channel.id);
    if (ticket && message.author.id !== ticket.user_id) {
      const member = message.guild.members.cache.get(message.author.id);
      if (member) {
        const staffRoles = [config.ROLES.SN_TEAM, config.ROLES.SN_MANAGEMENT, config.ROLES.SN_ADMIN];
        const isStaff = staffRoles.some((roleId) => member.roles.cache.has(roleId));
        if (isStaff && ticketUtil.recordFirstResponse(message.channel.id)) {
          await ticketUtil.updateAllTicketPanels(client).catch(() => {});
        }
      }
    }
  },

  setLastJoined(member) {
    lastJoinedMember = member;
    lastJoinTimestamp = Date.now();
  }
};
