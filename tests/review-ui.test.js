const test = require('node:test');
const assert = require('node:assert/strict');

const config = require('../src/config/config');
const {
  buildPluginReviewModal,
  buildRatingSelectOptions,
  collectOwnedPlugins,
  parsePluginReviewSubmission,
  formatReviewRating
} = require('../src/utils/reviewUi');
const {
  buildCommissionStaffModal,
  buildCommissionCustomerReviewModal,
  parseCommissionCustomerReviewSubmission,
  parseCommissionStaffSubmission
} = require('../src/utils/commissionReviewUi');

test('plugin review modal only shows the plugins the user owns and explains half-star ratings', () => {
  const modal = buildPluginReviewModal(['EXPLOITSNIFFER']).toJSON();

  assert.match(JSON.stringify(modal), /Submit a Review/);
  assert.match(JSON.stringify(modal), /EXPLOITSNIFFER/);
  assert.doesNotMatch(JSON.stringify(modal), /FAKEPLUGIN/);
  assert.equal(modal.components[1].label, 'Rating');
  assert.equal(modal.components[1].component.type, 4);
  assert.match(modal.components[1].component.placeholder, /Example: 4,5 or 5/);
});

test('owned plugin collection reads plugin roles from the member', () => {
  const owned = collectOwnedPlugins({
    roles: {
      cache: {
        has(roleId) {
          return roleId === config.ROLES.PLUGINS.EXPLOITSNIFFER;
        }
      }
    }
  });

  assert.deepEqual(owned.sort(), ['EXPLOITSNIFFER']);
});

test('plugin review submission parses a valid dropdown selection and half-star rating', () => {
  const result = parsePluginReviewSubmission(
    {
      fields: {
        getStringSelectValues(customId) {
          if (customId === 'review_plugin') return ['EXPLOITSNIFFER'];
          return [];
        },
        getTextInputValue(customId) {
          if (customId === 'review_rating') return '4,5';
          if (customId === 'review_text') return 'This plugin is excellent and very polished.';
          return '';
        }
      }
    },
    ['EXPLOITSNIFFER']
  );

  assert.equal(result.ok, true);
  assert.deepEqual(result.review, {
    plugin: 'EXPLOITSNIFFER',
    rating: 4.5,
    text: 'This plugin is excellent and very polished.'
  });
});

test('plugin review submission allows an optional written review', () => {
  const result = parsePluginReviewSubmission(
    {
      fields: {
        getStringSelectValues(customId) {
          if (customId === 'review_plugin') return ['EXPLOITSNIFFER'];
          return [];
        },
        getTextInputValue(customId) {
          if (customId === 'review_rating') return '5';
          if (customId === 'review_text') return '';
          return '';
        }
      }
    },
    ['EXPLOITSNIFFER']
  );

  assert.equal(result.ok, true);
  assert.equal(result.review.text, null);
});

test('plugin review submission rejects plugins the user does not own', () => {
  const result = parsePluginReviewSubmission(
    {
      fields: {
        getStringSelectValues(customId) {
          if (customId === 'review_plugin') return ['OTHERPLUGIN'];
          return [];
        },
        getTextInputValue(customId) {
          if (customId === 'review_rating') return '5';
          if (customId === 'review_text') return 'This plugin is excellent and very polished.';
          return '';
        }
      }
    },
    ['EXPLOITSNIFFER']
  );

  assert.equal(result.ok, false);
  assert.match(result.message, /don't own/i);
});

test('review rating formatter renders full and half stars', () => {
  assert.equal(
    formatReviewRating(5),
    '⭐⭐⭐⭐⭐'
  );
  assert.equal(
    formatReviewRating(4.5),
    '⭐⭐⭐⭐✨'
  );
});

test('rating select options use star emoji labels instead of numbers', () => {
  const options = buildRatingSelectOptions();

  assert.equal(options[0].label, '\u2b50');
  assert.equal(options[0].emoji.name, 'star');
  assert.equal(options[1].label, '\u2b50 and a half');
  assert.equal(options[1].emoji.name, 'halfstar');
});

test('commission review staff modal collects customer and service selections', () => {
  const modal = buildCommissionStaffModal().toJSON();

  assert.match(JSON.stringify(modal), /Commission Review/);
  assert.match(JSON.stringify(modal), /Choose the customer/);
  assert.match(JSON.stringify(modal), /Choose the service/);
  assert.match(JSON.stringify(modal), /Minecraft Plugin Development/);
});

test('commission review customer modal uses typed rating input and optional text', () => {
  const modal = buildCommissionCustomerReviewModal('prompt_1').toJSON();

  assert.equal(modal.components[0].label, 'Rating');
  assert.equal(modal.components[0].component.type, 4);
  assert.match(modal.components[0].component.placeholder, /Example: 4,5 or 5/);
  assert.match(JSON.stringify(modal), /Optional\. Share the details of your commission experience\./);
});

test('commission review staff submission parses customer and service selections', () => {
  const result = parseCommissionStaffSubmission({
    fields: {
      getSelectedUsers(customId) {
        if (customId === 'commission_customer') {
          return new Map([['100000000000000025', { id: '100000000000000025' }]]);
        }
        return null;
      },
      getStringSelectValues(customId) {
        if (customId === 'commission_service') return ['MINECRAFT_PLUGIN_DEVELOPMENT'];
        return [];
      }
    }
  });

  assert.deepEqual(result, {
    ok: true,
    selection: {
      customerId: '100000000000000025',
      serviceKey: 'MINECRAFT_PLUGIN_DEVELOPMENT',
      serviceName: 'Minecraft Plugin Development',
      serviceRoleId: '100000000000000006'
    }
  });
});

test('commission review customer submission allows an optional written review', () => {
  const result = parseCommissionCustomerReviewSubmission({
    fields: {
      getTextInputValue(customId) {
        if (customId === 'commission_rating') return '3,5';
        if (customId === 'commission_review_text') return '';
        return '';
      },
      getStringSelectValues() {
        return [];
      }
    }
  });

  assert.equal(result.ok, true);
  assert.equal(result.review.text, null);
});
