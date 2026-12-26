const { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } = require('discord.js');

const SUGGESTION_FOOTER_ICON_URL =
  process.env.LOGO_URL || 'https://example.com/logo.png';

const SUGGESTION_COLORS = {
  pending: '#dacc2a',
  accepted: '#1ec70f',
  denied: '#df2323'
};

const SUGGESTION_TITLES = {
  pending: 'Pending Suggestion',
  accepted: 'Accepted Suggestion',
  denied: 'Denied Suggestion'
};

function normalizeSuggestionText(value) {
  return String(value ?? '').trim().replace(/\s+/g, ' ');
}

function cleanFieldValue(value, fallback = 'N/A') {
  const text = normalizeSuggestionText(value);
  if (!text) return fallback;
  return text.length > 1024 ? `${text.slice(0, 1021)}...` : text;
}

function formatInlineSuggestion(value, fallback = 'No suggestion provided.') {
  const text = cleanFieldValue(value, fallback);
  return `\`${text.replace(/`/g, "'")}\``;
}

function formatReason(value, fallback = 'No reason provided.') {
  const text = cleanFieldValue(value, fallback);
  const safeText = text.length > 1022 ? `${text.slice(0, 1019)}...` : text;
  return `\`${safeText.replace(/`/g, "'")}\``;
}

function formatSuggestionResult(upvotes = 0, downvotes = 0) {
  const safeUp = Number.isFinite(upvotes) ? upvotes : 0;
  const safeDown = Number.isFinite(downvotes) ? downvotes : 0;
  const total = safeUp + safeDown;

  if (total <= 0) {
    return 'Upvotes (0.00%) | Downvotes (0.00%)';
  }

  const upPercentage = ((safeUp / total) * 100).toFixed(2);
  const downPercentage = ((safeDown / total) * 100).toFixed(2);
  return `Upvotes (${upPercentage}%) | Downvotes (${downPercentage}%)`;
}

function buildSuggestionButtonRow({ upvotes = 0, downvotes = 0, disabled = false } = {}) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('suggest_upvote')
      .setLabel(`Upvote (${upvotes})`)
      .setStyle(ButtonStyle.Success)
      .setDisabled(disabled),
    new ButtonBuilder()
      .setCustomId('suggest_downvote')
      .setLabel(`Downvote (${downvotes})`)
      .setStyle(ButtonStyle.Danger)
      .setDisabled(disabled)
  );
}

function buildSuggestionEmbed({
  status = 'pending',
  content,
  avatarUrl,
  upvotes = 0,
  downvotes = 0,
  reason
}) {
  const normalizedStatus = SUGGESTION_TITLES[status] ? status : 'pending';
  const embed = new EmbedBuilder()
    .setTitle(SUGGESTION_TITLES[normalizedStatus])
    .setDescription(formatInlineSuggestion(content))
    .setColor(SUGGESTION_COLORS[normalizedStatus])
    .setFooter({
      text: 'SN Management',
      iconURL: SUGGESTION_FOOTER_ICON_URL
    });

  if (avatarUrl) {
    embed.setThumbnail(avatarUrl);
  }

  if (normalizedStatus === 'pending') {
    embed.addFields({
      name: 'Result',
      value: formatSuggestionResult(upvotes, downvotes),
      inline: false
    });
    return embed;
  }

  const reasonFieldName = normalizedStatus === 'accepted' ? 'Reason of Acceptance' : 'Reason of Denial';
  embed.addFields(
    {
      name: reasonFieldName,
      value: formatReason(reason),
      inline: false
    },
    {
      name: 'Result',
      value: formatSuggestionResult(upvotes, downvotes),
      inline: false
    }
  );

  return embed;
}

function buildSuggestionThreadName() {
  return 'Suggestion Discussion';
}

module.exports = {
  buildSuggestionButtonRow,
  buildSuggestionEmbed,
  buildSuggestionThreadName,
  cleanFieldValue,
  formatSuggestionResult,
  formatInlineSuggestion,
  formatReason,
  normalizeSuggestionText
};
