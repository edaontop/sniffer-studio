const db = require('../src/database/db');

console.log('Clearing review data...');

const reviewCount = db.prepare('SELECT COUNT(*) as count FROM reviews').get().count;
const promptCount = db.prepare('SELECT COUNT(*) as count FROM commission_review_prompts').get().count;

console.log(`Found ${reviewCount} reviews and ${promptCount} commission review prompts.`);

db.exec('DELETE FROM reviews');
db.exec('DELETE FROM commission_review_prompts');

console.log('All review data cleared.');
