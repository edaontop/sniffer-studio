const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const ticketUtil = require('../../utils/tickets');
const { buildTicketMemberAddedEmbed } = require('../../utils/ticketActions');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('add')
    .setDescription('Add a user to the ticket')
    .addUserOption((opt) => opt.setName('user').setDescription('User to add').setRequired(true)),

  async execute(interaction) {
    const ticket = ticketUtil.getTicket(interaction.channelId);
    if (!ticket) return interaction.reply({ content: 'Not a ticket channel.', flags: [MessageFlags.Ephemeral] });

    const user = interaction.options.getUser('user');
    await interaction.channel.permissionOverwrites.edit(user.id, {
      ViewChannel: true,
      SendMessages: true,
      ReadMessageHistory: true
    });

    await interaction.reply({ embeds: [buildTicketMemberAddedEmbed(user)] });
  }
};
