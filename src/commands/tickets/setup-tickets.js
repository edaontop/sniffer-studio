const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');
const { buildTicketPanelPayload } = require('../../utils/ticketUi');
const { getTotalTicketsCount, getAverageResponseTimeMs, formatDuration, setTicketPanel } = require('../../utils/tickets');

module.exports = {
  requiredRole: 'management',
  data: new SlashCommandBuilder()
    .setName('setup-tickets')
    .setDescription('Post the ticket panel with buttons')
    .setDefaultMemberPermissions(0),
  async execute(interaction) {
    const totalTickets = getTotalTicketsCount();
    const avgResponseTime = formatDuration(getAverageResponseTimeMs());
    const message = await interaction.channel.send(buildTicketPanelPayload({ totalTickets, avgResponseTime }));
    setTicketPanel(interaction.guild.id, interaction.channel.id, message.id);
    await interaction.reply({ content: 'Ticket panel posted successfully!', flags: [MessageFlags.Ephemeral] });
  },
};
