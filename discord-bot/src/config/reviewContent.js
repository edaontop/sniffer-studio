module.exports = {
  PLUGINS: {
    EXPLOITSNIFFER: {
      info: {
        title: "ExploitSniffer - Information",
        description: "**ExploitSniffer** (EPS) is an **anti-packet exploit** plugin built for Minecraft **proxies**, created to protect Velocity networks from **malicious traffic** before it even reaches your **backend** servers. It **detects** and **blocks** common threats such as join floods, malformed packets, suspicious connection patterns, and abusive plugin messaging, all while keeping the **proxy stable** under load.\n\n**ExploitSniffer includes** proxy-side packet inspection, connection flood detection, plugin message channel protection, packet capture and logging, configurable protection profiles, real-time alerts, and built-in update management. It also **provides** detailed **packet session recording**, allowing traffic to be **reviewed** later through an external viewer by **our team**.",
        fields: [
          {
            name: "Total Reviews",
            value: "16",
            inline: true
          },
          {
            name: "Total Orders",
            value: "17",
            inline: true
          }
        ],
        color: 0x1ec70f,
        footer: {
          text: "SN Management",
          iconURL: process.env.LOGO_URL || 'https://example.com/logo.png'
        }
      },
      order: {
        description: "**↯ BUY BELOW ↯**\n\n> **[Website](https://www.snifferstudio.net/exploitsniffer/)**\n> **[BuiltByBit](https://www.builtbybit.com/)**\n> **[PolyMarket](https://polymarket.com)**",
        color: 0x1ec70f,
        footer: {
          text: "SN Management",
          iconURL: process.env.LOGO_URL || 'https://example.com/logo.png'
        }
      }
    }
  },
  COMMISSION: {
    PORTFOLIO_URL: 'https://www.portfolio.snifferstudio.net/',
    ORDER_URL: ''
  }
};
