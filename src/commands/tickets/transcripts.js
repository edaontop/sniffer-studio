const { SlashCommandBuilder, MessageFlags, EmbedBuilder } = require('discord.js');
const db = require('../../database/db');

module.exports = {
  requiredRole: 'staff',
  data: new SlashCommandBuilder()
    .setName('transcripts')
    .setDescription('View all past tickets for a user')
    .setDefaultMemberPermissions(0)
    .addUserOption(opt => opt.setName('user').setDescription('User to check').setRequired(true)),

  async execute(interaction) {
    const user = interaction.options.getUser('user');
    const tickets = db.prepare('SELECT * FROM tickets WHERE user_id = ? ORDER BY created_at DESC LIMIT 10').all(user.id);

    if (tickets.length === 0) {
      return interaction.reply({ content: "No ticket history found for this user.", flags: [MessageFlags.Ephemeral] });
    }

    const embed = new EmbedBuilder()
      .setTitle(`Ticket History: ${user.tag}`)
      .setColor('#55FF55')
      .setDescription(tickets.map(t => {
        return `**Type:** ${t.type} | **Status:** ${t.status}\n**Date:** <t:${Math.floor(t.created_at / 1000)}:F>`;
      }).join('\n\n'))
      .setFooter({ text: 'Note: Transcripts are stored in the logs channel.' });

    await interaction.reply({ embeds: [embed], flags: [MessageFlags.Ephemeral] });
  },
};
