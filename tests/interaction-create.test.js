const test = require('node:test');
const assert = require('node:assert/strict');

const interactionHandler = require('../src/events/interactionCreate');

test('interaction handler ignores unknown interaction errors while reporting command failures', async () => {
  const interaction = {
    commandName: 'poll',
    replied: false,
    deferred: false,
    isChatInputCommand: () => true,
    async reply() {
      const error = new Error('Unknown interaction');
      error.code = 10062;
      throw error;
    }
  };

  const client = {
    commands: new Map([
      [
        'poll',
        {
          async execute() {
            throw new Error('command failed');
          }
        }
      ]
    ])
  };

  await assert.doesNotReject(() => interactionHandler.execute(interaction, client));
});
