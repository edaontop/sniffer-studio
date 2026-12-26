const test = require('node:test');
const assert = require('node:assert/strict');

const db = require('../src/database/db');

test('commission review prompts store the service role id', () => {
  const columns = db.prepare('PRAGMA table_info(commission_review_prompts)').all();
  assert.ok(columns.some((column) => column.name === 'service_role_id'));
});
