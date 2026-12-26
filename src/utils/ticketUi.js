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
} = require('discord.js');
const config = require('../config/config');

const TICKET_FOOTER_ICON_URL =
  process.env.LOGO_URL || 'https://example.com/logo.png';
const SN_MANAGEMENT_FOOTER_ICON_URL =
  process.env.LOGO_URL || 'https://example.com/logo.png';
const TICKET_TITLE_LOGO = '🐾';

const SUPPORT_INQUIRY_OPTIONS = [
  { label: 'Presale / Product Question', value: 'presale_product_question' },
  { label: 'Plugin Installation', value: 'plugin_installation' },
  { label: 'Business Inquiries', value: 'business_inquiries' },
  { label: 'Other', value: 'other' }
];

const SUPPORT_INQUIRY_DISPLAY_LABELS = {
  presale_product_question: 'Presale / Product Question',
  plugin_installation: 'Plugin Installation',
  business_inquiries: 'Business Inquiry',
  other: 'Other'
};

const BUG_REPORT_CATEGORY_OPTIONS = [
  { label: 'Plugin', value: 'plugin' },
  { label: 'Discord', value: 'discord' },
  { label: 'Other', value: 'other' }
];

const BUG_REPORT_PLUGIN_OPTIONS = [
  { label: 'ExploitSniffer', value: 'ExploitSniffer' },
  { label: 'SniffMonitor', value: 'SniffMonitor' }
];

const COMMISSION_SERVICE_OPTIONS = [
  { label: 'Minecraft Plugin Development', value: 'minecraft_plugin_development' },
  { label: 'Discord Bot Development', value: 'discord_bot_development' },
  { label: 'Minecraft Data Pack Development', value: 'minecraft_data_pack_development' },
  { label: 'Minecraft Mod Development', value: 'minecraft_mod_development' },
  { label: 'Minecraft/Discord Server Setup', value: 'minecraft_discord_server_setup' },
  { label: 'Other', value: 'other' }
];

const TICKET_TYPES = {
  support: {
    type: 'support',
    displayName: 'Support',
    buttonLabel: 'Support',
    buttonEmoji: { name: '🎫' },
    buttonStyle: ButtonStyle.Success,
    categoryKey: 'SUPPORT',
    modalTitle: 'Support Ticket',
    modalFields: [
      {
        kind: 'select',
        customId: 'support_inquiry_type',
        label: 'Inquiry Type',
        description: 'Tell us what kind of help you need.',
        placeholder: 'Select an inquiry type',
        options: SUPPORT_INQUIRY_OPTIONS
      },
      {
        kind: 'text',
        customId: 'support_description',
        label: 'Description',
        description: 'Share the details so the team can help faster.',
        placeholder: 'Describe what you need help with.',
        style: TextInputStyle.Paragraph
      }
    ],
    panelText:
      'Support is for presale questions, plugin installation help, business inquiries, and anything else that does not fit the other ticket types.',
    embedColor: 0x57f287
  },
  bug_report: {
    type: 'bug_report',
    displayName: 'Bug Report',
    buttonLabel: 'Bug Report',
    buttonEmoji: { name: '🐛' },
    buttonStyle: ButtonStyle.Danger,
    categoryKey: 'BUG_REPORT',
    modalTitle: 'Bug Report',
    modalFields: [
      {
        kind: 'select',
        customId: 'bug_report_category',
        label: 'Report Category',
        description: 'Pick the area where the bug is happening.',
        placeholder: 'Select a report category',
        options: BUG_REPORT_CATEGORY_OPTIONS
      },
      {
        kind: 'select',
        customId: 'bug_report_plugin',
        label: 'Plugin',
        description: 'Optional. Pick the plugin involved if this bug affects a specific plugin.',
        placeholder: 'Select a plugin (optional)',
        required: false,
        options: BUG_REPORT_PLUGIN_OPTIONS
      },
      {
        kind: 'text',
        customId: 'bug_report_description',
        label: 'Description',
        description: 'Describe the bug and how to reproduce it.',
        placeholder: 'Tell us what broke.',
        style: TextInputStyle.Paragraph
      }
    ],
    panelText:
      'Bug reports are for plugin issues, Discord issues, or anything else that is broken or behaving strangely.',
    embedColor: 0xed4245
  },
  commission: {
    type: 'commission',
    displayName: 'Commission',
    buttonLabel: 'Commission',
    buttonEmoji: { name: '💼' },
    buttonStyle: ButtonStyle.Primary,
    categoryKey: 'COMMISSION',
    modalTitle: 'Commission Request',
    modalFields: [
      {
        kind: 'select',
        customId: 'commission_service',
        label: 'Commission Service',
        description: 'Choose the type of project you want to commission.',
        placeholder: 'Select a service',
        options: COMMISSION_SERVICE_OPTIONS
      },
      {
        kind: 'text',
        customId: 'commission_budget',
        label: 'Budget',
        description: 'Share your rough budget or price range.',
        placeholder: 'Example: $50 - $100',
        style: TextInputStyle.Short
      },
      {
        kind: 'text',
        customId: 'commission_deadline',
        label: 'Deadline',
        description: 'When do you need the project finished?',
        placeholder: 'Example: April 30, 2026',
        style: TextInputStyle.Short
      },
      {
        kind: 'text',
        customId: 'commission_description',
        label: 'Description',
        description: 'Give the team the full scope of the work you want.',
        placeholder: 'Describe the project in detail.',
        style: TextInputStyle.Paragraph
      }
    ],
    panelText:
      'Commission tickets are for custom project work, from plugin development to websites and server setups.',
    embedColor: 0x5865f2
  }
};

const TICKET_TYPE_ALIASES = {
  general: 'support',
  support: 'support',
  bug: 'bug_report',
  bug_report: 'bug_report',
  commission: 'commission'
};

function normalizeTicketType(type) {
  if (type == null) return null;

  const normalized = String(type).trim().toLowerCase().replace(/[\s-]+/g, '_');
  return TICKET_TYPE_ALIASES[normalized] || (TICKET_TYPES[normalized] ? normalized : null);
}

function getTicketTypeDefinition(type) {
  const normalized = normalizeTicketType(type);
  return normalized ? TICKET_TYPES[normalized] : null;
}

function cleanFieldValue(value, fallback = 'N/A') {
  const text = String(value ?? '').trim();
  if (!text) return fallback;
  return text.length > 1024 ? `${text.slice(0, 1021)}...` : text;
}

function getSelectLabel(definition, customId, value, fallback = 'N/A') {
  const field = definition?.modalFields.find((entry) => entry.kind === 'select' && entry.customId === customId);
  if (!field) return cleanFieldValue(value, fallback);

  const option = field.options.find((entry) => entry.value === value);
  return cleanFieldValue(option?.label ?? value, fallback);
}

function getSupportInquiryDisplayLabel(value) {
  if (!value) return 'Not Specified';
  return SUPPORT_INQUIRY_DISPLAY_LABELS[value] || cleanFieldValue(value, 'Not Specified');
}

function buildTicketButtons() {
  return Object.values(TICKET_TYPES).map((definition) =>
    new ButtonBuilder()
      .setCustomId(`open_ticket_${definition.type}`)
      .setLabel(definition.buttonLabel)
      .setEmoji(definition.buttonEmoji)
      .setStyle(definition.buttonStyle)
  );
}

function buildTicketCloseButtonRow() {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('ticket_close')
      .setLabel('Close Ticket')
      .setEmoji({ name: '✖️' })
      .setStyle(ButtonStyle.Danger)
  );
}

function buildTicketPanelPayload({ totalTickets = 0, avgResponseTime = 'No data' } = {}) {
  const row = new ActionRowBuilder().addComponents(buildTicketButtons());

  const embed = new EmbedBuilder()
    .setDescription(
      '## 🐾 Ticket Creation\nWelcome to Sniffer Studio support! If you need any assistance, use the buttons corresponding to the type of ticket you wish to open.\n\n🎫 **Support**\n> Use this category for general queries that don\'t fit into other categories, such as technical issues, questions, or business inquiries.\n\n🐛 **Bug Report**\n> Use this category to report bugs found in our Discord, plugins, or other services.\n\n💼 **Commission**\n> Use this category for commissions, where you can request a quote and receive a custom service tailored to your needs.\n\nPlease send any and all legal inquiries to `contact@snifferstudio.net`.'
    )
    .addFields(
      {
        name: 'Average Response Time',
        value: String(avgResponseTime),
        inline: true
      },
      {
        name: 'Total Tickets',
        value: String(totalTickets),
        inline: true
      }
    )
    .setColor('#1ec70f')
    .setImage(config.LINKS.TICKET_BANNER_URL);

  return {
    embeds: [embed],
    components: [row]
  };
}

function formatTicketNumber(ticketNumber) {
  return `#${cleanFieldValue(ticketNumber, 'N/A')}`;
}

function formatDiscordUsername(user) {
  const username = cleanFieldValue(user?.username ?? 'Unknown User', 'Unknown User');
  const id = cleanFieldValue(user?.id ?? 'Unknown', 'Unknown');
  return `${username} (${id})`;
}

function getTicketCreatedDescription(type) {
  const definition = getTicketTypeDefinition(type);
  const base = definition?.type === 'commission'
    ? 'Thank you for creating a commission ticket.'
    : 'Thank you for creating a ticket.';
  return `${base}\nPlease be patient while our staff team reviews your ticket.\nIn the meantime, provide as much detail as possible.\nㅤㅤ`;
}

function buildTicketCreatedEmbed(type, user, ticketNumber, submission) {
  const definition = getTicketTypeDefinition(type);
  if (!definition) {
    throw new Error(`Unsupported ticket type: ${type}`);
  }

  const embed = new EmbedBuilder()
    .setTitle(`${TICKET_TITLE_LOGO} ${definition.displayName} Ticket ${formatTicketNumber(ticketNumber)}`)
    .setDescription(getTicketCreatedDescription(type))
    .setColor('#1ec70f')
    .setFooter({
      text: 'SN Management',
      iconURL: TICKET_FOOTER_ICON_URL
    });

  switch (definition.type) {
    case 'support':
      return embed.addFields(
        {
          name: 'Discord Username & ID',
          value: formatDiscordUsername(user),
          inline: false
        },
        {
          name: 'Ticket ID',
          value: formatTicketNumber(ticketNumber),
          inline: false
        },
        {
          name: 'Ticket Type',
          value: getSupportInquiryDisplayLabel(submission?.inquiryType),
          inline: false
        },
        {
          name: 'Support Inquiry',
          value: cleanFieldValue(submission?.description, 'No support inquiry provided.'),
          inline: false
        }
      );
    case 'bug_report':
      return embed.addFields(
        {
          name: 'Discord Username & ID',
          value: formatDiscordUsername(user),
          inline: false
        },
        {
          name: 'Ticket ID',
          value: formatTicketNumber(ticketNumber),
          inline: false
        },
        {
          name: 'Bug Category',
          value: getSelectLabel(definition, 'bug_report_category', submission?.reportCategory, 'Not Specified'),
          inline: false
        },
        {
          name: 'Plugin',
          value: cleanFieldValue(submission?.plugin, 'Not Specified'),
          inline: false
        },
        {
          name: 'Bug Report Description',
          value: cleanFieldValue(submission?.description, 'No bug report description provided.'),
          inline: false
        }
      );
    case 'commission':
      return embed.addFields(
        {
          name: 'Discord Username & ID',
          value: formatDiscordUsername(user),
          inline: false
        },
        {
          name: 'Ticket ID',
          value: formatTicketNumber(ticketNumber),
          inline: false
        },
        {
          name: 'Service',
          value: getSelectLabel(definition, 'commission_service', submission?.commissionService, 'Not Specified'),
          inline: false
        },
        {
          name: 'Budget',
          value: cleanFieldValue(submission?.budget, 'No budget provided.'),
          inline: false
        },
        {
          name: 'Deadline',
          value: cleanFieldValue(submission?.deadline, 'No deadline provided.'),
          inline: false
        },
        {
          name: 'Commission Description',
          value: cleanFieldValue(submission?.description, 'No commission description provided.'),
          inline: false
        }
      );
    default:
      return embed;
  }
}

function buildTicketCreatedHeaderEmbed(type, user, ticketNumber) {
  return buildTicketCreatedEmbed(type, user, ticketNumber, {});
}

function buildTicketCreatedDetailsEmbed(type, user, ticketNumber, submission) {
  return buildTicketCreatedEmbed(type, user, ticketNumber, submission);
}

function buildTicketCreatedEmbeds(type, user, ticketNumber, submission) {
  return [buildTicketCreatedEmbed(type, user, ticketNumber, submission)];
}

function buildTicketModal(type) {
  const definition = getTicketTypeDefinition(type);
  if (!definition) {
    throw new Error(`Unsupported ticket type: ${type}`);
  }

  const modal = new ModalBuilder().setCustomId(`modal_ticket_${definition.type}`).setTitle(definition.modalTitle);

  for (const field of definition.modalFields) {
    const label = new LabelBuilder().setLabel(field.label);
    if (field.description) {
      label.setDescription(field.description);
    }

    if (field.kind === 'select') {
      const select = new StringSelectMenuBuilder()
        .setCustomId(field.customId)
        .setPlaceholder(field.placeholder)
        .setRequired(field.required ?? true)
        .setMinValues(1)
        .setMaxValues(1)
        .addOptions(field.options.map((option) => ({ label: option.label, value: option.value })));

      label.setStringSelectMenuComponent(select);
    } else if (field.kind === 'text') {
      const input = new TextInputBuilder()
        .setCustomId(field.customId)
        .setStyle(field.style ?? TextInputStyle.Paragraph)
        .setRequired(field.required ?? true);

      if (field.placeholder) {
        input.setPlaceholder(field.placeholder);
      }

      label.setTextInputComponent(input);
    }

    modal.addLabelComponents(label);
  }

  return modal;
}

function readFirstSelectValue(fields, customId) {
  const values = fields.getStringSelectValues?.(customId) ?? [];
  return values[0] ?? '';
}

function readTextValue(fields, customId) {
  return cleanFieldValue(fields.getTextInputValue(customId), '');
}

function parseTicketSubmission(type, interaction) {
  const normalized = normalizeTicketType(type);
  if (!normalized) {
    return null;
  }

  const { fields } = interaction;

  switch (normalized) {
    case 'support':
      return {
        inquiryType: readFirstSelectValue(fields, 'support_inquiry_type'),
        description: readTextValue(fields, 'support_description')
      };
    case 'bug_report':
      return {
        reportCategory: readFirstSelectValue(fields, 'bug_report_category'),
        plugin: readFirstSelectValue(fields, 'bug_report_plugin'),
        description: readTextValue(fields, 'bug_report_description')
      };
    case 'commission':
      return {
        commissionService: readFirstSelectValue(fields, 'commission_service'),
        budget: readTextValue(fields, 'commission_budget'),
        deadline: readTextValue(fields, 'commission_deadline'),
        description: readTextValue(fields, 'commission_description')
      };
    default:
      return null;
  }
}

function buildTicketSummaryFields(type, submission) {
  const definition = getTicketTypeDefinition(type);
  if (!definition) return [];

  switch (definition.type) {
    case 'support':
      return [
        {
          name: 'Inquiry Type',
          value: getSupportInquiryDisplayLabel(submission?.inquiryType),
          inline: true
        },
        {
          name: 'Description',
          value: cleanFieldValue(submission?.description, 'No description provided.'),
          inline: false
        }
      ];
    case 'bug_report':
      return [
        {
          name: 'Report Category',
          value: getSelectLabel(definition, 'bug_report_category', submission?.reportCategory),
          inline: true
        },
        {
          name: 'Plugin',
          value: cleanFieldValue(submission?.plugin, 'Not Specified'),
          inline: true
        },
        {
          name: 'Description',
          value: cleanFieldValue(submission?.description, 'No description provided.'),
          inline: false
        }
      ];
    case 'commission':
      return [
        {
          name: 'Commission Service',
          value: getSelectLabel(definition, 'commission_service', submission?.commissionService),
          inline: true
        },
        {
          name: 'Budget',
          value: cleanFieldValue(submission?.budget, 'No budget provided.'),
          inline: true
        },
        {
          name: 'Deadline',
          value: cleanFieldValue(submission?.deadline, 'No deadline provided.'),
          inline: true
        },
        {
          name: 'Description',
          value: cleanFieldValue(submission?.description, 'No description provided.'),
          inline: false
        }
      ];
    default:
      return [];
  }
}

function buildTicketChannelName(type, user) {
  const normalized = normalizeTicketType(type);
  if (!normalized) {
    throw new Error(`Unsupported ticket type: ${type}`);
  }

  const safeUsername = String(user?.username ?? 'ticket')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-+/g, '-');
  const typeSegment = normalized.replace(/_/g, '-');
  const baseName = `${typeSegment}-${safeUsername || 'ticket'}`;
  return baseName.slice(0, 100);
}

module.exports = {
  TICKET_TYPES,
  buildTicketChannelName,
  buildTicketCloseButtonRow,
  buildTicketCreatedDetailsEmbed,
  buildTicketCreatedEmbeds,
  buildTicketCreatedHeaderEmbed,
  buildTicketModal,
  buildTicketPanelPayload,
  buildTicketSummaryFields,
  cleanFieldValue,
  getTicketTypeDefinition,
  normalizeTicketType,
  parseTicketSubmission
};
