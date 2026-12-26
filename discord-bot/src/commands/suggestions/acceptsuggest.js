const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const db = require('../../database/db');
const config = require('../../config/config');
const { buildSuggestionButtonRow, buildSuggestionEmbed } = require('../../utils/suggestionUi');

module.exports = {
  requiredRole: 'staff',
  data: new SlashCommandBuilder()
    .setName('acceptsuggest')
    .setDescription('Accept a suggestion (Staff Only)')
    .setDefaultMemberPermissions(0)
    .addStringOption(opt => opt.setName('message_id').setDescription('The ID of the suggestion message').setRequired(true))
    .addStringOption(opt => opt.setName('reason').setDescription('Optional reason')),

  async execute(interaction, client) {
    const isStaff = interaction.member.roles.cache.has(config.ROLES.SN_ADMIN) || interaction.member.roles.cache.has(config.ROLES.SN_MANAGEMENT);
    if (!isStaff) return interaction.reply({ content: "Unauthorized.", flags: [MessageFlags.Ephemeral] });

    const messageId = interaction.options.getString('message_id');
    const reason = interaction.options.getString('reason') || "No reason provided.";
    const channel = interaction.guild.channels.cache.get(config.CHANNELS.SUGGESTIONS);

    if (!channel) return interaction.reply({ content: "Suggestion channel not found.", flags: [MessageFlags.Ephemeral] });

    try {
      const suggestion = db.prepare('SELECT * FROM suggestions WHERE message_id = ?').get(messageId);
      if (!suggestion) {
        return interaction.reply({ content: 'Suggestion not found.', flags: [MessageFlags.Ephemeral] });
      }

      if (suggestion.status !== 'PENDING') {
        return interaction.reply({
          content: `This suggestion is already ${suggestion.status.toLowerCase()}.`,
          flags: [MessageFlags.Ephemeral]
        });
      }

      const message = await channel.messages.fetch(messageId);
      const upvotes = db
        .prepare('SELECT COUNT(*) as count FROM suggestion_votes WHERE suggestion_id = ? AND vote_type = ?')
        .get(messageId, 'upvote').count;
      const downvotes = db
        .prepare('SELECT COUNT(*) as count FROM suggestion_votes WHERE suggestion_id = ? AND vote_type = ?')
        .get(messageId, 'downvote').count;

      const avatarUser = suggestion.user_avatar_url
        ? null
        : await client.users.fetch(suggestion.user_id).catch(() => null);
      const avatarUrl = suggestion.user_avatar_url || avatarUser?.displayAvatarURL({ extension: 'png', size: 256 }) || null;

      await message.edit({
        embeds: [
          buildSuggestionEmbed({
            status: 'accepted',
            content: suggestion.content,
            avatarUrl,
            upvotes,
            downvotes,
            reason
          })
        ],
        components: [buildSuggestionButtonRow({ upvotes, downvotes, disabled: true })]
      });

      db.prepare(
        `
        UPDATE suggestions
        SET status = ?, moderation_reason = ?, moderated_by = ?, moderated_at = ?
        WHERE message_id = ?
      `
      ).run('ACCEPTED', reason, interaction.user.id, Date.now(), messageId);

      const thread = suggestion.thread_id ? await client.channels.fetch(suggestion.thread_id).catch(() => null) : null;
      if (thread?.isThread?.()) {
        await thread.setArchived(true, 'Suggestion accepted.').catch(() => {});
        await thread.setLocked(true, 'Suggestion accepted.').catch(() => {});
      }

      await interaction.reply({ content: 'Suggestion accepted.', flags: [MessageFlags.Ephemeral] });
    } catch (error) {
      await interaction.reply({ content: `Failed: ${error.message}`, flags: [MessageFlags.Ephemeral] });
    }
  },
};
