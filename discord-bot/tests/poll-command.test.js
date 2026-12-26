const test = require('node:test');
const assert = require('node:assert/strict');
const { ComponentType } = require('discord.js');

const pollCommand = require('../src/commands/polls/poll');

test('poll create command does not expose a hidden role option', () => {
  const commandJson = pollCommand.data.toJSON();
  const createSubcommand = commandJson.options.find((option) => option.name === 'create');

  assert.ok(createSubcommand, 'create subcommand should exist');

  const pingRoleOption = createSubcommand.options.find((option) => option.name === 'ping_role');
  assert.equal(pingRoleOption, undefined);
});

test('poll create command defers and shows a role picker prompt', async () => {
  const calls = [];
  const originalSetTimeout = global.setTimeout;
  global.setTimeout = () => 1;

  const interaction = {
    member: {
      roles: {
        cache: {
          has: () => true
        }
      }
    },
    options: {
      getSubcommand: () => 'create',
      getString: (name) =>
        ({
          question: 'Should we add more plugins?',
          duration: '1m',
          option1: 'Yes',
          option2: 'No',
          option3: null,
          option4: null
        })[name] ?? null,
      getRole: () => null
    },
    channel: {
      async send() {
        calls.push('send');
        return {
          id: 'poll-message-1',
          async edit() {
            calls.push('message.edit');
          },
          async startThread() {
            calls.push('startThread');
            return { id: 'thread-1' };
          }
        };
      }
    },
    user: { id: 'user-1', tag: 'User#0001' },
    guild: {
      id: 'guild-1'
    },
    async deferReply() {
      calls.push('deferReply');
    },
    async editReply() {
      calls.push('editReply');
    },
    async reply() {
      calls.push('reply');
    }
  };

  try {
    await pollCommand.execute(interaction, { client: {} });
  } finally {
    global.setTimeout = originalSetTimeout;
  }

  assert.equal(calls[0], 'deferReply');
  assert.ok(calls.includes('editReply'));
  assert.ok(!calls.includes('reply'));
  assert.ok(!calls.includes('send'));
});
