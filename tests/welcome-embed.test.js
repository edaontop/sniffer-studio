const test = require('node:test');
const assert = require('node:assert/strict');

const embeds = require('../src/config/embeds');
const { formatEmbed } = require('../src/utils/embedFormatter');
const {
  WELCOME_WAVE_CUSTOM_ID,
  buildWelcomeWaveRow,
  getWaveCountFromMessage
} = require('../src/utils/welcomeUi');

test('welcome embed uses a ping mention, logo emoji, and avatar thumbnail', () => {
  const embed = formatEmbed(embeds.WELCOME, {
    member: '<@100000000000000025>',
    avatarUrl: 'https://example.com/avatar.png'
  }).toJSON();

  assert.equal(embed.title, undefined);
  assert.match(JSON.stringify(embed), /🐾/);
  assert.match(JSON.stringify(embed), /📝/);
  assert.match(JSON.stringify(embed), /<@100000000000000025>/);
  assert.match(JSON.stringify(embed), /100000000000000022/);
  assert.match(JSON.stringify(embed), /100000000000000016/);
  assert.match(JSON.stringify(embed), /🐾/);
  assert.equal(embed.thumbnail.url, 'https://example.com/avatar.png');
});

test('welcome wave row can be incremented from the current button label', () => {
  const row = buildWelcomeWaveRow(3).toJSON();

  assert.match(JSON.stringify(row), /Wave \(3\)/);
  assert.match(JSON.stringify(row), new RegExp(WELCOME_WAVE_CUSTOM_ID));

  assert.equal(
    getWaveCountFromMessage({
      components: [
        {
          components: [
            {
              customId: WELCOME_WAVE_CUSTOM_ID,
              label: 'Wave (3)'
            }
          ]
        }
      ]
    }),
    3
  );
});
