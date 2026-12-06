const {
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} = require("discord.js");

const STAFF_ROLE = "1577786409173909676";

module.exports = {
  data: new SlashCommandBuilder()
    .setName("application-setup")
    .setDescription("Send the application panel"),

  async execute(interaction) {

    if (!interaction.member.roles.cache.has(STAFF_ROLE)) {
      return interaction.reply({
        content: "❌ No permission.",
        ephemeral: true
      });
    }

    const embed = new EmbedBuilder()
      .setColor("#025cf7")
      .setTitle("Whitelist")
      .setDescription(
`**🇩🇪 Deutsch**

Du möchtest Teil der PSK werden?
Klicke unten auf Bewerben.
Bitte geben Sie uns bis zu drei Tage Zeit, um Ihre Bewerbung zu prüfen.

**🇬🇧 English**

Interested in joining PSK?
Click the button below to apply.
Give us upto 3 days to look at your application`
      );

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId("application_ticket")
        .setLabel("📝 Apply")
        .setStyle(ButtonStyle.Success)
    );

    await interaction.channel.send({
      embeds: [embed],
      components: [row]
    });

    await interaction.reply({
      content: "✅ Application panel sent.",
      ephemeral: true
    });
  }
};