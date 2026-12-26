const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const ticketUtil = require('../../utils/tickets');
const { buildTicketEscalatedEmbed } = require('../../utils/ticketActions');

module.exports = {
  requiredRole: 'management',
  data: new SlashCommandBuilder()
    .setName('switchpanel')
    .setDescription('Escalate the ticket to Management')
    .setDefaultMemberPermissions(0),

  async execute(interaction) {
    const ticket = ticketUtil.getTicket(interaction.channelId);
    if (!ticket) return interaction.reply({ content: 'Not a ticket channel.', flags: [MessageFlags.Ephemeral] });

    await interaction.reply({ content: 'Escalating ticket to Management...', flags: [MessageFlags.Ephemeral] });

    const success = await ticketUtil.escalateTicket(interaction.channel);
    if (success) {
      await interaction.channel.send({ embeds: [buildTicketEscalatedEmbed(interaction.user)] });
    } else {
      await interaction.editReply({ content: 'Escalation failed. Make sure the management category exists in this server.' });
    }
  }
};
