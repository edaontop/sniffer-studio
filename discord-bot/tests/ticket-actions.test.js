const test = require('node:test');
const assert = require('node:assert/strict');

const {
  buildTicketActionEmbed,
  buildTicketCloseRequestButtons,
  buildTicketCloseRequestEmbed,
  buildTicketClosedEmbed,
  buildTicketEscalatedEmbed,
  buildTicketMemberAddedEmbed,
  buildTicketMemberRemovedEmbed
} = require('../src/utils/ticketActions');

test('ticket close request buttons use the provided emojis', () => {
  const row = buildTicketCloseRequestButtons().toJSON();

  assert.match(JSON.stringify(row), /Accept & Close/);
  assert.match(JSON.stringify(row), /Deny & Keep Open/);
  assert.match(JSON.stringify(row), /✅/);
  assert.match(JSON.stringify(row), /✖️/);
});

test('ticket close request embed uses bot timestamps and color states', () => {
  const pending = buildTicketCloseRequestEmbed({
    requesterId: '100000000000000025',
    closeAt: 1776465120,
    state: 'pending'
  }).toJSON();
  const accepted = buildTicketCloseRequestEmbed({
    requesterId: '100000000000000025',
    closeAt: 1776465120,
    state: 'accepted'
  }).toJSON();
  const denied = buildTicketCloseRequestEmbed({
    requesterId: '100000000000000025',
    closeAt: 1776465120,
    state: 'denied'
  }).toJSON();

  assert.match(JSON.stringify(pending), /Ticket Closure Request/);
  assert.match(JSON.stringify(pending), /has scheduled a request to close this ticket <t:1776465120:R>/);
  assert.match(JSON.stringify(pending), /The ticket closure date is set on <t:1776465120:f>\./);
  assert.equal(pending.color, parseInt('c8b90e', 16));
  assert.equal(accepted.color, parseInt('1ec70f', 16));
  assert.equal(denied.color, parseInt('d41616', 16));
});

test('ticket action embeds use the requested text', () => {
  const added = buildTicketMemberAddedEmbed({ id: '100000000000000025' }).toJSON();
  const removed = buildTicketMemberRemovedEmbed({ id: '100000000000000025' }).toJSON();
  const escalated = buildTicketEscalatedEmbed({ id: '100000000000000025' }).toJSON();
  const closed = buildTicketClosedEmbed({ id: '100000000000000025' }).toJSON();
  const generic = buildTicketActionEmbed('Generic action').toJSON();

  assert.match(JSON.stringify(added), /<@100000000000000025> has been added to the ticket\./);
  assert.match(JSON.stringify(removed), /<@100000000000000025> has been removed from this ticket\./);
  assert.match(JSON.stringify(escalated), /<@100000000000000025> has escalated this ticket to management\./);
  assert.match(JSON.stringify(closed), /<@100000000000000025> has closed this ticket\. The channel will be deleted in 5 seconds\.\.\./);
  assert.match(JSON.stringify(generic), /Generic action/);
});
