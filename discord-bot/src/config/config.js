module.exports = {

  TOKEN: process.env.TOKEN,
  GUILD_ID: process.env.GUILD_ID,

  ROLES: {
    SN_MANAGEMENT: "100000000000000001",
    SN_ADMIN: "100000000000000002",
    SN_TEAM: "100000000000000003",
    CUSTOMER: "100000000000000004",
    MEMBER: "100000000000000005",
    COMMISSION_SERVICES: {
      MINECRAFT_PLUGIN_DEVELOPMENT: {
        label: "Minecraft Plugin Development",
        roleId: "100000000000000006"
      },
      DISCORD_BOT_DEVELOPMENT: {
        label: "Discord Bot Development",
        roleId: "100000000000000007"
      },
      MINECRAFT_DATA_PACK_DEVELOPMENT: {
        label: "Minecraft Data Pack Development",
        roleId: "100000000000000008"
      },
      MINECRAFT_MOD_DEVELOPMENT: {
        label: "Minecraft Mod Development",
        roleId: "100000000000000009"
      },
      MINECRAFT_DISCORD_SERVER_SETUP: {
        label: "Minecraft/Discord Server Setup",
        roleId: "100000000000000010"
      }
    },
    PLUGINS: {
      EXPLOITSNIFFER: "100000000000000011",
    }
  },

  CHANNELS: {
    WELCOME: "100000000000000012",
    LOGS: "100000000000000013",
    SUGGESTIONS: "100000000000000014",
    REVIEWS: "100000000000000015",
    CONTACT_US: "100000000000000016",
    TICKET_CATEGORIES: {
      SUPPORT: "100000000000000017",
      BUG_REPORT: "100000000000000018",
      COMMISSION: "100000000000000019",
      MANAGEMENT: "100000000000000020"
    }
  },

  LINKS: {
    TOS: "https://snifferstudio.com/tos",
    LOGO_URL: process.env.LOGO_URL || 'https://example.com/logo.png',
    TICKET_BANNER_URL: process.env.LOGO_URL || 'https://example.com/logo.png'
  },

  PERMISSIONS: {
    staffRoleId: process.env.STAFF_ROLE_ID || "100000000000000003",
    managementRoleId: process.env.MANAGEMENT_ROLE_ID || "100000000000000001",
  },
};
