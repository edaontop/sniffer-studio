const {
  LabelBuilder,
  ModalBuilder,
  StringSelectMenuBuilder,
  TextInputBuilder,
  TextInputStyle
} = require('discord.js');
const config = require('../config/config');
const db = require('../database/db');

const FULL_STAR_EMOJI = '⭐';
const HALF_STAR_EMOJI = '✨';
const STAR = '\u2b50';

function collectOwnedPlugins(member) {
  if (!member?.roles?.cache?.has) return [];

  return Object.entries(config.ROLES.PLUGINS)
    .filter(([, roleId]) => member.roles.cache.has(roleId))
    .map(([pluginName]) => pluginName);
}

function getReviewedPlugins(userId) {
  const rows = db.prepare('SELECT plugin FROM reviews WHERE kind = ? AND author_id = ?')
    .all('PLUGIN', String(userId));
  return new Set(rows.map((row) => row.plugin));
}

function normalizePluginNames(ownedPlugins = []) {
  return [...new Set(ownedPlugins.map((plugin) => String(plugin).trim()).filter(Boolean))];
}

function buildRatingSelectOptions() {
  const fullStar = { name: '⭐' };
  const halfStar = { name: '✨' };

  return [
    { label: STAR, value: '1', emoji: fullStar },
    { label: `${STAR} and a half`, value: '1.5', emoji: halfStar },
    { label: `${STAR}${STAR}`, value: '2', emoji: fullStar },
    { label: `${STAR}${STAR} and a half`, value: '2.5', emoji: halfStar },
    { label: `${STAR}${STAR}${STAR}`, value: '3', emoji: fullStar },
    { label: `${STAR}${STAR}${STAR} and a half`, value: '3.5', emoji: halfStar },
    { label: `${STAR}${STAR}${STAR}${STAR}`, value: '4', emoji: fullStar },
    { label: `${STAR}${STAR}${STAR}${STAR} and a half`, value: '4.5', emoji: halfStar },
    { label: `${STAR}${STAR}${STAR}${STAR}${STAR}`, value: '5', emoji: fullStar }
  ];
}

function parseReviewRating(rawValue) {
  const value = String(rawValue ?? '').trim().replace(',', '.');
  if (!value) return null;

  const rating = Number(value);
  if (!Number.isFinite(rating) || rating < 1 || rating > 5) return null;
  if (!Number.isInteger(rating * 2)) return null;

  return rating;
}

function formatReviewRating(rating) {
  const value = Number(rating);
  if (!Number.isFinite(value) || value < 1 || value > 5) {
    return '';
  }

  const wholeStars = Math.floor(value);
  const halfStar = value % 1 >= 0.5 ? HALF_STAR_EMOJI : '';
  return `${FULL_STAR_EMOJI.repeat(wholeStars)}${halfStar}`;
}

function buildPluginReviewModal(ownedPlugins, userId) {
  const plugins = normalizePluginNames(ownedPlugins);
  const reviewedPlugins = userId ? getReviewedPlugins(userId) : new Set();
  const availablePlugins = plugins.filter((plugin) => !reviewedPlugins.has(plugin));
  const modal = new ModalBuilder().setCustomId('modal_review_submit').setTitle('Submit a Review');

  const pluginSelect = new StringSelectMenuBuilder()
    .setCustomId('review_plugin')
    .setPlaceholder('Select the plugin you want to review')
    .setRequired(true)
    .setMinValues(1)
    .setMaxValues(1)
    .addOptions(availablePlugins.map((plugin) => ({ label: plugin, value: plugin })));

  const pluginLabel = new LabelBuilder()
    .setLabel('Plugin')
    .setDescription('Choose the plugin you are reviewing.')
    .setStringSelectMenuComponent(pluginSelect);

  const ratingInput = new TextInputBuilder()
    .setCustomId('review_rating')
    .setPlaceholder('Example: 4,5 or 5')
    .setRequired(true)
    .setMaxLength(3)
    .setStyle(TextInputStyle.Short);

  const ratingLabel = new LabelBuilder()
    .setLabel('Rating')
    .setDescription('Type a rating like 4,5 or 5.')
    .setTextInputComponent(ratingInput);

  const reviewInput = new TextInputBuilder()
    .setCustomId('review_text')
    .setPlaceholder('Tell us what you thought about the plugin (optional)')
    .setStyle(TextInputStyle.Paragraph)
    .setRequired(false);

  const reviewLabel = new LabelBuilder()
    .setLabel('Review')
    .setDescription('Optional. Share anything you want about the plugin.')
    .setTextInputComponent(reviewInput);

  modal.addLabelComponents(pluginLabel, ratingLabel, reviewLabel);
  return modal;
}

function parsePluginReviewSubmission(interaction, ownedPlugins) {
  const plugins = new Set(normalizePluginNames(ownedPlugins));
  const selectedPlugin = interaction.fields.getStringSelectValues('review_plugin')?.[0];
  if (!selectedPlugin) {
    return { ok: false, message: 'Please select a plugin to review.' };
  }

  if (!plugins.has(selectedPlugin)) {
    return { ok: false, message: `You don't own **${selectedPlugin}**.` };
  }

  const rating = parseReviewRating(interaction.fields.getTextInputValue('review_rating'));
  if (!rating) {
    return {
      ok: false,
      message: 'Type a rating like 4,5 or 5.'
    };
  }

  const text = String(interaction.fields.getTextInputValue('review_text') ?? '').trim();

  return {
    ok: true,
    review: {
      plugin: selectedPlugin,
      rating,
      text: text || null
    }
  };
}

module.exports = {
  buildPluginReviewModal,
  buildRatingSelectOptions,
  collectOwnedPlugins,
  formatReviewRating,
  getReviewedPlugins,
  normalizePluginNames,
  parsePluginReviewSubmission,
  parseReviewRating
};
