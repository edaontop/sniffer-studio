const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const config = require('../../config/config');
const db = require('../../database/db');
const {
  buildSuggestionButtonRow,
  buildSuggestionEmbed,
  buildSuggestionThreadName
} = require('../../utils/suggestionUi');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('suggest')
    .setDescription('Submit a suggestion')
    .addStringOption(opt => opt.setName('suggestion').setDescription('Your suggestion').setRequired(true).setMaxLength(400)),

  async execute(interaction) {
    const suggestionText = interaction.options.getString('suggestion');
    const suggestionChannel = interaction.guild.channels.cache.get(config.CHANNELS.SUGGESTIONS);

    if (!suggestionChannel) return interaction.reply({ content: "Suggestion channel not configured.", flags: [MessageFlags.Ephemeral] });

    const avatarUrl = interaction.user.displayAvatarURL({ extension: 'png', size: 256 });
    const message = await suggestionChannel.send({
      embeds: [
        buildSuggestionEmbed({
          status: 'pending',
          content: suggestionText,
          avatarUrl,
          upvotes: 0,
          downvotes: 0
        })
      ],
      components: [buildSuggestionButtonRow()]
    });

    let thread = null;
    try {
      thread = await message.startThread({
        name: buildSuggestionThreadName(),
        autoArchiveDuration: 1440,
        reason: 'Suggestion discussion thread'
      });
    } catch (error) {
      console.error('Failed to create suggestion discussion thread:', error);
    }

    db.prepare(
      `
      INSERT INTO suggestions (
        message_id,
        user_id,
        user_tag,
        user_avatar_url,
        content,
        status,
        thread_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `
    ).run(
      message.id,
      interaction.user.id,
      interaction.user.tag,
      avatarUrl,
      suggestionText,
      'PENDING',
      thread?.id ?? null
    );

    await interaction.reply({
      content: thread
        ? 'Your suggestion has been submitted!'
        : 'Your suggestion has been submitted, but I could not create the discussion thread.',
      flags: [MessageFlags.Ephemeral]
    });
  },
};
