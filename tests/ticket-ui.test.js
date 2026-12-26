const test = require('node:test');
const assert = require('node:assert/strict');
const config = require('../src/config/config');

const {
  TICKET_TYPES,
  buildTicketCloseButtonRow,
  buildTicketCreatedDetailsEmbed,
  buildTicketCreatedEmbeds,
  buildTicketCreatedHeaderEmbed,
  buildTicketModal,
  buildTicketPanelPayload,
  getTicketTypeDefinition,
  normalizeTicketType,
  parseTicketSubmission
} = require('../src/utils/ticketUi');

test('ticket config only exposes support bug report commission and management categories', () => {
  assert.deepEqual(Object.keys(config.CHANNELS.TICKET_CATEGORIES), [
    'SUPPORT',
    'BUG_REPORT',
    'COMMISSION',
    'MANAGEMENT'
  ]);
  assert.equal(config.CHANNELS.TICKET_CATEGORIES.LICENSE, undefined);
});

test('ticket definitions only expose the public ticket types', () => {
  assert.deepEqual(Object.keys(TICKET_TYPES), [
    'support',
    'bug_report',
    'commission'
  ]);
  assert.equal(normalizeTicketType('SUPPORT'), 'support');
  assert.equal(getTicketTypeDefinition('bug_report').buttonLabel, 'Bug Report');
});

test('ticket panel payload uses the provided embed and shows the new buttons', () => {
  const payload = buildTicketPanelPayload();
  const embedJson = payload.embeds[0].toJSON();

  assert.equal(payload.flags, undefined);
  assert.match(JSON.stringify(embedJson), /Ticket Creation/);
  assert.match(JSON.stringify(embedJson), /Welcome to Sniffer Studio support/);
  assert.match(JSON.stringify(embedJson), /contact@snifferstudio\.net/);
  assert.match(JSON.stringify(payload.components[0].toJSON()), /🎫/);
  assert.match(JSON.stringify(payload.components[0].toJSON()), /🐛/);
  assert.match(JSON.stringify(payload.components[0].toJSON()), /💼/);
});

test('ticket close row includes a close ticket button', () => {
  const row = buildTicketCloseButtonRow().toJSON();

  assert.match(JSON.stringify(row), /Close Ticket/);
  assert.match(JSON.stringify(row), /ticket_close/);
  assert.match(JSON.stringify(row), /✖️/);
});

test('ticket modals collect the requested dropdowns and inputs', () => {
  const supportModal = buildTicketModal('support').toJSON();
  const bugModal = buildTicketModal('bug_report').toJSON();
  const commissionModal = buildTicketModal('commission').toJSON();

  assert.match(JSON.stringify(supportModal), /Inquiry Type/);
  assert.match(JSON.stringify(supportModal), /Presale \/ Product Question/);
  assert.match(JSON.stringify(bugModal), /Report Category/);
  assert.match(JSON.stringify(bugModal), /ExploitSniffer/);
  assert.match(JSON.stringify(bugModal), /Optional\. Pick the plugin involved/);
  assert.match(JSON.stringify(bugModal), /"required":false/);
  assert.match(JSON.stringify(commissionModal), /Commission Service/);
  assert.match(JSON.stringify(commissionModal), /Minecraft Plugin Development/);
});

test('ticket created embeds are a single embed for all ticket types', () => {
  const supportEmbeds = buildTicketCreatedEmbeds(
    'support',
    { id: '100000000000000025', username: 'vieweda' },
    241,
    { inquiryType: 'business_inquiries', description: 'Need help with a presale question.' }
  ).map((embed) => embed.toJSON());
  const bugEmbeds = buildTicketCreatedEmbeds(
    'bug_report',
    { id: '100000000000000025', username: 'vieweda' },
    241,
    { reportCategory: 'discord', plugin: '', description: 'The plugin crashes on startup.' }
  ).map((embed) => embed.toJSON());
  const commissionEmbeds = buildTicketCreatedEmbeds(
    'commission',
    { id: '100000000000000025', username: 'vieweda' },
    241,
    {
      commissionService: 'minecraft_plugin_development',
      budget: '$350',
      deadline: '2nd April 2026',
      description: 'Build a custom plugin.'
    }
  ).map((embed) => embed.toJSON());

  assert.equal(supportEmbeds.length, 1);
  assert.equal(bugEmbeds.length, 1);
  assert.equal(commissionEmbeds.length, 1);

  assert.match(JSON.stringify(supportEmbeds[0]), /🐾 Support Ticket #241/);
  assert.match(JSON.stringify(bugEmbeds[0]), /🐾 Bug Report Ticket #241/);
  assert.match(JSON.stringify(commissionEmbeds[0]), /🐾 Commission Ticket #241/);
  assert.match(JSON.stringify(commissionEmbeds[0]), /Thank you for creating a commission ticket/);
  assert.match(JSON.stringify(commissionEmbeds[0]), /Minecraft Plugin Development/);
  assert.match(JSON.stringify(commissionEmbeds[0]), /\$350/);
  assert.match(JSON.stringify(commissionEmbeds[0]), /2nd April 2026/);
  assert.match(JSON.stringify(commissionEmbeds[0]), /vieweda \(100000000000000025\)/);
  assert.match(JSON.stringify(commissionEmbeds[0]), /SN Management/);
  assert.doesNotMatch(JSON.stringify(supportEmbeds[0]), /"inline":true/);
  assert.doesNotMatch(JSON.stringify(bugEmbeds[0]), /"inline":true/);
  assert.doesNotMatch(JSON.stringify(commissionEmbeds[0]), /"inline":true/);
});

test('ticket submissions are parsed into structured ticket data', () => {
  const submission = parseTicketSubmission('bug_report', {
    fields: {
      getStringSelectValues(customId) {
        if (customId === 'bug_report_category') return ['plugin'];
        if (customId === 'bug_report_plugin') return ['ExploitSniffer'];
        return [];
      },
      getTextInputValue(customId) {
        if (customId === 'bug_report_description') {
          return 'The plugin crashes on startup.';
        }

        return '';
      }
    }
  });

  assert.deepEqual(submission, {
    reportCategory: 'plugin',
    plugin: 'ExploitSniffer',
    description: 'The plugin crashes on startup.'
  });
});
