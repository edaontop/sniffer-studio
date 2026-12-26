const { Events, EmbedBuilder } = require('discord.js');
const config = require('../config/config');

module.exports = {
  name: Events.MessageUpdate,
  async execute(oldMessage, newMessage, client) {
    if (oldMessage.author?.bot || oldMessage.content === newMessage.content) return;

    const logChannel = client.channels.cache.get(config.CHANNELS.LOGS);
    if (!logChannel) return;

    const embed = new EmbedBuilder()
      .setTitle("Message Edited")
      .setColor('#FFAA00')
      .setAuthor({ name: newMessage.author.tag, iconURL: newMessage.author.displayAvatarURL() })
      .addFields(
        { name: "Channel", value: newMessage.channel.toString(), inline: true },
        { name: "User", value: newMessage.author.toString(), inline: true },
        { name: "Before", value: oldMessage.content || "*No content*", inline: false },
        { name: "After", value: newMessage.content || "*No content*", inline: false }
      )
      .setTimestamp();

    await logChannel.send({ embeds: [embed] });
  },
};
