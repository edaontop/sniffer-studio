function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatTimestamp(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return 'Unknown';
  }

  const day = date.getDate();
  const month = date.getMonth() + 1;
  const year = date.getFullYear();
  const hour = date.getHours();
  const minute = String(date.getMinutes()).padStart(2, '0');
  const second = String(date.getSeconds()).padStart(2, '0');

  return `${day}. ${month}. ${year} ${hour}:${minute}:${second}`;
}

function normalizeCollection(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  if (typeof value.values === 'function') return Array.from(value.values());
  return [];
}

function normalizeColor(color) {
  if (typeof color === 'number' && Number.isFinite(color)) {
    return `#${color.toString(16).padStart(6, '0')}`;
  }

  if (typeof color === 'string' && color.trim()) {
    return color.trim();
  }

  return '#4f545c';
}

function renderTextContent(value) {
  return escapeHtml(value ?? '')
    .replace(/&lt;@!?(\d+)&gt;/g, '<span class="mention mention-user">&lt;@$1&gt;</span>')
    .replace(/&lt;@&(\d+)&gt;/g, '<span class="mention mention-role">&lt;@$1&gt;</span>')
    .replace(/&lt;#(\d+)&gt;/g, '<span class="mention mention-channel">&lt;#$1&gt;</span>')
    .replace(/\n/g, '<br>');
}

function normalizeComponent(component) {
  if (!component) return null;
  if (typeof component.toJSON === 'function') {
    return component.toJSON();
  }

  return component;
}

function renderEmoji(emoji) {
  if (!emoji) return '';

  if (emoji.id) {
    const extension = emoji.animated ? 'gif' : 'png';
    const alt = escapeHtml(emoji.name || 'emoji');
    return `<img class="button-emoji" src="https://cdn.discordapp.com/emojis/${emoji.id}.${extension}?size=24&quality=lossless" alt="${alt}">`;
  }

  if (emoji.name) {
    return `<span class="button-emoji unicode">${escapeHtml(emoji.name)}</span>`;
  }

  return '';
}

function buttonStyleClass(style) {
  switch (style) {
    case 1:
      return 'primary';
    case 2:
      return 'secondary';
    case 3:
      return 'success';
    case 4:
      return 'danger';
    case 5:
      return 'link';
    default:
      return 'secondary';
  }
}

function renderButton(component) {
  const button = normalizeComponent(component);
  if (!button) return '';

  const label = escapeHtml(button.label || button.url || 'Button');
  const emoji = renderEmoji(button.emoji);
  const styleClass = buttonStyleClass(button.style);
  const disabled = button.disabled ? ' disabled' : '';

  return `
    <span class="button ${styleClass}${disabled}">
      ${emoji}
      <span class="button-label">${label}</span>
    </span>
  `;
}

function renderActionRow(row) {
  const actionRow = normalizeComponent(row);
  const components = normalizeCollection(actionRow?.components);
  if (components.length === 0) return '';

  const buttons = components.map(renderButton).filter(Boolean).join('');
  if (!buttons) return '';

  return `<div class="message-buttons">${buttons}</div>`;
}

function renderEmbedFields(fields = []) {
  const items = normalizeCollection(fields);
  if (items.length === 0) return '';

  return `
    <div class="embed-fields">
      ${items
        .map(
          (field) => `
            <div class="embed-field${field.inline ? ' inline' : ''}">
              <div class="embed-field-name">${escapeHtml(field.name)}</div>
              <div class="embed-field-value">${renderTextContent(field.value)}</div>
            </div>
          `
        )
        .join('')}
    </div>
  `;
}

function renderEmbed(embed) {
  const fields = renderEmbedFields(embed.fields);
  const title = embed.title ? `<div class="embed-title">${escapeHtml(embed.title)}</div>` : '';
  const description = embed.description
    ? `<div class="embed-description">${renderTextContent(embed.description)}</div>`
    : '';
  const footer = embed.footer?.text
    ? `<div class="embed-footer">${escapeHtml(embed.footer.text)}</div>`
    : '';
  const author = embed.author?.name
    ? `<div class="embed-author">${escapeHtml(embed.author.name)}</div>`
    : '';
  const color = normalizeColor(embed.color);

  return `
    <section class="embed" style="--embed-color: ${color};">
      ${author}
      ${title}
      ${description}
      ${fields}
      ${footer}
    </section>
  `;
}

function renderAttachment(attachment) {
  const name = escapeHtml(attachment.name || 'attachment');
  const url = escapeHtml(attachment.url || '#');
  return `<a class="attachment" href="${url}" target="_blank" rel="noreferrer noopener">${name}</a>`;
}

function renderMessage(message) {
  const author = message.author ?? {};
  const avatarUrl =
    typeof author.displayAvatarURL === 'function'
      ? author.displayAvatarURL({ extension: 'png', size: 64 })
      : author.displayAvatarURL || author.avatarURL || '';
  const username = escapeHtml(author.globalName || author.displayName || author.username || author.tag || 'Unknown');
  const discriminator = author.discriminator && author.discriminator !== '0' ? `#${escapeHtml(author.discriminator)}` : '';
  const timestamp = formatTimestamp(message.createdAt || message.createdTimestamp);
  const content = renderTextContent(message.content || '');
  const attachments = normalizeCollection(message.attachments).map(renderAttachment).join('');
  const embeds = normalizeCollection(message.embeds).map(renderEmbed).join('');
  const components = normalizeCollection(message.components).map(renderActionRow).join('');
  const botBadge = author.bot ? '<span class="badge bot">BOT</span>' : '';
  const avatarMarkup = avatarUrl
    ? `<img class="avatar" src="${escapeHtml(avatarUrl)}" alt="${username}">`
    : `<div class="avatar fallback">${escapeHtml((username[0] || '?').toUpperCase())}</div>`;

  return `
    <article class="message">
      ${avatarMarkup}
      <div class="message-body">
        <div class="message-meta">
          <span class="message-author">${username}${discriminator}</span>
          ${botBadge}
          <span class="message-timestamp">${escapeHtml(timestamp)}</span>
        </div>
        ${content ? `<div class="message-content">${content}</div>` : ''}
        ${attachments ? `<div class="message-attachments">${attachments}</div>` : ''}
        ${embeds}
        ${components}
      </div>
    </article>
  `;
}

function renderTicketTranscriptHtml({
  guildName = 'Unknown Guild',
  guildIconUrl = '',
  channelName = 'unknown-channel',
  ticketType = 'Ticket',
  ticketId,
  ticketCreator = 'Unknown',
  ticketCreatedAt,
  openedAt,
  closedAt,
  closedBy,
  closedByAvatarUrl = '',
  closeReason,
  messages = []
}) {
  const openedTimestamp = ticketCreatedAt ?? openedAt ?? null;
  const messageList = [...messages]
    .sort((a, b) => {
      const aTime = new Date(a.createdAt || a.createdTimestamp || 0).getTime();
      const bTime = new Date(b.createdAt || b.createdTimestamp || 0).getTime();
      return aTime - bTime;
    })
    .map(renderMessage)
    .join('');

  const renderedMessages =
    messageList ||
    '<div class="empty-state">No messages were captured for this transcript.</div>';

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${escapeHtml(guildName)} - ${escapeHtml(ticketType)}${ticketId != null ? ` #${escapeHtml(ticketId)}` : ''} transcript</title>
    <style>
      :root {
        color-scheme: dark;
        --bg: #313338;
        --panel: #2b2d31;
        --panel-2: #1e1f22;
        --text: #dbdee1;
        --muted: #949ba4;
        --border: #3f4147;
        --accent: #5865f2;
        --success: #23a55a;
        --danger: #ed4245;
        --secondary: #4f5660;
      }

      * {
        box-sizing: border-box;
      }

      body {
        margin: 0;
        font-family: "Whitney", "Segoe UI", Arial, sans-serif;
        background: var(--bg);
        color: var(--text);
        min-height: 100vh;
      }

      .shell {
        width: 100%;
        max-width: 1000px;
        margin: 0 auto;
        padding: 0 16px 24px;
      }

      .server-bar {
        display: flex;
        align-items: center;
        gap: 12px;
        background: var(--panel-2);
        padding: 10px 16px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.03);
        box-shadow: inset 0 -1px 0 rgba(0, 0, 0, 0.18);
      }

      .server-brand {
        display: flex;
        align-items: center;
        gap: 12px;
        min-width: 0;
      }

      .server-icon {
        width: 36px;
        height: 36px;
        border-radius: 8px;
        background: #404249;
        overflow: hidden;
        flex: 0 0 auto;
      }

      .server-icon img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
      }

      .server-icon.fallback {
        display: grid;
        place-items: center;
        color: white;
        font-size: 16px;
        font-weight: 800;
      }

      .server-name {
        min-width: 0;
        color: #f2f3f5;
        font-size: 24px;
        line-height: 1.1;
        font-weight: 700;
        letter-spacing: -0.01em;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .header-stamp {
        padding: 10px 0 0;
        text-align: right;
        font-size: 13px;
        color: var(--muted);
      }

      .timeline {
        width: 100%;
      }

      .message {
        display: grid;
        grid-template-columns: 48px minmax(0, 1fr);
        gap: 12px;
        padding: 12px 0;
      }

      .avatar {
        width: 48px;
        height: 48px;
        border-radius: 50%;
        object-fit: cover;
        background: #404249;
      }

      .avatar.fallback {
        display: grid;
        place-items: center;
        color: white;
        font-weight: 700;
      }

      .message-meta {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
        margin-bottom: 4px;
      }

      .message-author {
        font-size: 15px;
        font-weight: 700;
        color: #f2f3f5;
      }

      .message-timestamp {
        font-size: 12px;
        color: var(--muted);
      }

      .badge {
        display: inline-flex;
        align-items: center;
        border-radius: 999px;
        padding: 2px 7px;
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.04em;
      }

      .badge.bot {
        background: #5865f2;
        color: white;
      }

      .message-content {
        font-size: 15px;
        line-height: 1.45;
        color: var(--text);
        white-space: normal;
        word-break: break-word;
      }

      .mention {
        display: inline-block;
        padding: 0 4px;
        border-radius: 4px;
        background: rgba(88, 101, 242, 0.28);
        color: #cdd1ff;
      }

      .mention-role,
      .mention-channel {
        background: rgba(88, 101, 242, 0.18);
      }

      .message-attachments {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
        margin-top: 10px;
      }

      .attachment {
        text-decoration: none;
        color: #c9d1ff;
        background: rgba(88, 101, 242, 0.14);
        border: 1px solid rgba(88, 101, 242, 0.25);
        padding: 6px 10px;
        border-radius: 999px;
        font-size: 12px;
      }

      .embed {
        --embed-color: #5865f2;
        margin-top: 8px;
        background: #2b2d31;
        border-left: 4px solid var(--embed-color);
        border-radius: 4px;
        padding: 12px 14px 10px;
        box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.04);
        width: 100%;
        max-width: 720px;
      }

      .embed-author,
      .embed-footer {
        font-size: 12px;
        color: var(--muted);
      }

      .embed-title {
        font-size: 15px;
        font-weight: 700;
        margin-bottom: 8px;
        color: #f2f3f5;
      }

      .embed-description {
        font-size: 14px;
        line-height: 1.45;
        color: var(--text);
        white-space: normal;
      }

      .embed-fields {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
        gap: 12px;
        margin-top: 12px;
      }

      .embed-field-name {
        font-size: 12px;
        font-weight: 700;
        color: #f2f3f5;
        margin-bottom: 4px;
      }

      .embed-field-value {
        font-size: 13px;
        color: var(--text);
        line-height: 1.45;
        word-break: break-word;
      }

      .embed-footer {
        margin-top: 12px;
        padding-top: 10px;
        border-top: 1px solid rgba(255, 255, 255, 0.06);
      }

      .message-buttons {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-top: 12px;
      }

      .button {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        min-height: 32px;
        padding: 0 14px;
        border-radius: 4px;
        color: #fff;
        font-size: 14px;
        font-weight: 600;
        line-height: 1;
        text-decoration: none;
        user-select: none;
      }

      .button.primary {
        background: var(--accent);
      }

      .button.secondary {
        background: var(--secondary);
      }

      .button.success {
        background: var(--success);
      }

      .button.danger {
        background: var(--danger);
      }

      .button.link {
        background: var(--accent);
      }

      .button.disabled {
        opacity: 0.6;
      }

      .button-emoji {
        width: 16px;
        height: 16px;
        flex: 0 0 auto;
      }

      .button-emoji.unicode {
        width: auto;
        height: auto;
        font-size: 15px;
      }

      .button-label {
        display: inline-flex;
        align-items: center;
      }

      .empty-state {
        padding: 20px;
        text-align: center;
        color: var(--muted);
      }

      .ticket-footer {
        margin: 18px 0 0;
        padding: 14px 16px 12px;
        background: #111214;
        border-radius: 0 0 8px 8px;
        box-shadow: 0 18px 36px rgba(0, 0, 0, 0.22);
        width: 100%;
        max-width: 720px;
      }

      .ticket-footer-row {
        display: flex;
        align-items: center;
        gap: 10px;
        margin-bottom: 6px;
      }

      .ticket-footer-avatar {
        width: 28px;
        height: 28px;
        border-radius: 50%;
        object-fit: cover;
        background: #404249;
        flex: 0 0 auto;
      }

      .ticket-footer-avatar.fallback {
        display: grid;
        place-items: center;
        color: #fff;
        font-size: 14px;
        font-weight: 700;
      }

      .ticket-footer-line {
        font-size: 14px;
        line-height: 1.45;
      }

      .ticket-footer-label {
        font-weight: 700;
        color: #f2f3f5;
      }

      .ticket-footer-value {
        color: var(--text);
      }

      .ticket-footer-meta {
        margin-top: 8px;
        color: var(--muted);
        font-size: 12px;
      }
    </style>
  </head>
  <body>
    <main class="shell discord-transcript">
      <header class="server-bar">
        <div class="server-brand">
          ${
            guildIconUrl
              ? `<div class="server-icon"><img src="${escapeHtml(guildIconUrl)}" alt="${escapeHtml(guildName)}"></div>`
              : `<div class="server-icon fallback">${escapeHtml((guildName[0] || '?').toUpperCase())}</div>`
          }
          <div class="server-name">${escapeHtml(guildName)}</div>
        </div>
      </header>

      ${
        openedTimestamp
          ? `<div class="header-stamp">${escapeHtml(formatTimestamp(openedTimestamp))}</div>`
          : ''
      }

      <section class="timeline">
        ${renderedMessages}
      </section>

      <footer class="ticket-footer">
        <div class="ticket-footer-row">
          ${
            closedByAvatarUrl
              ? `<img class="ticket-footer-avatar" src="${escapeHtml(closedByAvatarUrl)}" alt="${escapeHtml(closedBy)}">`
              : `<div class="ticket-footer-avatar fallback">${escapeHtml((String(closedBy || '?')[0] || '?').toUpperCase())}</div>`
          }
          <div class="ticket-footer-line">
            <span class="ticket-footer-label">Ticket closed by:</span>
            <span class="ticket-footer-value"> ${escapeHtml(closedBy ?? 'Unknown')}</span>
          </div>
        </div>
        ${
          closeReason
            ? `<div class="ticket-footer-line"><span class="ticket-footer-label">Reason:</span> <span class="ticket-footer-value">${escapeHtml(closeReason)}</span></div>`
            : ''
        }
        <div class="ticket-footer-meta">Transcript generated at: ${escapeHtml(formatTimestamp(closedAt))}</div>
      </footer>
    </main>
  </body>
</html>`;
}

module.exports = {
  escapeHtml,
  formatTimestamp,
  renderTicketTranscriptHtml
};
