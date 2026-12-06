const {
  SlashCommandBuilder,
  EmbedBuilder
} = require("discord.js");

const ApplicationBan = require("../models/ApplicationBan");

const STAFF_ROLE = "1577786409173909676";

module.exports = {
  data: new SlashCommandBuilder()
    .setName("appban-list")
    .setDescription("View all application banned users."),

  async execute(interaction) {

    if (!interaction.member.roles.cache.has(STAFF_ROLE)) {
      return interaction.reply({
        content: "❌ You do not have permission.",
        ephemeral: true
      });
    }

    const bans = await ApplicationBan.find();

    if (bans.length === 0) {
      return interaction.reply({
        content: "✅ There are currently no application bans.",
        ephemeral: true
      });
    }

    const embed = new EmbedBuilder()
      .setColor("DarkRed")
      .setTitle("🚫 Application Ban List")
      .setDescription(
        bans.map((ban, index) => {

          const duration =
            ban.duration === "permanent"
              ? "Permanent"
              : `${parseInt(ban.duration)} Days`;

          const expires =
            ban.duration === "permanent"
              ? "Never"
              : `<t:${Math.floor(new Date(ban.expiresAt).getTime() / 1000)}:F>`;

          return `**${index + 1}.** <@${ban.discordId}>
**Roblox:** ${ban.robloxUsername}
**Reason:** ${ban.reason}
**Duration:** ${duration}
**Expires:** ${expires}
`;
        }).join("\n")
      )
      .setTimestamp();

    await interaction.reply({
      embeds: [embed],
      ephemeral: true
    });

  }

};