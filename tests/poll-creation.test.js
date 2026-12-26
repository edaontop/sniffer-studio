const test = require('node:test');
const assert = require('node:assert/strict');

const { buildPollPingPrompt } = require('../src/utils/pollCreation');

test('poll ping prompt includes a role select menu and skip button', () => {
  const payload = buildPollPingPrompt('draft-123');
  const json = payload.components.map((row) => row.toJSON());

  assert.match(payload.content, /Pick a role/i);
  assert.equal(json.length, 2);
  assert.equal(json[0].components[0].type, 6);
  assert.equal(json[0].components[0].custom_id, 'poll_ping_select_draft-123');
  assert.equal(json[1].components[0].custom_id, 'poll_ping_skip_draft-123');
  assert.match(JSON.stringify(json), /Skip/i);
});
