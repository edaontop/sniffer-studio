const { ActionRowBuilder, ButtonBuilder, ButtonStyle, RoleSelectMenuBuilder } = require('discord.js');
const { randomUUID } = require('crypto');
const db = require('../database/db');
const { buildPollAnnouncementContent, buildPollButtonRow, buildPollEmbed, buildPollThreadName } = require('./pollUi');
const { schedulePoll } = require('./pollScheduler');

const POLL_DRAFT_TTL_MS = 10 * 60 * 1000;
const pollDrafts = new Map();

function buildPollPingPrompt(draftId) {
  return {
    content: 'Pick a role to ping, or press Skip to continue without one.',
    components: [
      new ActionRowBuilder().addComponents(
        new RoleSelectMenuBuilder()
          .setCustomId(`poll_ping_select_${draftId}`)
          .setPlaceholder('Select a role to ping')
          .setMinValues(1)
          .setMaxValues(1)
      ),
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`poll_ping_skip_${draftId}`)
          .setLabel('Skip')
          .setStyle(ButtonStyle.Secondary)
      )
    ]
  };
}

function createPollDraft({ channelId, userId, question, endAt, options }) {
  const draftId = randomUUID();
  const draft = {
    id: draftId,
    channelId,
    userId,
    question,
    endAt,
    options: [...options],
    createdAt: Date.now()
  };

  const timer = setTimeout(() => {
    pollDrafts.delete(draftId);
  }, POLL_DRAFT_TTL_MS);

  pollDrafts.set(draftId, {
    ...draft,
    timer
  });

  return draftId;
}

function getPollDraft(draftId) {
  const draft = pollDrafts.get(draftId);
  if (!draft) return null;

  if (Date.now() - draft.createdAt > POLL_DRAFT_TTL_MS) {
    clearTimeout(draft.timer);
    pollDrafts.delete(draftId);
    return null;
  }

  return draft;
}

function consumePollDraft(draftId) {
  const draft = pollDrafts.get(draftId);
  if (!draft) return null;

  clearTimeout(draft.timer);
  pollDrafts.delete(draftId);
  return draft;
}

async function publishPollFromDraft(client, draft, roleId = null) {
  const channel = await client.channels.fetch(draft.channelId).catch(() => null);
  if (!channel?.send) return null;

  const pendingResults = draft.options.map((label) => ({ label, count: 0 }));
  const embed = buildPollEmbed({
    state: 'pending',
    question: draft.question,
    endAt: draft.endAt,
    results: pendingResults
  });

  const message = await channel.send({
    content: buildPollAnnouncementContent(roleId) ?? undefined,
    embeds: [embed],
    allowedMentions: roleId ? { roles: [roleId] } : undefined
  });

  await message.edit({
    components: [
      buildPollButtonRow({
        messageId: message.id,
        options: draft.options
      })
    ]
  });

  const thread = await message
    .startThread({
      name: buildPollThreadName(),
      autoArchiveDuration: 1440,
      reason: 'Poll discussion thread'
    })
    .catch((error) => {
      console.error('Failed to create poll discussion thread:', error);
      return null;
    });

  db.prepare(
    `
    INSERT INTO polls (message_id, channel_id, question, options, host_id, ended, end_time, thread_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `
  ).run(
    message.id,
    draft.channelId,
    draft.question,
    JSON.stringify(draft.options),
    draft.userId,
    0,
    draft.endAt,
    thread?.id ?? null
  );

  schedulePoll(client, {
    message_id: message.id,
    channel_id: draft.channelId,
    question: draft.question,
    options: JSON.stringify(draft.options),
    host_id: draft.userId,
    ended: 0,
    end_time: draft.endAt,
    thread_id: thread?.id ?? null
  });

  return { message, thread };
}

module.exports = {
  buildPollPingPrompt,
  consumePollDraft,
  createPollDraft,
  getPollDraft,
  publishPollFromDraft
};
