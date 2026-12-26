const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const config = require('../../config/config');
const { buildPluginReviewModal, collectOwnedPlugins, getReviewedPlugins } = require('../../utils/reviewUi');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('review')
    .setDescription('Submit a review for one of your plugins'),

  async execute(interaction) {
    if (!interaction.member.roles.cache.has(config.ROLES.CUSTOMER)) {
      return interaction.reply({
        content: 'Only customers can submit reviews.',
        flags: [MessageFlags.Ephemeral]
      });
    }

    const ownedPlugins = collectOwnedPlugins(interaction.member);
    const reviewedPlugins = getReviewedPlugins(interaction.user.id);
    const availablePlugins = ownedPlugins.filter((plugin) => !reviewedPlugins.has(plugin));

    if (availablePlugins.length === 0) {
      return interaction.reply({
        content: "You don't own any plugins, or you've already reviewed all of them.",
        flags: [MessageFlags.Ephemeral]
      });
    }

    await interaction.showModal(buildPluginReviewModal(availablePlugins, interaction.user.id));
  }
};
