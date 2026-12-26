const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const config = require('../../config/config');
const { buildCommissionStaffModal } = require('../../utils/commissionReviewUi');

module.exports = {
  requiredRole: 'staff',
  data: new SlashCommandBuilder()
    .setName('commissionreview')
    .setDescription('Start a commission review prompt for a customer')
    .setDefaultMemberPermissions(0),

  async execute(interaction) {
    const isStaff =
      interaction.member.roles.cache.has(config.ROLES.SN_ADMIN) ||
      interaction.member.roles.cache.has(config.ROLES.SN_MANAGEMENT);

    if (!isStaff) {
      return interaction.reply({ content: 'Unauthorized.', flags: [MessageFlags.Ephemeral] });
    }

    await interaction.showModal(buildCommissionStaffModal());
  }
};
