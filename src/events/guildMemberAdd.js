const { Events, EmbedBuilder } = require('discord.js');
const config = require('../config/config');
const embeds = require('../config/embeds');
const { formatEmbed } = require('../utils/embedFormatter');
const messageCreate = require('./messageCreate');
const { buildWelcomeWaveRow } = require('../utils/welcomeUi');

module.exports = {
  name: Events.GuildMemberAdd,
  async execute(member) {
    messageCreate.setLastJoined(member);

    const memberRoleId = config.ROLES.MEMBER;
    if (memberRoleId) {
      await member.roles.add(memberRoleId).catch(() => {});
    }

    const welcomeChannel = member.guild.channels.cache.get(config.CHANNELS.WELCOME);
    if (!welcomeChannel) return;

    const embed = formatEmbed(embeds.WELCOME, {
      member: member.toString(),
      avatarUrl: member.user.displayAvatarURL({ extension: 'png', size: 256 }),
      memberCount: member.guild.memberCount,
    });

    welcomeChannel.send({ embeds: [embed], components: [buildWelcomeWaveRow(0)] });

    const logChannel = member.guild.channels.cache.get(config.CHANNELS.LOGS);
    if (logChannel) {
      const logEmbed = new EmbedBuilder()
        .setTitle("Member Joined")
        .setThumbnail(member.user.displayAvatarURL())
        .setColor('#55FF55')
        .addFields(
          { name: "User", value: `${member.user.tag} (${member.id})`, inline: true },
          { name: "Account Created", value: `<t:${Math.floor(member.user.createdTimestamp / 1000)}:R>`, inline: true }
        )
        .setTimestamp();
      await logChannel.send({ embeds: [logEmbed] });
    }
  },
};
