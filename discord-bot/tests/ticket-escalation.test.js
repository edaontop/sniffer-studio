const test = require('node:test');
const assert = require('node:assert/strict');

const db = require('../src/database/db');
const config = require('../src/config/config');
const ticketUtil = require('../src/utils/tickets');

test('escalateTicket fails cleanly when the management category is missing', async () => {
  const channelId = `test-channel-${Date.now()}`;
  const originalManagementCategory = config.CHANNELS.TICKET_CATEGORIES.MANAGEMENT;

  db.prepare('DELETE FROM tickets WHERE channel_id = ?').run(channelId);
  db.prepare(
    'INSERT INTO tickets (channel_id, user_id, type, status, created_at, inquiry) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(channelId, '100000000000000025', 'SUPPORT', 'OPEN', Date.now(), JSON.stringify({}));

  const calls = [];
  const channel = {
    id: channelId,
    guild: {
      channels: {
        async fetch() {
          return null;
        }
      }
    },
    setParent: async () => {
      calls.push('setParent');
    },
    permissionOverwrites: {
      edit: async () => {
        calls.push('edit');
      }
    }
  };

  config.CHANNELS.TICKET_CATEGORIES.MANAGEMENT = 'missing-category-id';

  try {
    const result = await ticketUtil.escalateTicket(channel);
    assert.equal(result, false);
    assert.deepEqual(calls, []);
  } finally {
    config.CHANNELS.TICKET_CATEGORIES.MANAGEMENT = originalManagementCategory;
    db.prepare('DELETE FROM tickets WHERE channel_id = ?').run(channelId);
  }
});
