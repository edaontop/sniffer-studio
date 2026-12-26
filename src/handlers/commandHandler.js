const fs = require('fs');
const path = require('path');
const { REST, Routes } = require('discord.js');
const config = require('../config/config');

module.exports = (client) => {
  const commands = [];
  const restrictedCommands = [];
  const commandsPath = path.join(__dirname, '../commands');

  fs.readdirSync(commandsPath).forEach((category) => {
    const categoryPath = path.join(commandsPath, category);
    if (!fs.lstatSync(categoryPath).isDirectory()) return;

    fs.readdirSync(categoryPath).forEach((file) => {
      const command = require(path.join(categoryPath, file));
      if ('data' in command && 'execute' in command) {
        client.commands.set(command.data.name, command);
        commands.push(command.data.toJSON());
        if (command.requiredRole) {
          restrictedCommands.push({ name: command.data.name, requiredRole: command.requiredRole });
        }
      }
    });
  });

  const rest = new REST({ version: '10' }).setToken(process.env.TOKEN);

  (async () => {
    try {
      console.log(`Started refreshing ${commands.length} application (/) commands.`);

      const data = await rest.put(
        Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID),
        { body: commands },
      );

      console.log(`Successfully reloaded ${data.length} application (/) commands.`);

      if (restrictedCommands.length > 0) {
        const permissions = [];
        for (const cmd of restrictedCommands) {
          const registered = data.find((c) => c.name === cmd.name);
          if (!registered) continue;

          const roleId = cmd.requiredRole === 'management'
            ? config.PERMISSIONS.managementRoleId
            : config.PERMISSIONS.staffRoleId;

          if (!roleId) {
            console.warn(`No role ID configured for ${cmd.requiredRole} command /${cmd.name}`);
            continue;
          }

          permissions.push({
            id: registered.id,
            permissions: [
              { id: roleId, type: 1, permission: true }
            ]
          });
        }

        if (permissions.length > 0) {
          await rest.put(
            Routes.applicationGuildCommandsPermissions(process.env.CLIENT_ID, process.env.GUILD_ID),
            { body: permissions }
          );
          console.log(`Updated permissions for ${permissions.length} restricted command(s).`);
        }
      }
    } catch (error) {
      console.error(error);
    }
  })();
};
