const db = require('../database/db');
const { buildPollButtonRow, buildPollEmbed, calculatePollSummary } = require('./pollUi');

const pollTimers = new Map();

function getPollByMessageId(messageId) {
  const poll = db.prepare('SELECT * FROM polls WHERE message_id = ?').get(messageId);
  if (!poll) return null;

  try {
    poll.options = JSON.parse(poll.options || '[]');
  } catch {
    poll.options = [];
  }

  return poll;
}

function getPollResults(messageId, optionCount) {
  const counts = Array.from({ length: optionCount }, () => 0);
  const rows = db
    .prepare(
      `
      SELECT option_index, COUNT(*) AS count
      FROM poll_votes
      WHERE poll_id = ?
      GROUP BY option_index
    `
    )
    .all(messageId);

  for (const row of rows) {
    const index = Number(row.option_index);
    if (Number.isInteger(index) && index >= 0 && index < counts.length) {
      counts[index] = row.count;
    }
  }

  return counts;
}

function buildPollPresentation(poll, { concluded = false } = {}) {
  const counts = getPollResults(poll.message_id, poll.options.length);
  const results = poll.options.map((label, index) => ({
    label,
    count: counts[index] || 0
  }));
  const summary = calculatePollSummary(results);
  const winnerIndex = concluded ? summary.winnerIndex : null;

  return {
    counts,
    winnerIndex,
    results,
    embed: buildPollEmbed({
      state: concluded ? 'concluded' : 'pending',
      question: poll.question,
      endAt: poll.end_time,
      results
    }),
    components: [
      buildPollButtonRow({
        messageId: poll.message_id,
        options: poll.options,
        disabled: concluded,
        winnerIndex
      })
    ]
  };
}

function togglePollVote(messageId, userId, optionIndex) {
  const existing = db
    .prepare('SELECT option_index FROM poll_votes WHERE poll_id = ? AND user_id = ?')
    .get(messageId, userId);

  if (existing) {
    if (Number(existing.option_index) === optionIndex) {
      db.prepare('DELETE FROM poll_votes WHERE poll_id = ? AND user_id = ?').run(messageId, userId);
      return 'removed';
    }

    db.prepare('UPDATE poll_votes SET option_index = ? WHERE poll_id = ? AND user_id = ?').run(
      optionIndex,
      messageId,
      userId
    );
    return 'changed';
  }

  db.prepare('INSERT INTO poll_votes (poll_id, user_id, option_index) VALUES (?, ?, ?)').run(
    messageId,
    userId,
    optionIndex
  );
  return 'added';
}

async function editPollMessage(client, poll, { concluded = false } = {}) {
  const channel = await client.channels.fetch(poll.channel_id).catch(() => null);
  if (!channel?.messages?.fetch) return null;

  const message = await channel.messages.fetch(poll.message_id).catch(() => null);
  if (!message) return null;

  const presentation = buildPollPresentation(poll, { concluded });
  await message.edit({
    embeds: [presentation.embed],
    components: presentation.components
  });

  return { channel, message, presentation };
}

async function concludePoll(client, messageId) {
  const poll = getPollByMessageId(messageId);
  if (!poll || Number(poll.ended) === 1) {
    return false;
  }

  const result = await editPollMessage(client, poll, { concluded: true });
  if (!result) {
    return false;
  }

  db.prepare('UPDATE polls SET ended = 1, ended_at = ? WHERE message_id = ?').run(Date.now(), messageId);

  const thread = poll.thread_id ? await client.channels.fetch(poll.thread_id).catch(() => null) : null;
  if (thread?.isThread?.()) {
    try {
      if (thread.archived) {
        await thread.setArchived(false, 'Poll concluded.');
      }
      await thread.setLocked(true, 'Poll concluded.');
      await thread.setArchived(true, 'Poll concluded.');
    } catch (error) {
      console.error(`Failed to lock poll discussion thread ${thread.id}:`, error);
    }
  }

  cancelPollTimer(messageId);
  return true;
}

function schedulePoll(client, poll) {
  if (!poll || Number(poll.ended) === 1 || !Number.isFinite(Number(poll.end_time))) {
    return null;
  }

  cancelPollTimer(poll.message_id);

  const delay = Number(poll.end_time) - Date.now();
  if (delay <= 0) {
    concludePoll(client, poll.message_id).catch((error) => {
      console.error(`Failed to conclude overdue poll ${poll.message_id}:`, error);
    });
    return null;
  }

  const timer = setTimeout(() => {
    concludePoll(client, poll.message_id).catch((error) => {
      console.error(`Failed to conclude poll ${poll.message_id}:`, error);
    });
  }, delay);

  pollTimers.set(poll.message_id, timer);
  return timer;
}

function cancelPollTimer(messageId) {
  const timer = pollTimers.get(messageId);
  if (timer) {
    clearTimeout(timer);
    pollTimers.delete(messageId);
  }
}

async function restoreScheduledPolls(client) {
  const polls = db.prepare('SELECT * FROM polls WHERE ended = 0').all();
  for (const poll of polls) {
    const normalized = getPollByMessageId(poll.message_id);
    if (!normalized) continue;
    schedulePoll(client, normalized);
  }
}

module.exports = {
  buildPollPresentation,
  cancelPollTimer,
  concludePoll,
  editPollMessage,
  getPollByMessageId,
  getPollResults,
  restoreScheduledPolls,
  schedulePoll,
  togglePollVote
};
