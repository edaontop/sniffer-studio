const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const config = require('../../config/config');
const {
  normalizePollOptions,
  parsePollDuration
} = require('../../utils/pollUi');
const { buildPollPingPrompt, createPollDraft } = require('../../utils/pollCreation');
const { concludePoll, getPollByMessageId } = require('../../utils/pollScheduler');

module.exports = {
  requiredRole: 'staff',
  data: new SlashCommandBuilder()
    .setName('poll')
    .setDescription('Manage polls')
    .setDefaultMemberPermissions(0)
    .addSubcommand((sub) =>
      sub
        .setName('create')
        .setDescription('Create a poll')
        .addStringOption((opt) => opt.setName('question').setDescription('Question').setRequired(true))
        .addStringOption((opt) => opt.setName('duration').setDescription('Duration like 1m, 1h, or 1d').setRequired(true))
        .addStringOption((opt) => opt.setName('option1').setDescription('Option 1').setRequired(true))
        .addStringOption((opt) => opt.setName('option2').setDescription('Option 2').setRequired(true))
        .addStringOption((opt) => opt.setName('option3').setDescription('Option 3').setRequired(false))
        .addStringOption((opt) => opt.setName('option4').setDescription('Option 4').setRequired(false))
    )
    .addSubcommand((sub) =>
      sub
        .setName('end')
        .setDescription('End a poll')
        .addStringOption((opt) => opt.setName('message_id').setDescription('Message ID').setRequired(true))
    ),

  async execute(interaction, client) {
    const isStaff = interaction.member.roles.cache.has(config.ROLES.SN_ADMIN);
    if (!isStaff) return interaction.reply({ content: 'Unauthorized.', flags: [MessageFlags.Ephemeral] });

    const subcommand = interaction.options.getSubcommand();

    if (subcommand === 'create') {
      const question = interaction.options.getString('question');
      const durationInput = interaction.options.getString('duration');
      const durationMs = parsePollDuration(durationInput);

      if (!durationMs) {
        return interaction.reply({
          content: 'Invalid duration format. Use values like 1m, 1h, or 1d.',
          flags: [MessageFlags.Ephemeral]
        });
      }

      const options = normalizePollOptions([
        interaction.options.getString('option1'),
        interaction.options.getString('option2'),
        interaction.options.getString('option3'),
        interaction.options.getString('option4')
      ]);

      if (options.length < 2) {
        return interaction.reply({
          content: 'A poll needs at least two options.',
          flags: [MessageFlags.Ephemeral]
        });
      }

      await interaction.deferReply({ flags: [MessageFlags.Ephemeral] });
      const endAt = Date.now() + durationMs;
      const draftId = createPollDraft({
        channelId: interaction.channel.id,
        userId: interaction.user.id,
        question,
        endAt,
        options
      });

      const prompt = buildPollPingPrompt(draftId);
      await interaction.editReply({
        content: prompt.content,
        components: prompt.components
      });
    } else if (subcommand === 'end') {
      const messageId = interaction.options.getString('message_id');
      const poll = getPollByMessageId(messageId);

      if (!poll) {
        return interaction.reply({ content: 'Poll not found.', flags: [MessageFlags.Ephemeral] });
      }

      if (Number(poll.ended) === 1) {
        return interaction.reply({ content: 'Poll already ended.', flags: [MessageFlags.Ephemeral] });
      }

      const ended = await concludePoll(client ?? interaction.client, messageId);
      if (!ended) {
        return interaction.reply({ content: 'Could not end that poll.', flags: [MessageFlags.Ephemeral] });
      }

      await interaction.reply({ content: 'Poll ended.', flags: [MessageFlags.Ephemeral] });
    }
  }
};
