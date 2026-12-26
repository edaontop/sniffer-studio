const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  LabelBuilder,
  ModalBuilder,
  StringSelectMenuBuilder,
  TextInputBuilder,
  TextInputStyle,
  UserSelectMenuBuilder
} = require('discord.js');
const config = require('../config/config');

const REVIEW_FOOTER_ICON_URL =
  process.env.LOGO_URL || 'https://example.com/logo.png';

function getCommissionServices() {
  return Object.entries(config.ROLES.COMMISSION_SERVICES || {})
    .map(([key, service]) => ({
      key,
      label: service?.label || key,
      roleId: service?.roleId || ''
    }))
    .filter((service) => service.label);
}

function buildCommissionStaffModal() {
  const modal = new ModalBuilder()
    .setCustomId('modal_commission_review_staff')
    .setTitle('Commission Review');

  const customerSelect = new UserSelectMenuBuilder()
    .setCustomId('commission_customer')
    .setPlaceholder('Select the customer')
    .setRequired(true)
    .setMinValues(1)
    .setMaxValues(1);

  const customerLabel = new LabelBuilder()
    .setLabel('Customer')
    .setDescription('Choose the customer who will receive the review prompt.')
    .setUserSelectMenuComponent(customerSelect);

  const serviceSelect = new StringSelectMenuBuilder()
    .setCustomId('commission_service')
    .setPlaceholder('Select the commission service')
    .setRequired(true)
    .setMinValues(1)
    .setMaxValues(1)
    .addOptions(
      getCommissionServices().map((service) => ({
        label: service.label,
        value: service.key
      }))
    );

  const serviceLabel = new LabelBuilder()
    .setLabel('Service')
    .setDescription('Choose the service.')
    .setStringSelectMenuComponent(serviceSelect);

  modal.addLabelComponents(customerLabel, serviceLabel);
  return modal;
}

function parseCommissionStaffSubmission(interaction) {
  const selectedCustomer = interaction.fields.getSelectedUsers('commission_customer', true);
  const selectedServiceKey = interaction.fields.getStringSelectValues('commission_service')?.[0];

  const customerId = selectedCustomer?.first?.()?.id ?? selectedCustomer?.values?.().next?.()?.value?.id;
  if (!customerId) {
    return { ok: false, message: 'Please choose a customer.' };
  }

  if (!selectedServiceKey) {
    return { ok: false, message: 'Please choose a commission service.' };
  }

  const serviceConfig = config.ROLES.COMMISSION_SERVICES?.[selectedServiceKey];
  if (!serviceConfig) {
    return { ok: false, message: 'That commission service is no longer available.' };
  }

  return {
    ok: true,
    selection: {
      customerId,
      serviceKey: selectedServiceKey,
      serviceName: serviceConfig.label || selectedServiceKey,
      serviceRoleId: serviceConfig.roleId
    }
  };
}

function buildCommissionReviewPromptEmbed({ customerId, customerAvatarUrl, serviceName, serviceRoleId }) {
  const embed = new EmbedBuilder()
    .setTitle('Review Us!')
    .setDescription(
      'Thank you for using our services, we encourage you to review us by using the button below. If you encounter an issue or have a question, feel free to contact us.'
    )
    .addFields(
      {
        name: 'Client',
        value: customerId ? `<@${customerId}>` : 'Unknown',
        inline: true
      },
      {
        name: 'Service',
        value: serviceRoleId ? `<@&${serviceRoleId}>` : serviceName || 'Unknown',
        inline: true
      }
    )
    .setColor('#ecdd29')
    .setFooter({
      text: 'SN Management',
      iconURL: REVIEW_FOOTER_ICON_URL
    });

  if (customerAvatarUrl) {
    embed.setThumbnail(customerAvatarUrl);
  }

  return embed;
}

function buildCommissionReviewPromptRow(promptId, options = {}) {
  const disabled = Boolean(options.disabled);
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`commission_review_open_${promptId}`)
      .setLabel('Leave Review')
      .setStyle(ButtonStyle.Primary)
      .setDisabled(disabled)
  );
}

function buildCommissionCustomerReviewModal(promptId) {
  const modal = new ModalBuilder()
    .setCustomId(`modal_commission_review_${promptId}`)
    .setTitle('Submit a Commission Review');

  const ratingInput = new TextInputBuilder()
    .setCustomId('commission_rating')
    .setPlaceholder('Example: 4,5 or 5')
    .setRequired(true)
    .setMaxLength(3)
    .setStyle(TextInputStyle.Short);

  const ratingLabel = new LabelBuilder()
    .setLabel('Rating')
    .setDescription('Type a rating like 4,5 or 5.')
    .setTextInputComponent(ratingInput);

  const reviewInput = new TextInputBuilder()
    .setCustomId('commission_review_text')
    .setPlaceholder('Tell us how the commission went (optional)')
    .setStyle(TextInputStyle.Paragraph)
    .setRequired(false);

  const reviewLabel = new LabelBuilder()
    .setLabel('Written Review')
    .setDescription('Optional. Share the details of your commission experience.')
    .setTextInputComponent(reviewInput);

  modal.addLabelComponents(ratingLabel, reviewLabel);
  return modal;
}

function parseCommissionCustomerReviewSubmission(interaction) {
  const ratingValue = String(interaction.fields.getTextInputValue('commission_rating') ?? '').trim().replace(',', '.');
  const rating = Number(ratingValue);
  if (!rating) {
    return {
      ok: false,
      message: 'Choose a whole-star or half-star rating.'
    };
  }

  if (!Number.isFinite(rating) || rating < 1 || rating > 5 || !Number.isInteger(rating * 2)) {
    return {
      ok: false,
      message: 'Choose a whole-star or half-star rating.'
    };
  }

  const text = String(interaction.fields.getTextInputValue('commission_review_text') ?? '').trim();

  return {
    ok: true,
    review: {
      rating,
      text: text || null
    }
  };
}

module.exports = {
  buildCommissionCustomerReviewModal,
  buildCommissionReviewPromptEmbed,
  buildCommissionReviewPromptRow,
  buildCommissionStaffModal,
  getCommissionServices,
  parseCommissionCustomerReviewSubmission,
  parseCommissionStaffSubmission
};
