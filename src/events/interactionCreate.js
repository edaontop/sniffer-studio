const { Events, ActionRowBuilder, MessageFlags, EmbedBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const ticketUtil = require('../utils/tickets');
const config = require('../config/config');
const db = require('../database/db');
const {
  buildTicketCloseButtonRow,
  buildTicketCreatedEmbeds,
  buildTicketModal,
  getTicketTypeDefinition,
  normalizeTicketType,
  parseTicketSubmission
} = require('../utils/ticketUi');
const { buildTicketCloseRequestEmbed, buildTicketClosedEmbed } = require('../utils/ticketActions');
const { buildSuggestionButtonRow, buildSuggestionEmbed } = require('../utils/suggestionUi');
const {
  collectOwnedPlugins,
  parsePluginReviewSubmission
} = require('../utils/reviewUi');
const {
  buildCommissionPortfolioFollowupEmbed,
  buildCommissionPublicReviewEmbed,
  buildCommissionReviewButtonRow,
  buildPluginPublicReviewEmbed,
  buildPluginReviewButtonRow,
  buildPluginReviewFollowupEmbed
} = require('../utils/reviewEmbeds');
const {
  buildCommissionCustomerReviewModal,
  buildCommissionReviewPromptEmbed,
  buildCommissionReviewPromptRow,
  parseCommissionCustomerReviewSubmission,
  parseCommissionStaffSubmission
} = require('../utils/commissionReviewUi');
const {
  buildPollPresentation,
  getPollByMessageId,
  togglePollVote
} = require('../utils/pollScheduler');
const {
  consumePollDraft,
  getPollDraft,
  publishPollFromDraft
} = require('../utils/pollCreation');
const {
  WELCOME_WAVE_CUSTOM_ID,
  buildWelcomeWaveRow,
  getWaveCountFromMessage
} = require('../utils/welcomeUi');

const closeTimers = new Map();

function isUnknownInteractionError(error) {
  return error?.code === 10062 || /unknown interaction/i.test(String(error?.message ?? ''));
}

async function sendCommandErrorResponse(interaction) {
  const payload = {
    content: 'There was an error while executing this command!',
    flags: [MessageFlags.Ephemeral]
  };

  try {
    if (interaction.replied || interaction.deferred) {
      await interaction.followUp(payload);
    } else {
      await interaction.reply(payload);
    }
  } catch (error) {
    if (!isUnknownInteractionError(error)) {
      throw error;
    }
  }
}

async function handleCloseRequestDecision(interaction, client, state, status) {
  clearTimeout(state.timer);
  closeTimers.delete(interaction.channelId);

  await interaction.update({
    embeds: [
      buildTicketCloseRequestEmbed({
        requesterId: state.requesterId,
        closeAt: state.closeAt,
        state: status
      })
    ],
    components: []
  });

  if (status === 'accepted') {
    ticketUtil
      .closeTicketChannel(
        client,
        interaction.channel,
        interaction.user,
        `Close request accepted by ${interaction.user.tag}. Reason: ${state.reason}`
      )
      .catch(() => {});
  }
}

module.exports = {
  name: Events.InteractionCreate,
  async execute(interaction, client) {
    if (interaction.isChatInputCommand()) {
      const command = client.commands.get(interaction.commandName);
      if (!command) return;
      try {
        await command.execute(interaction, client);
      } catch (error) {
        console.error(error);
        await sendCommandErrorResponse(interaction);
      }
    } else if (interaction.isRoleSelectMenu()) {
      if (!interaction.customId.startsWith('poll_ping_select_')) {
        return;
      }

      const draftId = interaction.customId.replace('poll_ping_select_', '');
      const draft = getPollDraft(draftId);
      if (!draft) {
        return interaction.reply({
          content: 'This poll setup expired.',
          flags: [MessageFlags.Ephemeral]
        });
      }

      if (draft.userId !== interaction.user.id) {
        return interaction.reply({
          content: 'Only the poll creator can finish this setup. Please run /poll create again if needed.',
          flags: [MessageFlags.Ephemeral]
        });
      }

      const roleId = interaction.values?.[0] ?? null;
      consumePollDraft(draftId);
      await interaction.deferUpdate();

      const result = await publishPollFromDraft(client ?? interaction.client, draft, roleId).catch((error) => {
        console.error('Failed to publish poll from draft:', error);
        return null;
      });

      if (!result) {
        return interaction.editReply({
          content: 'Failed to create that poll.',
          components: []
        });
      }

      await interaction.editReply({
        content: `Poll created. It ends <t:${Math.floor(draft.endAt / 1000)}:f>.`,
        components: []
      });
    } else if (interaction.isButton()) {
      if (interaction.customId.startsWith('open_ticket_')) {
        const type = normalizeTicketType(interaction.customId.replace('open_ticket_', ''));
        const definition = getTicketTypeDefinition(type);

        if (!definition) {
          return interaction.reply({
            content: 'That ticket type is no longer available. Please use Support, Bug Report, or Commission.',
            flags: [MessageFlags.Ephemeral]
          });
        }

        await interaction.showModal(buildTicketModal(type));
      } else if (interaction.customId === 'ticket_close') {
        const ticket = ticketUtil.getTicket(interaction.channelId);
        if (!ticket) {
          return interaction.reply({
            content: 'This is not a ticket channel.',
            flags: [MessageFlags.Ephemeral]
          });
        }

        await interaction.reply({ embeds: [buildTicketClosedEmbed(interaction.user)] });
        await ticketUtil.closeTicketChannel(client, interaction.channel, interaction.user, 'Closed via ticket button.');
      } else if (interaction.customId === 'accept_close' || interaction.customId === 'deny_close') {
        const state = closeTimers.get(interaction.channelId);
        if (!state) {
          return interaction.reply({
            content: 'This close request is no longer active.',
            flags: [MessageFlags.Ephemeral]
          });
        }

        await handleCloseRequestDecision(interaction, client, state, interaction.customId === 'accept_close' ? 'accepted' : 'denied');
      } else if (interaction.customId.startsWith('poll_vote_')) {
        const match = interaction.customId.match(/^poll_vote_(\d+)_(\d+)$/);
        if (!match) {
          return interaction.reply({
            content: 'That poll button is no longer valid.',
            flags: [MessageFlags.Ephemeral]
          });
        }

        const [, messageId, optionIndexRaw] = match;
        const poll = getPollByMessageId(messageId);
        if (!poll) {
          return interaction.reply({
            content: 'This poll is no longer available.',
            flags: [MessageFlags.Ephemeral]
          });
        }

        if (Number(poll.ended) === 1) {
          return interaction.reply({
            content: 'This poll has already concluded.',
            flags: [MessageFlags.Ephemeral]
          });
        }

        const optionIndex = Number(optionIndexRaw);
        if (!Number.isInteger(optionIndex) || optionIndex < 0 || optionIndex >= poll.options.length) {
          return interaction.reply({
            content: 'That poll option is no longer valid.',
            flags: [MessageFlags.Ephemeral]
          });
        }

        togglePollVote(messageId, interaction.user.id, optionIndex);
        const presentation = buildPollPresentation(poll, { concluded: false });

        await interaction.update({
          embeds: [presentation.embed],
          components: presentation.components
        });
      } else if (interaction.customId.startsWith('poll_ping_skip_')) {
        const draftId = interaction.customId.replace('poll_ping_skip_', '');
        const draft = getPollDraft(draftId);
        if (!draft) {
          return interaction.reply({
            content: 'This poll setup expired.',
            flags: [MessageFlags.Ephemeral]
          });
        }

        if (draft.userId !== interaction.user.id) {
          return interaction.reply({
            content: 'Only the poll creator can finish this setup.',
            flags: [MessageFlags.Ephemeral]
          });
        }

        consumePollDraft(draftId);
        await interaction.deferUpdate();

        const result = await publishPollFromDraft(client ?? interaction.client, draft, null).catch((error) => {
          console.error('Failed to publish poll from draft:', error);
          return null;
        });

        if (!result) {
          return interaction.editReply({
            content: 'Failed to create that poll.',
            components: []
          });
        }

        await interaction.editReply({
          content: `Poll created. It ends <t:${Math.floor(draft.endAt / 1000)}:f>.`,
          components: []
        });
      } else if (interaction.customId === WELCOME_WAVE_CUSTOM_ID) {
        const currentCount = getWaveCountFromMessage(interaction.message);
        await interaction.update({
          components: [buildWelcomeWaveRow(currentCount + 1)]
        });
      } else if (interaction.customId.startsWith('review_plugin_info_')) {
        const reviewId = interaction.customId.replace('review_plugin_info_', '');
        const review = db.prepare('SELECT * FROM reviews WHERE id = ?').get(reviewId);

        if (!review) {
          return interaction.reply({
            content: 'That review is no longer available.',
            flags: [MessageFlags.Ephemeral]
          });
        }

        return interaction.reply({
          embeds: [buildPluginReviewFollowupEmbed(review.plugin, 'info')],
          flags: [MessageFlags.Ephemeral]
        });
      } else if (interaction.customId.startsWith('review_plugin_order_')) {
        const reviewId = interaction.customId.replace('review_plugin_order_', '');
        const review = db.prepare('SELECT * FROM reviews WHERE id = ?').get(reviewId);

        if (!review) {
          return interaction.reply({
            content: 'That review is no longer available.',
            flags: [MessageFlags.Ephemeral]
          });
        }

        return interaction.reply({
          embeds: [buildPluginReviewFollowupEmbed(review.plugin, 'order')],
          flags: [MessageFlags.Ephemeral]
        });
      } else if (interaction.customId.startsWith('commission_review_portfolio_')) {
        return interaction.reply({
          embeds: [buildCommissionPortfolioFollowupEmbed()],
          flags: [MessageFlags.Ephemeral]
        });
      } else if (interaction.customId.startsWith('commission_review_open_')) {
        const promptId = interaction.customId.replace('commission_review_open_', '');
        const prompt = db.prepare('SELECT * FROM commission_review_prompts WHERE id = ?').get(promptId);

        if (!prompt || prompt.disabled) {
          return interaction.reply({
            content: 'That commission review prompt is no longer available.',
            flags: [MessageFlags.Ephemeral]
          });
        }

        if (prompt.customer_id !== interaction.user.id) {
          return interaction.reply({
            content: 'Only the invited customer can leave this review.',
            flags: [MessageFlags.Ephemeral]
          });
        }

        await interaction.showModal(buildCommissionCustomerReviewModal(promptId));
      } else if (interaction.customId.startsWith('suggest_')) {
        const voteType = interaction.customId.split('_')[1];
        const suggestionId = interaction.message.id;
        const userId = interaction.user.id;
        const suggestion = db.prepare('SELECT * FROM suggestions WHERE message_id = ?').get(suggestionId);

        if (!suggestion) {
          return interaction.reply({
            content: 'This suggestion is no longer available.',
            flags: [MessageFlags.Ephemeral]
          });
        }

        if (suggestion.status !== 'PENDING') {
          return interaction.reply({
            content: 'This suggestion has already been moderated.',
            flags: [MessageFlags.Ephemeral]
          });
        }

        const existingVote = db
          .prepare('SELECT vote_type FROM suggestion_votes WHERE suggestion_id = ? AND user_id = ?')
          .get(suggestionId, userId);

        if (existingVote) {
          if (existingVote.vote_type === voteType) {
            db.prepare('DELETE FROM suggestion_votes WHERE suggestion_id = ? AND user_id = ?').run(
              suggestionId,
              userId
            );
          } else {
            db.prepare('UPDATE suggestion_votes SET vote_type = ? WHERE suggestion_id = ? AND user_id = ?').run(
              voteType,
              suggestionId,
              userId
            );
          }
        } else {
          db.prepare(
            'INSERT INTO suggestion_votes (suggestion_id, user_id, vote_type) VALUES (?, ?, ?)'
          ).run(suggestionId, userId, voteType);
        }

        const upCount = db
          .prepare('SELECT COUNT(*) as count FROM suggestion_votes WHERE suggestion_id = ? AND vote_type = ?')
          .get(suggestionId, 'upvote').count;
        const downCount = db
          .prepare('SELECT COUNT(*) as count FROM suggestion_votes WHERE suggestion_id = ? AND vote_type = ?')
          .get(suggestionId, 'downvote').count;
        const avatarUser = suggestion.user_avatar_url
          ? null
          : await client.users.fetch(suggestion.user_id).catch(() => null);
        const avatarUrl = suggestion.user_avatar_url || avatarUser?.displayAvatarURL({ extension: 'png', size: 256 }) || null;

        await interaction.update({
          embeds: [
            buildSuggestionEmbed({
              status: 'pending',
              content: suggestion.content,
              avatarUrl,
              upvotes: upCount,
              downvotes: downCount
            })
          ],
          components: [buildSuggestionButtonRow({ upvotes: upCount, downvotes: downCount })]
        });
      }
    } else if (interaction.isModalSubmit()) {
      if (interaction.customId.startsWith('modal_ticket_')) {
        const type = normalizeTicketType(interaction.customId.replace('modal_ticket_', ''));
        const definition = getTicketTypeDefinition(type);
        if (!definition) {
          return interaction.reply({
            content: 'That ticket type is no longer available. Please use Support, Bug Report, or Commission.',
            flags: [MessageFlags.Ephemeral]
          });
        }

        const inquiryData = parseTicketSubmission(type, interaction);
        await interaction.reply({ content: 'Creating your ticket...', flags: [MessageFlags.Ephemeral] });
        try {
          const { channel, ticketNumber } = await ticketUtil.createTicket(
            interaction.guild,
            interaction.user,
            type,
            inquiryData
          );
          channel.setTopic(interaction.user.id);
          const createdEmbeds = buildTicketCreatedEmbeds(type, interaction.user, ticketNumber, inquiryData);
          await channel.send({
            content: `<@&${config.ROLES.SN_TEAM}> | ${interaction.user}`,
            embeds: createdEmbeds,
            components: [buildTicketCloseButtonRow()]
          });
          await ticketUtil.updateAllTicketPanels(client).catch(() => {});
          await interaction.editReply({ content: `Ticket created: ${channel}` });
        } catch (error) {
          console.error(error);
          await interaction.editReply({ content: 'Failed to create ticket.' });
        }
      } else if (interaction.customId === 'modal_review_submit') {
        const ownedPlugins = collectOwnedPlugins(interaction.member);
        const parsed = parsePluginReviewSubmission(interaction, ownedPlugins);
        if (!parsed.ok) {
          return interaction.reply({
            content: parsed.message,
            flags: [MessageFlags.Ephemeral]
          });
        }

        const existingReview = db.prepare(
          'SELECT id FROM reviews WHERE kind = ? AND author_id = ? AND plugin = ?'
        ).get('PLUGIN', interaction.user.id, parsed.review.plugin);

        if (existingReview) {
          return interaction.reply({
            content: `You have already submitted a review for **${parsed.review.plugin}**.`,
            flags: [MessageFlags.Ephemeral]
          });
        }

        const pluginRoleId = config.ROLES.PLUGINS[parsed.review.plugin];
        const reviewerAvatarUrl = interaction.user.displayAvatarURL({ extension: 'png', size: 256 });
        const reviewChannel = client.channels.cache.get(config.CHANNELS.REVIEWS);

        if (!reviewChannel) {
          return interaction.reply({
            content: 'The reviews channel is not configured.',
            flags: [MessageFlags.Ephemeral]
          });
        }

        const result = db
          .prepare(
            `
              INSERT INTO reviews (
                kind,
                author_id,
                author_tag,
                author_avatar_url,
                plugin,
                plugin_role_id,
                stars,
                text,
                created_at,
                posted_channel_id
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `
          )
          .run(
            'PLUGIN',
            interaction.user.id,
            interaction.user.username,
            reviewerAvatarUrl,
            parsed.review.plugin,
            pluginRoleId || null,
            parsed.review.rating,
            parsed.review.text,
            Date.now(),
            reviewChannel.id
          );

        const reviewId = String(result.lastInsertRowid);
        const publicEmbed = buildPluginPublicReviewEmbed({
          reviewerId: interaction.user.id,
          reviewerAvatarUrl,
          pluginName: parsed.review.plugin,
          pluginRoleId,
          rating: parsed.review.rating,
          text: parsed.review.text
        });

        await reviewChannel.send({
          embeds: [publicEmbed],
          components: [buildPluginReviewButtonRow(reviewId, parsed.review.plugin)]
        });

        await interaction.reply({
          content: 'Your review has been posted.',
          flags: [MessageFlags.Ephemeral]
        });
      } else if (interaction.customId === 'modal_commission_review_staff') {
        const parsed = parseCommissionStaffSubmission(interaction);
        if (!parsed.ok) {
          return interaction.reply({
            content: parsed.message,
            flags: [MessageFlags.Ephemeral]
          });
        }

        const customer = await client.users.fetch(parsed.selection.customerId).catch(() => null);
        if (!customer) {
          return interaction.reply({
            content: 'That customer could not be found.',
            flags: [MessageFlags.Ephemeral]
          });
        }

        const promptId = `${Date.now()}_${interaction.user.id}`;
        const promptEmbed = buildCommissionReviewPromptEmbed({
          customerId: customer.id,
          customerAvatarUrl: customer.displayAvatarURL({ extension: 'png', size: 256 }),
          serviceName: parsed.selection.serviceName,
          serviceRoleId: parsed.selection.serviceRoleId
        });
        const promptRow = buildCommissionReviewPromptRow(promptId);

        const promptMessage = await interaction.channel.send({
          content: `${customer}`,
          embeds: [promptEmbed],
          components: [promptRow]
        });

        db.prepare(
          `
            INSERT INTO commission_review_prompts (
              id,
              channel_id,
              message_id,
              staff_id,
              customer_id,
              customer_tag,
              customer_avatar_url,
              service,
              service_role_id,
              created_at,
              disabled
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `
        ).run(
          promptId,
          interaction.channel.id,
          promptMessage.id,
          interaction.user.id,
          customer.id,
          customer.tag || customer.username,
          customer.displayAvatarURL({ extension: 'png', size: 256 }),
          parsed.selection.serviceName,
          parsed.selection.serviceRoleId,
          Date.now(),
          0
        );

        await interaction.reply({
          content: 'Commission review prompt posted.',
          flags: [MessageFlags.Ephemeral]
        });
      } else if (interaction.customId.startsWith('modal_commission_review_')) {
        const promptId = interaction.customId.replace('modal_commission_review_', '');
        const prompt = db.prepare('SELECT * FROM commission_review_prompts WHERE id = ?').get(promptId);

        if (!prompt) {
          return interaction.reply({
            content: 'That commission review prompt is no longer available.',
            flags: [MessageFlags.Ephemeral]
          });
        }

        if (prompt.disabled) {
          return interaction.reply({
            content: 'That commission review has already been submitted.',
            flags: [MessageFlags.Ephemeral]
          });
        }

        if (prompt.customer_id !== interaction.user.id) {
          return interaction.reply({
            content: 'Only the invited customer can submit this review.',
            flags: [MessageFlags.Ephemeral]
          });
        }

        const parsed = parseCommissionCustomerReviewSubmission(interaction);
        if (!parsed.ok) {
          return interaction.reply({
            content: parsed.message,
            flags: [MessageFlags.Ephemeral]
          });
        }

        const customer = interaction.user;
        const reviewChannel = client.channels.cache.get(config.CHANNELS.REVIEWS);
        if (!reviewChannel) {
          return interaction.reply({
            content: 'The reviews channel is not configured.',
            flags: [MessageFlags.Ephemeral]
          });
        }

        const result = db
          .prepare(
            `
              INSERT INTO reviews (
                kind,
                author_id,
                author_tag,
                author_avatar_url,
                service,
                service_role_id,
                stars,
                text,
                created_at,
                posted_channel_id,
                prompt_id,
                customer_id,
                customer_tag,
                customer_avatar_url
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `
          )
          .run(
            'COMMISSION',
            customer.id,
            customer.username,
            customer.displayAvatarURL({ extension: 'png', size: 256 }),
            prompt.service,
            prompt.service_role_id,
            parsed.review.rating,
            parsed.review.text,
            Date.now(),
            reviewChannel.id,
            prompt.id,
            customer.id,
            customer.tag || customer.username,
            customer.displayAvatarURL({ extension: 'png', size: 256 })
          );

        const reviewId = String(result.lastInsertRowid);
        const reviewEmbed = buildCommissionPublicReviewEmbed({
          customerId: customer.id,
          customerAvatarUrl: customer.displayAvatarURL({ extension: 'png', size: 256 }),
          serviceName: prompt.service,
          serviceRoleId: prompt.service_role_id,
          rating: parsed.review.rating,
          text: parsed.review.text
        });

        await reviewChannel.send({
          embeds: [reviewEmbed],
          components: [buildCommissionReviewButtonRow(reviewId)]
        });

        db.prepare(
          'UPDATE commission_review_prompts SET disabled = 1, used_at = ? WHERE id = ?'
        ).run(Date.now(), prompt.id);

        const promptChannel = await client.channels.fetch(prompt.channel_id).catch(() => null);
        if (promptChannel && promptChannel.isTextBased()) {
          const promptMessage = await promptChannel.messages.fetch(prompt.message_id).catch(() => null);
          if (promptMessage) {
            await promptMessage.edit({
              components: [buildCommissionReviewPromptRow(prompt.id, { disabled: true })]
            }).catch(() => {});
          }
        }

        await interaction.reply({
          content: 'Your commission review has been posted.',
          flags: [MessageFlags.Ephemeral]
        });
      }
    }
  },
  closeTimers
};
