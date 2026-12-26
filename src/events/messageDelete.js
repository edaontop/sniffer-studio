const { Events, EmbedBuilder } = require('discord.js');
const config = require('../config/config');

module.exports = {
  name: Events.MessageDelete,
  async execute(message, client) {
    if (message.author?.bot) return;

    const logChannel = client.channels.cache.get(config.CHANNELS.LOGS);
    if (!logChannel) return;

    const embed = new EmbedBuilder()
      .setTitle("Message Deleted")
      .setColor('#FF5555')
      .setAuthor({ name: message.author?.tag || "Unknown User", iconURL: message.author?.displayAvatarURL() })
      .addFields(
        { name: "Channel", value: message.channel.toString(), inline: true },
        { name: "User", value: message.author?.toString() || "Unknown", inline: true },
        { name: "Content", value: message.content || "*No content (likely embed or media)*", inline: false }
      )
      .setTimestamp();

    await logChannel.send({ embeds: [embed] });
  },
};
