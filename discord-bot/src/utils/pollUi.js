const { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } = require('discord.js');

const POLL_FOOTER_ICON_URL =
  process.env.LOGO_URL || 'https://example.com/logo.png';

const POLL_COLORS = {
  pending: '#dacc2a',
  concluded: '#1ec70f'
};

function cleanText(value, fallback = '') {
  return String(value ?? '')
    .trim()
    .replace(/`/g, "'")
    .replace(/\s+/g, ' ') || fallback;
}

function normalizePollOptions(options = []) {
  return options
    .map((option) => cleanText(option))
    .filter(Boolean)
    .slice(0, 4);
}

function parsePollDuration(input) {
  const match = String(input ?? '').trim().match(/^(\d+)([smhd])$/i);
  if (!match) return null;

  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();

  if (!Number.isFinite(amount) || amount <= 0) return null;
  if (unit === 's') return amount * 1000;
  if (unit === 'm') return amount * 60_000;
  if (unit === 'h') return amount * 3_600_000;
  if (unit === 'd') return amount * 86_400_000;
  return null;
}

function formatPollEndTimestamp(endAt) {
  const timestamp = Number(endAt);
  if (!Number.isFinite(timestamp)) return 'Unknown';
  return `<t:${Math.floor(timestamp / 1000)}:f>`;
}

function calculatePollSummary(results = []) {
  const totalVotes = results.reduce((sum, result) => sum + Math.max(0, Number(result.count) || 0), 0);
  const counts = results.map((result) => Math.max(0, Number(result.count) || 0));
  const highest = counts.length > 0 ? Math.max(...counts) : 0;
  const winnerIndices =
    highest > 0 ? counts.map((count, index) => (count === highest ? index : -1)).filter((index) => index >= 0) : [];
  const winnerIndex = winnerIndices.length === 1 ? winnerIndices[0] : null;

  return { totalVotes, winnerIndex };
}

function formatPollResults(results = [], { concluded = false } = {}) {
  const { totalVotes, winnerIndex } = calculatePollSummary(results);

  return results
    .map((result, index) => {
      const label = cleanText(result.label, 'Option');
      const count = Math.max(0, Number(result.count) || 0);
      const percentage = totalVotes > 0 ? ((count / totalVotes) * 100).toFixed(2) : '0.00';
      const line = `${label} (${percentage}%)`;

      if (concluded && winnerIndex === index) {
        return `**${line} — Winner**`;
      }

      return line;
    })
    .join('\n');
}

function buildPollEmbed({ state = 'pending', question, endAt, results = [] }) {
  const normalizedState = state === 'concluded' ? 'concluded' : 'pending';
  const embed = new EmbedBuilder()
    .setTitle(normalizedState === 'concluded' ? 'Concluded Poll' : 'Pending Poll')
    .setDescription(`\`${cleanText(question, 'Poll')}\``)
    .setColor(POLL_COLORS[normalizedState])
    .addFields(
      {
        name: 'Ending Date',
        value: formatPollEndTimestamp(endAt),
        inline: false
      },
      {
        name: 'Result',
        value: formatPollResults(results, { concluded: normalizedState === 'concluded' }) || 'No votes yet.',
        inline: false
      }
    )
    .setFooter({
      text: 'SN Management',
      iconURL: POLL_FOOTER_ICON_URL
    });

  return embed;
}

function buildPollButtonRow({ messageId = 'poll', options = [], disabled = false, winnerIndex = null }) {
  const normalizedOptions = normalizePollOptions(options);
  const row = new ActionRowBuilder();

  normalizedOptions.forEach((option, index) => {
    const isWinner = disabled && winnerIndex === index;
    row.addComponents(
      new ButtonBuilder()
        .setCustomId(`poll_vote_${messageId}_${index}`)
        .setLabel(option.slice(0, 80))
        .setStyle(isWinner ? ButtonStyle.Success : ButtonStyle.Secondary)
        .setDisabled(Boolean(disabled))
    );
  });

  return row;
}

function buildPollThreadName() {
  return 'Poll Discussion';
}

function buildPollAnnouncementContent(roleId) {
  const normalizedRoleId = String(roleId ?? '').trim();
  return normalizedRoleId ? `<@&${normalizedRoleId}>` : null;
}

module.exports = {
  buildPollButtonRow,
  buildPollAnnouncementContent,
  buildPollEmbed,
  buildPollThreadName,
  calculatePollSummary,
  formatPollEndTimestamp,
  formatPollResults,
  normalizePollOptions,
  parsePollDuration
};
