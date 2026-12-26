const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

const WELCOME_WAVE_CUSTOM_ID = 'welcome_wave';

function buildWelcomeWaveRow(count = 0) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(WELCOME_WAVE_CUSTOM_ID)
      .setEmoji('👋')
      .setLabel(`Wave (${count})`)
      .setStyle(ButtonStyle.Success)
  );
}

function getWaveCountFromMessage(message) {
  const components = message?.components ?? [];
  for (const row of components) {
    const button = row.components?.find?.((component) => component.customId === WELCOME_WAVE_CUSTOM_ID);
    const label = button?.label ?? button?.data?.label ?? '';
    const match = String(label).match(/\((\d+)\)/);
    if (match) return Number(match[1]);
  }

  return 0;
}

module.exports = {
  WELCOME_WAVE_CUSTOM_ID,
  buildWelcomeWaveRow,
  getWaveCountFromMessage
};
