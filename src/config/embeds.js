module.exports = {
  WELCOME: {
    color: '#1ec70f',
    description:
      '## 🐾 Welcome to Sniffer Studio!\n{member} \n\n**Check out:**\n* ℹ️ **Information:** https://discord.com/channels/100000000000000021/100000000000000022\n* 📝 **Support:** https://discord.com/channels/100000000000000021/100000000000000016\n* 🛠️ **Updates:** https://discord.com/channels/100000000000000021/100000000000000023',
    thumbnail: '{avatarUrl}',
    footer: {
      text: 'SN Management',
      iconURL:
        process.env.LOGO_URL || 'https://example.com/logo.png'
    }
  },

  TICKET_OPENED: {
    color: '#55FF55',
    title: '{type} Ticket Opened',
    description: 'Welcome {user}! {staffRole} will be with you shortly.\nInquiry: {inquiry}'
  },

  SUGGESTION: {
    color: '#00AAAA',
    title: 'New Suggestion',
    description: '{suggestion}',
    fields: [
      { name: 'Status', value: 'Pending Approval', inline: true },
      { name: 'Submitter', value: '{user}', inline: true }
    ],
    footer: { text: 'Use buttons below to vote!' }
  },

  SUGGESTION_ACCEPTED: {
    color: '#55FF55',
    statusText: 'Accepted',
    statusField: { name: 'Status', value: 'Accepted\n**Reason:** {reason}', inline: true }
  },

  SUGGESTION_DENIED: {
    color: '#FF5555',
    statusText: 'Denied',
    statusField: { name: 'Status', value: 'Denied\n**Reason:** {reason}', inline: true }
  },

  MAGIC_8BALL: {
    color: '#5555FF',
    title: 'Magic 8-Ball',
    fields: [
      { name: 'Question', value: '{question}' },
      { name: 'Answer', value: '{answer}' }
    ]
  },

  FACT: {
    color: '#55FF55',
    title: 'Minecraft Fact',
    description: '{fact}'
  },

  GIVEAWAY: {
    color: '#FF55FF',
    title: 'GIVEAWAY: {prize}',
    description: 'React with 🎉 to enter!\nEnds: {endTime}\nHosted by: {host}',
    footer: { text: 'Winners: {winnerCount}' }
  },

  GIVEAWAY_END: {
    color: '#333333',
    title: 'GIVEAWAY ENDED',
    description: 'Prize: {prize}\nWinner(s): {winners}',
    footer: { text: 'Ended at {endTime}' }
  },

  POLL: {
    color: '#00AAAA',
    title: 'Poll: {question}',
    description: '{options}',
    footer: { text: 'Poll started by {user}' }
  },

  POLL_RESULT: {
    color: '#00AAAA',
    title: 'Poll Results: {question}',
    description: '{results}',
    footer: { text: 'Poll ended' }
  }
};
