const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const ticketUtil = require('../../utils/tickets');
const { buildTicketMemberRemovedEmbed } = require('../../utils/ticketActions');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('remove')
    .setDescription('Remove a user from the ticket')
    .addUserOption((opt) => opt.setName('user').setDescription('User to remove').setRequired(true)),

  async execute(interaction) {
    const ticket = ticketUtil.getTicket(interaction.channelId);
    if (!ticket) return interaction.reply({ content: 'Not a ticket channel.', flags: [MessageFlags.Ephemeral] });

    const user = interaction.options.getUser('user');
    await interaction.channel.permissionOverwrites.delete(user.id);

    await interaction.reply({ embeds: [buildTicketMemberRemovedEmbed(user)] });
  }
};
