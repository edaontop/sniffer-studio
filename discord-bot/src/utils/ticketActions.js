const { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } = require('discord.js');

const SN_FOOTER_ICON_URL =
  process.env.LOGO_URL || 'https://example.com/logo.png';

const CLOSE_REQUEST_COLORS = {
  pending: '#c8b90e',
  accepted: '#1ec70f',
  denied: '#d41616'
};

function cleanUserId(user) {
  return String(user?.id ?? user ?? '').trim();
}

function buildTicketActionEmbed(description, color = '#1ec70f') {
  return new EmbedBuilder().setDescription(description).setColor(color);
}

function buildTicketMemberAddedEmbed(user) {
  return buildTicketActionEmbed(`<@${cleanUserId(user)}> has been added to the ticket.`);
}

function buildTicketMemberRemovedEmbed(user) {
  return buildTicketActionEmbed(`<@${cleanUserId(user)}> has been removed from this ticket.`);
}

function buildTicketEscalatedEmbed(user) {
  return buildTicketActionEmbed(`<@${cleanUserId(user)}> has escalated this ticket to management.`);
}

function buildTicketClosedEmbed(user) {
  return buildTicketActionEmbed(
    `<@${cleanUserId(user)}> has closed this ticket. The channel will be deleted in 5 seconds...`
  );
}

function normalizeCloseRequestCloseAt(closeAt) {
  if (closeAt instanceof Date) {
    return Math.floor(closeAt.getTime() / 1000);
  }

  const parsed = Number(closeAt);
  if (!Number.isFinite(parsed)) {
    throw new Error(`Invalid closeAt value: ${closeAt}`);
  }

  return parsed > 1e12 ? Math.floor(parsed / 1000) : Math.floor(parsed);
}

function buildTicketCloseRequestEmbed({ requesterId, closeAt, state = 'pending' }) {
  const timestamp = normalizeCloseRequestCloseAt(closeAt);
  const color = CLOSE_REQUEST_COLORS[state] ?? CLOSE_REQUEST_COLORS.pending;

  return new EmbedBuilder()
    .setTitle('Ticket Closure Request')
    .setDescription(
      `<@${cleanUserId(requesterId)}> has scheduled a request to close this ticket <t:${timestamp}:R>\n\n> Please use the button "Accept & Close" if you wish to close this ticket. To keep this ticket open, use the button "Deny & Keep Open".\n\nThe ticket closure date is set on <t:${timestamp}:f>.`
    )
    .setColor(color)
    .setFooter({
      text: 'SN Management',
      iconURL: SN_FOOTER_ICON_URL
    });
}

function buildTicketCloseRequestButtons() {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('accept_close')
      .setLabel('Accept & Close')
      .setEmoji({ name: '✅' })
      .setStyle(ButtonStyle.Success),
    new ButtonBuilder()
      .setCustomId('deny_close')
      .setLabel('Deny & Keep Open')
      .setEmoji({ name: '✖️' })
      .setStyle(ButtonStyle.Danger)
  );
}

module.exports = {
  buildTicketActionEmbed,
  buildTicketCloseRequestButtons,
  buildTicketCloseRequestEmbed,
  buildTicketClosedEmbed,
  buildTicketEscalatedEmbed,
  buildTicketMemberAddedEmbed,
  buildTicketMemberRemovedEmbed,
  normalizeCloseRequestCloseAt
};
