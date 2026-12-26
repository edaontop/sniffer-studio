const test = require('node:test');
const assert = require('node:assert/strict');

const {
  parsePollDuration,
  formatPollResults,
  buildPollEmbed,
  buildPollButtonRow,
  buildPollThreadName,
  buildPollAnnouncementContent
} = require('../src/utils/pollUi');

test('poll duration parser accepts minute hour and day formats', () => {
  assert.equal(parsePollDuration('1m'), 60_000);
  assert.equal(parsePollDuration('1h'), 3_600_000);
  assert.equal(parsePollDuration('1d'), 86_400_000);
});

test('poll results format percentages and winner labels', () => {
  const pending = formatPollResults([
    { label: 'Option 1', count: 4 },
    { label: 'Option 2', count: 2 },
    { label: 'Option 3', count: 1 }
  ]);

  const concluded = formatPollResults(
    [
      { label: 'Option 1', count: 4 },
      { label: 'Option 2', count: 2 },
      { label: 'Option 3', count: 1 }
    ],
    { concluded: true }
  );

  assert.match(pending, /Option 1 \(57\.14%\)/);
  assert.match(pending, /Option 2 \(28\.57%\)/);
  assert.match(concluded, /\*\*Option 1 \(57\.14%\) — Winner\*\*/);
});

test('pending poll embed shows the ending date field and grey buttons', () => {
  const embed = buildPollEmbed({
    state: 'pending',
    question: 'Should we add more plugins?',
    endAt: 1776248280000,
    results: [
      { label: 'Option 1', count: 4 },
      { label: 'Option 2', count: 2 }
    ]
  }).toJSON();
  const row = buildPollButtonRow({
    options: ['Option 1', 'Option 2'],
    disabled: false,
    winnerIndex: null
  }).toJSON();

  assert.match(JSON.stringify(embed), /Pending Poll/);
  assert.match(JSON.stringify(embed), /Ending Date/);
  assert.match(JSON.stringify(embed), /<t:1776248280:f>/);
  assert.match(JSON.stringify(embed), /Result/);
  assert.match(JSON.stringify(row), /"disabled":false/);
});

test('concluded poll embed shows the winner and disables buttons', () => {
  const embed = buildPollEmbed({
    state: 'concluded',
    question: 'Should we add more plugins?',
    endAt: 1776248280000,
    results: [
      { label: 'Option 1', count: 4 },
      { label: 'Option 2', count: 2 }
    ]
  }).toJSON();
  const row = buildPollButtonRow({
    options: ['Option 1', 'Option 2'],
    disabled: true,
    winnerIndex: 0
  }).toJSON();

  assert.match(JSON.stringify(embed), /Concluded Poll/);
  assert.match(JSON.stringify(embed), /Winner/);
  assert.match(JSON.stringify(row), /"disabled":true/);
  assert.match(buildPollThreadName(), /Poll Discussion/);
});

test('poll announcement content pings an optional role', () => {
  assert.equal(buildPollAnnouncementContent('100000000000000024'), '<@&100000000000000024>');
  assert.equal(buildPollAnnouncementContent(null), null);
});
