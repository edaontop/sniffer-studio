const { Events } = require('discord.js');
const { restoreScheduledPolls } = require('../utils/pollScheduler');
const { updateAllTicketPanels } = require('../utils/tickets');

module.exports = {
  name: Events.ClientReady,
  once: true,
  async execute(client) {
    console.log(`Ready! Logged in as ${client.user.tag}`);
    await restoreScheduledPolls(client).catch((error) => {
      console.error('Failed to restore poll schedules:', error);
    });

    await updateAllTicketPanels(client).catch((error) => {
      console.error('Failed to update ticket panels on startup:', error);
    });

    setInterval(() => {
      updateAllTicketPanels(client).catch((error) => {
        console.error('Failed to update ticket panels:', error);
      });
    }, 5 * 60 * 1000);
  },
};
