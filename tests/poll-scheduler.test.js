const test = require('node:test');
const assert = require('node:assert/strict');

const db = require('../src/database/db');
const { concludePoll } = require('../src/utils/pollScheduler');

test('poll conclusion reopens an archived discussion thread before locking it again', async () => {
  const messageId = `poll-thread-order-${Date.now()}`;
  db.prepare(
    'INSERT INTO polls (message_id, channel_id, question, options, host_id, ended, end_time, thread_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(
    messageId,
    'channel-1',
    'Should we add more plugins?',
    JSON.stringify(['Yes', 'No']),
    'host-1',
    0,
    Date.now() + 60_000,
    'thread-1'
  );

  const calls = [];
  const thread = {
    id: 'thread-1',
    isThread: () => true,
    archived: true,
    async setLocked(value) {
      calls.push(['lock', value]);
      if (value && this.archived) {
        throw new Error('Thread is archived');
      }
    },
    async setArchived(value) {
      calls.push(['archive', value]);
      this.archived = value;
    }
  };

  const client = {
    channels: {
      async fetch(channelId) {
        if (channelId === 'thread-1') {
          return thread;
        }
        return {
          messages: {
            async fetch(fetchedMessageId) {
              if (fetchedMessageId !== messageId) return null;
              return {
                async edit() {}
              };
            }
          }
        };
      }
    }
  };

  const originalError = console.error;
  const errors = [];
  console.error = (...args) => {
    errors.push(args);
  };

  try {
    const result = await concludePoll(client, messageId);

    assert.equal(result, true);
    assert.deepEqual(calls, [
      ['archive', false],
      ['lock', true],
      ['archive', true]
    ]);
    assert.equal(errors.length, 0);
  } finally {
    console.error = originalError;
    db.prepare('DELETE FROM polls WHERE message_id = ?').run(messageId);
    db.prepare('DELETE FROM poll_votes WHERE poll_id = ?').run(messageId);
  }
});
