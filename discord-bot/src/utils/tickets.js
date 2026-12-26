const db = require('../database/db');
const { EmbedBuilder, ChannelType, PermissionFlagsBits, AttachmentBuilder } = require('discord.js');
const config = require('../config/config');
const { renderTicketTranscriptHtml } = require('./ticketTranscript');
const {
  buildTicketChannelName,
  buildTicketPanelPayload,
  cleanFieldValue,
  getTicketTypeDefinition,
  normalizeTicketType
} = require('./ticketUi');

function getTotalTicketsCount() {
  return db.prepare('SELECT COUNT(*) as count FROM tickets').get().count;
}

function getAverageResponseTimeMs() {
  const row = db.prepare(
    'SELECT AVG(first_response_at - created_at) as avg_ms FROM tickets WHERE first_response_at IS NOT NULL'
  ).get();
  return row?.avg_ms ?? 0;
}

function formatDuration(ms) {
  if (!ms || ms <= 0) return 'No data';
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 0) return `${days}d ${hours % 24}h`;
  if (hours > 0) return `${hours}h ${minutes % 60}m`;
  if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
  return `${seconds}s`;
}

function recordFirstResponse(channelId) {
  const ticket = db.prepare('SELECT * FROM tickets WHERE channel_id = ?').get(channelId);
  if (!ticket || ticket.first_response_at) return false;
  db.prepare('UPDATE tickets SET first_response_at = ? WHERE channel_id = ?').run(Date.now(), channelId);
  return true;
}

function getTicketPanels() {
  return db.prepare('SELECT * FROM ticket_panels').all();
}

function setTicketPanel(guildId, channelId, messageId) {
  db.prepare(
    'INSERT INTO ticket_panels (guild_id, channel_id, message_id) VALUES (?, ?, ?) ON CONFLICT(guild_id) DO UPDATE SET channel_id = excluded.channel_id, message_id = excluded.message_id'
  ).run(guildId, channelId, messageId);
}

async function updateAllTicketPanels(client) {
  const panels = getTicketPanels();
  const totalTickets = getTotalTicketsCount();
  const avgResponseTime = formatDuration(getAverageResponseTimeMs());
  const payload = buildTicketPanelPayload({ totalTickets, avgResponseTime });

  for (const panel of panels) {
    try {
      const channel = await client.channels.fetch(panel.channel_id).catch(() => null);
      if (!channel) continue;
      const message = await channel.messages.fetch(panel.message_id).catch(() => null);
      if (!message) continue;
      await message.edit(payload);
    } catch (error) {
      console.error('Failed to update ticket panel:', error);
    }
  }
}

module.exports = {
  async createTicket(guild, user, type, inquiryData) {
    const normalizedType = normalizeTicketType(type);
    const definition = getTicketTypeDefinition(normalizedType);

    if (!definition) {
      throw new Error(`Unsupported ticket type: ${type}`);
    }

    const categoryId = config.CHANNELS.TICKET_CATEGORIES[definition.categoryKey];
    if (!categoryId) {
      throw new Error(`Missing category ID for ticket type: ${definition.categoryKey}`);
    }

    const channelName = buildTicketChannelName(normalizedType, user);

    const channel = await guild.channels.create({
      name: channelName,
      type: ChannelType.GuildText,
      parent: categoryId,
      permissionOverwrites: [
        { id: guild.id, deny: [PermissionFlagsBits.ViewChannel] },
        {
          id: user.id,
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.ReadMessageHistory
          ]
        },
        {
          id: config.ROLES.SN_TEAM,
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.ReadMessageHistory
          ]
        }
      ]
    });

    const result = db.prepare(
      `
      INSERT INTO tickets (channel_id, user_id, type, status, created_at, inquiry)
      VALUES (?, ?, ?, ?, ?, ?)
    `
    ).run(channel.id, user.id, normalizedType.toUpperCase(), 'OPEN', Date.now(), JSON.stringify(inquiryData));

    return {
      channel,
      ticketNumber: Number(result.lastInsertRowid)
    };
  },

  getTicket(channelId) {
    const ticket = db.prepare('SELECT * FROM tickets WHERE channel_id = ?').get(channelId);
    if (ticket && ticket.inquiry) {
      ticket.inquiry = JSON.parse(ticket.inquiry);
    }
    return ticket;
  },

  closeTicket(channelId) {
    db.prepare('UPDATE tickets SET status = ?, closed_at = ? WHERE channel_id = ?').run('CLOSED', Date.now(), channelId);
  },

  async saveTranscript(channel, options = {}) {
    const messages = await channel.messages.fetch({ limit: 100 });
    const ticket = this.getTicket(channel.id);
    const definition = ticket ? getTicketTypeDefinition(ticket.type) : null;
    const creatorMember = ticket?.user_id ? channel.guild?.members.cache.get(ticket.user_id) : null;
    const transcript = renderTicketTranscriptHtml({
      guildName: channel.guild?.name ?? 'Unknown Guild',
      guildIconUrl: channel.guild?.iconURL?.({ extension: 'png', size: 128 }) ?? '',
      channelName: channel.name,
      ticketType: definition?.displayName ?? String(ticket?.type || 'Unknown').replace(/_/g, ' '),
      ticketCreator: creatorMember?.displayName || creatorMember?.user?.tag || ticket?.user_id || 'Unknown',
      ticketCreatedAt: ticket?.created_at ?? null,
      closedAt: new Date(),
      closedBy: options.closedBy ?? channel.client?.user?.tag ?? 'Unknown',
      closedByAvatarUrl: options.closedByAvatarUrl ?? '',
      closeReason: options.closeReason ?? 'Ticket was closed.',
      messages: Array.from(messages.values())
    });

    return Buffer.from(transcript, 'utf-8');
  },

  async logTicketAction(client, ticket, channel, closer, reason = 'No reason provided') {
    const logChannel = client.channels.cache.get(config.CHANNELS.LOGS);
    if (!logChannel) return;

    const closedByDisplayName = closer?.displayName || closer?.globalName || closer?.username || closer?.tag || 'Unknown';
    const closedByAvatarUrl =
      typeof closer?.displayAvatarURL === 'function'
        ? closer.displayAvatarURL({ extension: 'png', size: 128 })
        : '';

    const transcript = await this.saveTranscript(channel, {
      closedBy: closedByDisplayName,
      closedByAvatarUrl,
      closeReason: reason
    });
    const attachment = new AttachmentBuilder(transcript, { name: `transcript-${channel.name}.html` });
    const definition = getTicketTypeDefinition(ticket.type);
    const displayType = definition?.displayName ?? String(ticket.type || 'Unknown').replace(/_/g, ' ');

    const embed = new EmbedBuilder()
      .setTitle(`Ticket Log - ${displayType}`)
      .setColor('#FFAA00')
      .addFields(
        { name: 'User', value: `<@${ticket.user_id}> (${ticket.user_id})`, inline: true },
        { name: 'Type', value: displayType.toUpperCase(), inline: true },
        { name: 'Opened At', value: `<t:${Math.floor(ticket.created_at / 1000)}:F>`, inline: false },
        { name: 'Closed By', value: closedByDisplayName, inline: true },
        { name: 'Reason', value: cleanFieldValue(reason, 'No reason provided.'), inline: true }
      )
      .setTimestamp();

    await logChannel.send({ embeds: [embed], files: [attachment] });
  },

  async closeTicketChannel(client, channel, closer, reason = 'No reason provided.', options = {}) {
    const delayMs = Number.isFinite(options.delayMs) ? options.delayMs : 5000;
    const ticket = this.getTicket(channel.id);
    if (!ticket) return false;

    await this.logTicketAction(client, ticket, channel, closer, reason);
    this.closeTicket(channel.id);
    if (options.noticeText) {
      await channel.send(options.noticeText);
    }
    setTimeout(() => channel.delete().catch(() => {}), delayMs);
    await updateAllTicketPanels(client).catch(() => {});
    return true;
  },

  async escalateTicket(channel) {
    const ticket = this.getTicket(channel.id);
    if (!ticket) return false;

    const managementCategoryId = config.CHANNELS.TICKET_CATEGORIES.MANAGEMENT;
    if (!managementCategoryId) return false;

    const managementCategory = channel.guild?.channels?.fetch
      ? await channel.guild.channels.fetch(managementCategoryId).catch(() => null)
      : null;
    if (!managementCategory || managementCategory.type !== ChannelType.GuildCategory) {
      return false;
    }

    await channel.setParent(managementCategory.id, { lockPermissions: false });
    await channel.permissionOverwrites.edit(config.ROLES.SN_TEAM, { ViewChannel: false });
    await channel.permissionOverwrites.edit(config.ROLES.SN_MANAGEMENT, { ViewChannel: true });

    db.prepare('UPDATE tickets SET type = ? WHERE channel_id = ?').run('MANAGEMENT', channel.id);
    return true;
  },

  getTotalTicketsCount,
  getAverageResponseTimeMs,
  formatDuration,
  recordFirstResponse,
  getTicketPanels,
  setTicketPanel,
  updateAllTicketPanels
};
