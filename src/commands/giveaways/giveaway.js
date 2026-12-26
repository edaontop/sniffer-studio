const { SlashCommandBuilder, PermissionFlagsBits, ChannelType, MessageFlags } = require('discord.js');
const db = require('../../database/db');
const config = require('../../config/config');
const embeds = require('../../config/embeds');
const { formatEmbed } = require('../../utils/embedFormatter');

const parseDuration = (str) => {
  const match = str.match(/^(\d+)([smhd])$/);
  if (!match) return null;
  const val = parseInt(match[1]);
  const unit = match[2];
  if (unit === 's') return val * 1000;
  if (unit === 'm') return val * 60 * 1000;
  if (unit === 'h') return val * 60 * 60 * 1000;
  if (unit === 'd') return val * 24 * 60 * 60 * 1000;
  return null;
};

module.exports = {
  requiredRole: 'management',
  data: new SlashCommandBuilder()
    .setDefaultMemberPermissions(0)
    .setName('giveaway')
    .setDescription('Manage giveaways')
    .addSubcommand(sub => sub
      .setName('create')
      .setDescription('Start a giveaway')
      .addStringOption(opt => opt.setName('duration').setDescription('Duration (e.g. 10m, 1h)').setRequired(true))
      .addStringOption(opt => opt.setName('prize').setDescription('Prize').setRequired(true))
      .addIntegerOption(opt => opt.setName('winners').setDescription('Number of winners').setRequired(false))
      .addChannelOption(opt => opt.setName('channel').setDescription('Channel').addChannelTypes(ChannelType.GuildText).setRequired(false)))
    .addSubcommand(sub => sub
      .setName('end')
      .setDescription('End a giveaway early')
      .addStringOption(opt => opt.setName('message_id').setDescription('Message ID').setRequired(true)))
    .addSubcommand(sub => sub
      .setName('reroll')
      .setDescription('Reroll a giveaway winner')
      .addStringOption(opt => opt.setName('message_id').setDescription('Message ID').setRequired(true))),

  async execute(interaction) {
    const isStaff = interaction.member.roles.cache.has(config.ROLES.SN_ADMIN);
    if (!isStaff) return interaction.reply({ content: "Unauthorized.", flags: [MessageFlags.Ephemeral] });

    const subcommand = interaction.options.getSubcommand();

    if (subcommand === 'create') {
      const durationStr = interaction.options.getString('duration');
      const prize = interaction.options.getString('prize');
      const winnersCount = interaction.options.getInteger('winners') || 1;
      const channel = interaction.options.getChannel('channel') || interaction.channel;

      const duration = parseDuration(durationStr);
      if (!duration) return interaction.reply({ content: "Invalid duration format. Use 10s, 1m, 1h, 1d.", flags: [MessageFlags.Ephemeral] });

      const endTime = Date.now() + duration;

      const embed = formatEmbed(embeds.GIVEAWAY, {
        prize,
        endTime: `<t:${Math.floor(endTime / 1000)}:R>`,
        host: interaction.user.toString(),
        winnerCount: winnersCount
      });
      embed.setTimestamp(endTime);

      const message = await channel.send({ embeds: [embed] });
      await message.react('🎉');

      db.prepare('INSERT INTO giveaways (message_id, channel_id, prize, end_time, winners_count, host_id) VALUES (?, ?, ?, ?, ?, ?)').run(
        message.id, channel.id, prize, endTime, winnersCount, interaction.user.id
      );

      await interaction.reply({ content: `Giveaway started in ${channel}!`, flags: [MessageFlags.Ephemeral] });
    } else if (subcommand === 'end') {
      const messageId = interaction.options.getString('message_id');
      const giveaway = db.prepare('SELECT * FROM giveaways WHERE message_id = ?').get(messageId);
      
      if (!giveaway) return interaction.reply({ content: "Giveaway not found.", flags: [MessageFlags.Ephemeral] });
      if (giveaway.ended) return interaction.reply({ content: "Giveaway already ended.", flags: [MessageFlags.Ephemeral] });

      const channel = interaction.guild.channels.cache.get(giveaway.channel_id);
      if (!channel) return interaction.reply({ content: "Channel not found.", flags: [MessageFlags.Ephemeral] });

      try {
        const message = await channel.messages.fetch(messageId);
        const reactions = message.reactions.cache.get('🎉');
        
        let winners = [];
        if (reactions) {
          const users = await reactions.users.fetch();
          const eligible = users.filter(u => !u.bot);
          const eligibleArray = Array.from(eligible.values());

          for (let i = 0; i < giveaway.winners_count; i++) {
            if (eligibleArray.length === 0) break;
            const index = Math.floor(Math.random() * eligibleArray.length);
            winners.push(eligibleArray.splice(index, 1)[0]);
          }
        }

        const winnerString = winners.length > 0 ? winners.map(w => w.toString()).join(', ') : "No valid entries";
        
        const endEmbed = formatEmbed(embeds.GIVEAWAY_END, {
            prize: giveaway.prize,
            winners: winnerString,
            endTime: `<t:${Math.floor(Date.now() / 1000)}:R>`
        });

        await message.edit({ embeds: [endEmbed] });
        if (winners.length > 0) {
            await message.reply(`Congratulations ${winnerString}! You won **${giveaway.prize}**!`);
        } else {
            await message.reply(`Giveaway ended with no winners.`);
        }
        
        db.prepare('UPDATE giveaways SET ended = 1 WHERE message_id = ?').run(messageId);
        await interaction.reply({ content: "Giveaway ended.", flags: [MessageFlags.Ephemeral] });

      } catch (e) {
        await interaction.reply({ content: `Error: ${e.message}`, flags: [MessageFlags.Ephemeral] });
      }
    } else if (subcommand === 'reroll') {
      const messageId = interaction.options.getString('message_id');
      const giveaway = db.prepare('SELECT * FROM giveaways WHERE message_id = ?').get(messageId);

      if (!giveaway) return interaction.reply({ content: "Giveaway not found.", flags: [MessageFlags.Ephemeral] });

      const channel = interaction.guild.channels.cache.get(giveaway.channel_id);
      if (!channel) return interaction.reply({ content: "Channel not found.", flags: [MessageFlags.Ephemeral] });

      try {
        const message = await channel.messages.fetch(messageId);
        const reactions = message.reactions.cache.get('🎉');
        
        if (!reactions) return interaction.reply({ content: "No reactions found.", flags: [MessageFlags.Ephemeral] });

        const users = await reactions.users.fetch();
        const eligible = users.filter(u => !u.bot);
        const eligibleArray = Array.from(eligible.values());

        if (eligibleArray.length === 0) return interaction.reply({ content: "No valid entries to reroll.", flags: [MessageFlags.Ephemeral] });

        const winner = eligibleArray[Math.floor(Math.random() * eligibleArray.length)];
        
        await message.reply(`🎉 Reroll! New winner: ${winner.toString()}!`);
        await interaction.reply({ content: "Rerolled.", flags: [MessageFlags.Ephemeral] });

      } catch (e) {
        await interaction.reply({ content: `Error: ${e.message}`, flags: [MessageFlags.Ephemeral] });
      }
    }
  }
};
