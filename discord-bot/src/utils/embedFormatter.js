const { EmbedBuilder } = require('discord.js');

const replace = (text, replacements) => {
  if (typeof text !== 'string') return text;
  let newText = text;
  for (const [key, value] of Object.entries(replacements)) {
    newText = newText.replace(new RegExp(`{${key}}`, 'g'), value);
  }
  return newText;
};

module.exports = {
  formatEmbed(template, replacements = {}) {
    const embed = new EmbedBuilder()
      .setColor(template.color || null)
      .setTitle(template.title ? replace(template.title, replacements) : null);

    if (template.description) {
      embed.setDescription(replace(template.description, replacements));
    }

    if (template.fields) {
      embed.addFields(
        template.fields.map((field) => ({
          name: replace(field.name, replacements),
          value: replace(field.value, replacements),
          inline: field.inline || false,
        }))
      );
    }

    if (template.footer) {
      embed.setFooter({
        text: replace(template.footer.text, replacements),
        iconURL: template.footer.iconURL ? replace(template.footer.iconURL, replacements) : undefined,
      });
    }

    if (template.thumbnail) {
      embed.setThumbnail(replace(template.thumbnail, replacements));
    }

    if (template.image) {
      embed.setImage(replace(template.image, replacements));
    }

    return embed;
  },
  replace
};
