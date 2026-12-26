const { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } = require('discord.js');
const config = require('../config/config');
const reviewContent = require('../config/reviewContent');
const { formatReviewRating } = require('./reviewUi');
const db = require('../database/db');

const REVIEW_FOOTER_ICON_URL =
  process.env.LOGO_URL || 'https://example.com/logo.png';

function cleanReviewText(value, fallback = 'Not specified.') {
  const text = String(value ?? '').trim();
  return text || fallback;
}

function buildPluginPublicReviewEmbed({
  reviewerId,
  reviewerAvatarUrl,
  pluginName,
  pluginRoleId,
  rating,
  text
}) {
  const embed = new EmbedBuilder()
    .setDescription(
      '### 🐾 Plugin Review\nA plugin has been reviewed. Feel free to view the details below.'
    )
    .addFields(
      {
        name: 'Customer',
        value: reviewerId ? `<@${reviewerId}>` : 'Unknown',
        inline: true
      },
      {
        name: 'Plugin',
        value: pluginRoleId ? `<@&${pluginRoleId}>` : pluginName || 'Unknown',
        inline: true
      },
      {
        name: 'Plugin Rating',
        value: formatReviewRating(rating) || 'N/A',
        inline: true
      },
      {
        name: 'Written Review',
        value: `\`${cleanReviewText(text)}\``,
        inline: false
      }
    )
    .setColor(0x1ec70f)
    .setFooter({
      text: 'SN Management',
      iconURL: REVIEW_FOOTER_ICON_URL
    });

  if (reviewerAvatarUrl) {
    embed.setThumbnail(reviewerAvatarUrl);
  }

  return embed;
}

function buildPluginReviewButtonRow(reviewId, pluginName) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`review_plugin_info_${reviewId}`)
      .setLabel('Plugin Info')
      .setStyle(ButtonStyle.Success),
    new ButtonBuilder()
      .setCustomId(`review_plugin_order_${reviewId}`)
      .setLabel('Order')
      .setStyle(ButtonStyle.Success)
  );
}

function buildCommissionPublicReviewEmbed({
  customerId,
  customerAvatarUrl,
  serviceName,
  serviceRoleId,
  rating,
  text
}) {
  const embed = new EmbedBuilder()
    .setDescription(
      '### 🐾 Commission Review\nA commission has been completed by our team. Feel free to view the details below.'
    )
    .addFields(
      {
        name: 'Customer',
        value: customerId ? `<@${customerId}>` : 'Unknown',
        inline: true
      },
      {
        name: 'Service',
        value: serviceRoleId ? `<@&${serviceRoleId}>` : serviceName || 'Unknown',
        inline: true
      },
      {
        name: 'Commission Rating',
        value: formatReviewRating(rating) || 'N/A',
        inline: true
      },
      {
        name: 'Written Review',
        value: `\`${cleanReviewText(text)}\``,
        inline: false
      }
    )
    .setColor(0x1ec70f)
    .setFooter({
      text: 'SN Management',
      iconURL: REVIEW_FOOTER_ICON_URL
    });

  if (customerAvatarUrl) {
    embed.setThumbnail(customerAvatarUrl);
  }

  return embed;
}

function buildCommissionReviewButtonRow(reviewId) {
  const contactUrl =
    reviewContent.COMMISSION.ORDER_URL ||
    (process.env.GUILD_ID && config.CHANNELS.CONTACT_US
      ? `https://discord.com/channels/${process.env.GUILD_ID}/${config.CHANNELS.CONTACT_US}`
      : config.LINKS.TOS);

  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`commission_review_portfolio_${reviewId}`)
      .setLabel('Portfolio')
      .setStyle(ButtonStyle.Success),
    new ButtonBuilder()
      .setLabel('Order')
      .setStyle(ButtonStyle.Link)
      .setURL(contactUrl)
  );
}

function getPluginReviewCount(pluginName) {
  if (!pluginName) return 0;
  const row = db.prepare("SELECT COUNT(*) as count FROM reviews WHERE plugin = ? AND kind = 'PLUGIN'").get(pluginName);
  return row?.count ?? 0;
}

function getPluginOrderCount(pluginName) {
  if (!pluginName) return 0;
  const row = db.prepare('SELECT COUNT(*) as count FROM plugin_orders WHERE plugin = ?').get(pluginName);
  return row?.count ?? 0;
}

function buildPluginReviewFollowupEmbed(pluginName, kind) {
  const pluginKey = String(pluginName ?? '').trim().toUpperCase();
  const configEntry = reviewContent.PLUGINS[pluginKey]?.[kind];

  if (configEntry) {
    const entry = JSON.parse(JSON.stringify(configEntry));
    if (Array.isArray(entry.fields)) {
      for (const field of entry.fields) {
        if (field.name === 'Total Reviews') {
          field.value = String(getPluginReviewCount(pluginName));
        } else if (field.name === 'Total Orders') {
          field.value = String(getPluginOrderCount(pluginName));
        }
      }
    }
    return EmbedBuilder.from(entry);
  }

  return new EmbedBuilder()
    .setTitle(kind === 'order' ? `${pluginName} Order` : `${pluginName} Plugin Info`)
    .setDescription('This review follow-up has not been configured yet.')
    .setColor('#ecdd29')
    .setFooter({
      text: 'SN Management',
      iconURL: REVIEW_FOOTER_ICON_URL
    });
}

function buildCommissionPortfolioFollowupEmbed() {
  return new EmbedBuilder()
    .setDescription("View our portfolio using the link below.\n> **[Website](https://www.portfolio.snifferstudio.net/)**")
    .setColor("#1ec70f")
    .setFooter({
      text: "SN Management",
      iconURL: REVIEW_FOOTER_ICON_URL
    });
}

module.exports = {
  buildCommissionPortfolioFollowupEmbed,
  buildCommissionPublicReviewEmbed,
  buildCommissionReviewButtonRow,
  buildPluginPublicReviewEmbed,
  buildPluginReviewButtonRow,
  buildPluginReviewFollowupEmbed
};
