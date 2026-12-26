const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const ticketUtil = require('../../utils/tickets');
const { buildTicketCloseRequestButtons, buildTicketCloseRequestEmbed } = require('../../utils/ticketActions');
const { closeTimers } = require('../../events/interactionCreate');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('closerequest')
    .setDescription('Schedule auto-close with a countdown')
    .addIntegerOption((opt) =>
      opt.setName('time').setDescription('Time in minutes until close').setRequired(true)
    )
    .addStringOption((opt) => opt.setName('reason').setDescription('Reason for closing')),

  async execute(interaction, client) {
    const ticket = ticketUtil.getTicket(interaction.channelId);
    if (!ticket) return interaction.reply({ content: 'This is not a ticket channel.', flags: [MessageFlags.Ephemeral] });

    const minutes = interaction.options.getInteger('time');
    const reason = interaction.options.getString('reason') || 'Ticket has been resolved.';
    const duration = minutes * 60 * 1000;
    const closeAt = Math.floor((Date.now() + duration) / 1000);

    const embed = buildTicketCloseRequestEmbed({
      requesterId: interaction.user.id,
      closeAt,
      state: 'pending'
    });

    const oldRequest = closeTimers.get(interaction.channelId);
    if (oldRequest?.timer) {
      clearTimeout(oldRequest.timer);
    }
    closeTimers.delete(interaction.channelId);

    await interaction.reply({
      content: `<@${ticket.user_id}>`,
      embeds: [embed],
      components: [buildTicketCloseRequestButtons()]
    });

    const message = await interaction.fetchReply();

    const timer = setTimeout(async () => {
      const currentRequest = closeTimers.get(interaction.channelId);
      if (!currentRequest || currentRequest.messageId !== message.id) {
        return;
      }

      closeTimers.delete(interaction.channelId);

      const requestMessage = await interaction.channel.messages.fetch(message.id).catch(() => null);
      if (requestMessage) {
        await requestMessage
          .edit({
            embeds: [
              buildTicketCloseRequestEmbed({
                requesterId: currentRequest.requesterId,
                closeAt: currentRequest.closeAt,
                state: 'accepted'
              })
            ],
            components: []
          })
          .catch(() => {});
      }

      const refreshedTicket = ticketUtil.getTicket(interaction.channelId);
      if (refreshedTicket && refreshedTicket.status === 'OPEN') {
        await ticketUtil.closeTicketChannel(
          client,
          interaction.channel,
          client.user,
          `Auto-closed after ${minutes}m: ${reason}`
        );
      }
    }, duration);

    closeTimers.set(interaction.channelId, {
      timer,
      messageId: message.id,
      requesterId: interaction.user.id,
      ticketCreatorId: ticket.user_id,
      closeAt,
      reason,
      minutes
    });
  }
};
