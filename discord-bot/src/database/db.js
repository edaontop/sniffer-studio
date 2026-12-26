const Database = require('better-sqlite3');
const path = require('path');

const db = new Database(path.join(__dirname, '../../database.sqlite'));

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    emeralds INTEGER DEFAULT 0,
    last_daily INTEGER DEFAULT 0,
    last_work INTEGER DEFAULT 0,
    last_welcome INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS tickets (
    channel_id TEXT PRIMARY KEY,
    user_id TEXT,
    type TEXT,
    status TEXT,
    created_at INTEGER,
    inquiry TEXT
  );

  CREATE TABLE IF NOT EXISTS suggestions (
    message_id TEXT PRIMARY KEY,
    user_id TEXT,
    content TEXT,
    status TEXT DEFAULT 'PENDING'
  );

  CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    kind TEXT DEFAULT 'PLUGIN',
    author_id TEXT,
    author_tag TEXT,
    author_avatar_url TEXT,
    plugin TEXT,
    plugin_role_id TEXT,
    service TEXT,
    service_role_id TEXT,
    stars REAL,
    text TEXT,
    created_at INTEGER,
    posted_channel_id TEXT,
    prompt_id TEXT,
    customer_id TEXT,
    customer_tag TEXT,
    customer_avatar_url TEXT
  );

  CREATE TABLE IF NOT EXISTS commission_review_prompts (
    id TEXT PRIMARY KEY,
    channel_id TEXT,
    message_id TEXT,
    staff_id TEXT,
    customer_id TEXT,
    customer_tag TEXT,
    customer_avatar_url TEXT,
    service TEXT,
    service_role_id TEXT,
    created_at INTEGER,
    used_at INTEGER,
    disabled INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS suggestion_votes (
    suggestion_id TEXT,
    user_id TEXT,
    vote_type TEXT,
    PRIMARY KEY (suggestion_id, user_id)
  );

  CREATE TABLE IF NOT EXISTS giveaways (
    message_id TEXT PRIMARY KEY,
    channel_id TEXT,
    prize TEXT,
    end_time INTEGER,
    winners_count INTEGER,
    host_id TEXT,
    ended INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS polls (
    message_id TEXT PRIMARY KEY,
    channel_id TEXT,
    question TEXT,
    options TEXT,
    host_id TEXT,
    ended INTEGER DEFAULT 0,
    end_time INTEGER,
    thread_id TEXT,
    ended_at INTEGER
  );

  CREATE TABLE IF NOT EXISTS poll_votes (
    poll_id TEXT,
    user_id TEXT,
    option_index INTEGER,
    PRIMARY KEY (poll_id, user_id)
  );

  CREATE TABLE IF NOT EXISTS plugin_orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    plugin TEXT,
    user_id TEXT,
    created_at INTEGER
  );
`);

function ensureColumn(table, column, definition) {
  const columns = new Set(db.prepare(`PRAGMA table_info(${table})`).all().map((row) => row.name));
  if (!columns.has(column)) {
    try {
      db.exec(`ALTER TABLE ${table} ADD COLUMN ${definition}`);
    } catch (error) {
      if (!/duplicate column name/i.test(String(error?.message ?? ''))) {
        throw error;
      }
    }
  }
}

ensureColumn('suggestions', 'thread_id', 'thread_id TEXT');
ensureColumn('suggestions', 'user_tag', 'user_tag TEXT');
ensureColumn('suggestions', 'user_avatar_url', 'user_avatar_url TEXT');
ensureColumn('suggestions', 'moderation_reason', 'moderation_reason TEXT');
ensureColumn('suggestions', 'moderated_by', 'moderated_by TEXT');
ensureColumn('suggestions', 'moderated_at', 'moderated_at INTEGER');
ensureColumn('tickets', 'first_response_at', 'first_response_at INTEGER');
ensureColumn('tickets', 'closed_at', 'closed_at INTEGER');
ensureColumn('reviews', 'kind', "kind TEXT DEFAULT 'PLUGIN'");
ensureColumn('reviews', 'author_id', 'author_id TEXT');
ensureColumn('reviews', 'author_tag', 'author_tag TEXT');
ensureColumn('reviews', 'author_avatar_url', 'author_avatar_url TEXT');
ensureColumn('reviews', 'plugin_role_id', 'plugin_role_id TEXT');
ensureColumn('reviews', 'service', 'service TEXT');
ensureColumn('reviews', 'service_role_id', 'service_role_id TEXT');
ensureColumn('reviews', 'created_at', 'created_at INTEGER');
ensureColumn('reviews', 'posted_channel_id', 'posted_channel_id TEXT');
ensureColumn('reviews', 'prompt_id', 'prompt_id TEXT');
ensureColumn('reviews', 'customer_id', 'customer_id TEXT');
ensureColumn('reviews', 'customer_tag', 'customer_tag TEXT');
ensureColumn('reviews', 'customer_avatar_url', 'customer_avatar_url TEXT');
ensureColumn('commission_review_prompts', 'service_role_id', 'service_role_id TEXT');
ensureColumn('users', 'last_work', 'last_work INTEGER DEFAULT 0');
ensureColumn('polls', 'end_time', 'end_time INTEGER');
ensureColumn('polls', 'thread_id', 'thread_id TEXT');
ensureColumn('polls', 'ended_at', 'ended_at INTEGER');

db.exec(`
  CREATE TABLE IF NOT EXISTS ticket_panels (
    guild_id TEXT PRIMARY KEY,
    channel_id TEXT NOT NULL,
    message_id TEXT NOT NULL
  );
`);

module.exports = db;
