const test = require('node:test');
const assert = require('node:assert/strict');

const {
  buildPluginPublicReviewEmbed,
  buildPluginReviewButtonRow,
  buildCommissionPublicReviewEmbed,
  buildCommissionReviewButtonRow
} = require('../src/utils/reviewEmbeds');
const {
  buildCommissionReviewPromptEmbed,
  buildCommissionReviewPromptRow
} = require('../src/utils/commissionReviewUi');

test('plugin public review embed includes rating, plugin mention, and reviewer avatar', () => {
  const embed = buildPluginPublicReviewEmbed({
    reviewerId: '100000000000000025',
    reviewerAvatarUrl: 'https://example.com/avatar.png',
    pluginName: 'EXPLOITSNIFFER',
    pluginRoleId: '100000000000000026',
    rating: 4.5,
    text: 'Plugin was really good.'
  }).toJSON();

  assert.equal(embed.title, undefined);
  assert.match(JSON.stringify(embed), /<@100000000000000025>/);
  assert.match(JSON.stringify(embed), /<@&100000000000000026>/);
  assert.match(
    JSON.stringify(embed),
    /⭐⭐⭐⭐✨/
  );
  assert.match(JSON.stringify(embed), /A plugin has been reviewed\. Feel free to view the details below\./);
  assert.match(JSON.stringify(embed), /`Plugin was really good\.`/);
  assert.equal(embed.thumbnail.url, 'https://example.com/avatar.png');
});

test('plugin public review buttons open plugin info and order followups', () => {
  const row = buildPluginReviewButtonRow('review-1', 'EXPLOITSNIFFER').toJSON();

  assert.match(JSON.stringify(row), /review_plugin_info_review-1/);
  assert.match(JSON.stringify(row), /review_plugin_order_review-1/);
  assert.match(JSON.stringify(row), /Plugin Info/);
  assert.match(JSON.stringify(row), /Order/);
  assert.match(JSON.stringify(row), /"style":3/);
});

test('commission review prompt embed includes the customer and service', () => {
  const embed = buildCommissionReviewPromptEmbed({
    customerId: '100000000000000025',
    customerAvatarUrl: 'https://example.com/avatar.png',
    serviceName: 'Minecraft Plugin Development',
    serviceRoleId: '100000000000000027',
    avatarUrl: 'https://example.com/avatar.png'
  }).toJSON();

  assert.equal(embed.title, 'Review Us!');
  assert.match(JSON.stringify(embed), /<@100000000000000025>/);
  assert.match(JSON.stringify(embed), /<@&100000000000000027>/);
  assert.equal(embed.thumbnail.url, 'https://example.com/avatar.png');
});

test('commission review prompt button row opens the customer review modal', () => {
  const row = buildCommissionReviewPromptRow('prompt-1').toJSON();

  assert.match(JSON.stringify(row), /commission_review_open_prompt-1/);
  assert.match(JSON.stringify(row), /Leave Review/);
});

test('commission public review embed includes rating, service, and customer avatar', () => {
  const embed = buildCommissionPublicReviewEmbed({
    customerId: '100000000000000025',
    customerAvatarUrl: 'https://example.com/avatar.png',
    serviceName: 'Discord Bot Development',
    serviceRoleId: '100000000000000027',
    rating: 4.5,
    text: 'Commission was really good.'
  }).toJSON();

  assert.equal(embed.title, undefined);
  assert.match(JSON.stringify(embed), /<@100000000000000025>/);
  assert.match(JSON.stringify(embed), /<@&100000000000000027>/);
  assert.match(
    JSON.stringify(embed),
    /⭐⭐⭐⭐✨/
  );
  assert.match(JSON.stringify(embed), /A commission has been completed by our team\. Feel free to view the details below\./);
  assert.match(JSON.stringify(embed), /`Commission was really good\.`/);
  assert.equal(embed.thumbnail.url, 'https://example.com/avatar.png');
});

test('commission review buttons show portfolio and order actions', () => {
  const row = buildCommissionReviewButtonRow('review-1').toJSON();

  assert.match(JSON.stringify(row), /Portfolio/);
  assert.match(JSON.stringify(row), /Order/);
  assert.match(JSON.stringify(row), /"style":3/);
  assert.match(JSON.stringify(row), /"style":5/);
});
