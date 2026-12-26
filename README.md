# Sniffer Studio bot

A Discord bot I built on commission for a game development studio. This copy has the studio's server IDs, keys and data removed.

## What it does

- **Tickets** for support, bug reports and commissions, with a panel, escalation, close requests and HTML transcripts.
- **Reviews** for plugins and commissions, with star ratings.
- **Suggestions** with voting, accepted or denied by staff.
- **Polls** that close on their own, and **giveaways** that staff end.
- **Welcome messages**, and a log of edited and deleted messages.

Built with Node.js, discord.js 14 and SQLite.

## Run it

You need Node.js and a bot from the [Discord developer portal](https://discord.com/developers/applications) with the Server Members, Message Content and Presence intents turned on.

```bash
npm install
cp .env.example .env
npm start
```

1. Put the bot's token, client ID and your server ID in `.env`.
2. Replace the role and channel IDs in `src/config/config.js` with yours. The numbers there are placeholders.
3. Change the welcome message in `src/config/embeds.js` and the product texts in `src/config/reviewContent.js`.
4. In your server, run `/setup-tickets` to post the ticket panel.

`npm test` runs the tests. `node scripts/clear-reviews.js` deletes all saved reviews.

## Folders

| Folder | What is in it |
| --- | --- |
| `src/commands` | Slash commands, grouped by feature |
| `src/events` | What happens when Discord sends an event |
| `src/utils` | Embeds, buttons, transcripts and polls |
| `src/config` | Settings and texts |
| `src/database` | The SQLite tables |
