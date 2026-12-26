const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const ticketUtil = require('../../utils/tickets');
const { buildTicketClosedEmbed } = require('../../utils/ticketActions');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('close')
    .setDescription('Immediately close and delete the ticket')
    .addStringOption((opt) => opt.setName('reason').setDescription('Reason for closing')),

  async execute(interaction, client) {
    const ticket = ticketUtil.getTicket(interaction.channelId);
    if (!ticket) return interaction.reply({ content: 'This is not a ticket channel.', flags: [MessageFlags.Ephemeral] });

    const reason = interaction.options.getString('reason') || 'No reason provided.';
    await interaction.reply({ embeds: [buildTicketClosedEmbed(interaction.user)] });
    await ticketUtil.closeTicketChannel(client, interaction.channel, interaction.user, reason);
  }
};
