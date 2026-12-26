require('dotenv').config();
const { Client, GatewayIntentBits, Collection } = require('discord.js');
const fs = require('fs');
const path = require('path');
const config = require('./config/config');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildPresences,
    GatewayIntentBits.DirectMessages,
  ],
});

client.commands = new Collection();

const handlerPath = path.join(__dirname, 'handlers');
fs.readdirSync(handlerPath).forEach((file) => {
  require(path.join(handlerPath, file))(client);
});

client.login(process.env.TOKEN);
