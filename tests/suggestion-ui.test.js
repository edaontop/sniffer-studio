const test = require('node:test');
const assert = require('node:assert/strict');

const {
  buildSuggestionButtonRow,
  buildSuggestionEmbed,
  buildSuggestionThreadName,
  formatSuggestionResult
} = require('../src/utils/suggestionUi');

test('suggestion result math formats percentages cleanly', () => {
  assert.equal(formatSuggestionResult(2, 1), 'Upvotes (66.67%) | Downvotes (33.33%)');
  assert.equal(formatSuggestionResult(0, 0), 'Upvotes (0.00%) | Downvotes (0.00%)');
});

test('pending suggestion embeds include the suggester thumbnail and vote result', () => {
  const embed = buildSuggestionEmbed({
    status: 'pending',
    content: 'Add new plugins',
    avatarUrl: 'https://example.com/avatar.png',
    upvotes: 2,
    downvotes: 1
  }).toJSON();

  assert.equal(embed.title, 'Pending Suggestion');
  assert.match(JSON.stringify(embed), /`Add new plugins`/);
  assert.match(JSON.stringify(embed), /Upvotes \(66\.67%\) \| Downvotes \(33\.33%\)/);
  assert.equal(embed.thumbnail.url, 'https://example.com/avatar.png');
  assert.equal(embed.color, parseInt('dacc2a', 16));
});

test('accepted and denied suggestion embeds keep the same message and add a reason', () => {
  const accepted = buildSuggestionEmbed({
    status: 'accepted',
    content: 'Add new plugins',
    avatarUrl: 'https://example.com/avatar.png',
    upvotes: 2,
    downvotes: 1,
    reason: 'This helps the whole community.'
  }).toJSON();
  const denied = buildSuggestionEmbed({
    status: 'denied',
    content: 'Add new plugins',
    avatarUrl: 'https://example.com/avatar.png',
    upvotes: 2,
    downvotes: 1,
    reason: 'Not enough detail.'
  }).toJSON();

  assert.equal(accepted.title, 'Accepted Suggestion');
  assert.equal(denied.title, 'Denied Suggestion');
  assert.match(JSON.stringify(accepted), /Reason of Acceptance/);
  assert.match(JSON.stringify(accepted), /This helps the whole community\./);
  assert.match(JSON.stringify(denied), /Reason of Denial/);
  assert.match(JSON.stringify(denied), /Not enough detail\./);
  assert.equal(accepted.color, parseInt('1ec70f', 16));
  assert.equal(denied.color, parseInt('df2323', 16));
});

test('suggestion buttons can be disabled while keeping their labels', () => {
  const row = buildSuggestionButtonRow({ upvotes: 4, downvotes: 2, disabled: true }).toJSON();

  assert.match(JSON.stringify(row), /Upvote \(4\)/);
  assert.match(JSON.stringify(row), /Downvote \(2\)/);
  assert.match(JSON.stringify(row), /"disabled":true/);
});

test('suggestion thread name stays consistent', () => {
  assert.equal(buildSuggestionThreadName(), 'Suggestion Discussion');
});
