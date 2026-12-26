const test = require('node:test');
const assert = require('node:assert/strict');

const { renderTicketTranscriptHtml } = require('../src/utils/ticketTranscript');

test('ticket transcript html renders a discord-like document', () => {
  const html = renderTicketTranscriptHtml({
    guildName: 'Sniffer Studio',
    guildIconUrl: 'https://example.com/guild.png',
    channelName: 'ticket-support',
    ticketType: 'Support',
    ticketId: 11,
    ticketCreatedAt: new Date('2026-04-11T10:00:00.000Z'),
    closedAt: new Date('2026-04-11T10:30:00.000Z'),
    closedBy: 'Staff Member',
    closedByAvatarUrl: 'https://example.com/closer.png',
    closeReason: 'Closed via ticket button.',
    messages: [
      {
        createdAt: new Date('2026-04-11T10:01:00.000Z'),
        author: {
          id: '100000000000000025',
          username: 'vieweda',
          tag: 'vieweda#1234',
          bot: false,
          displayAvatarURL() {
            return 'https://example.com/avatar.png';
          }
        },
        content: 'Hello\nWorld',
        attachments: [{ name: 'file.png', url: 'https://example.com/file.png' }],
        embeds: [
          {
            title: 'Ticket Opened',
            description: 'Welcome',
            color: 0x1ec70f,
            fields: [{ name: 'Status', value: 'Open', inline: true }],
            footer: { text: 'SN Management' }
          }
        ],
        components: [
          {
            components: [
              {
                type: 2,
                style: 4,
                label: 'Close Ticket',
                emoji: { name: '✖️' },
                disabled: false
              }
            ]
          }
        ]
      }
    ]
  });

  assert.match(html, /<!doctype html>/i);
  assert.match(html, /discord-transcript/);
  assert.match(html, /guild\.png/);
  assert.match(html, /Sniffer Studio/);
  assert.match(html, /vieweda/);
  assert.match(html, /Hello<br>World/);
  assert.match(html, /file\.png/);
  assert.match(html, /Ticket Opened/);
  assert.match(html, /SN Management/);
  assert.match(html, /Close Ticket/);
  assert.match(html, /ticket-footer/);
  assert.match(html, /Ticket closed by:/);
  assert.match(html, /Transcript generated at:/);
  assert.match(html, /closer\.png/);
  assert.match(html, /margin:\s*0;/);
});
