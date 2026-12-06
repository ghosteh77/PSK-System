const {
  SlashCommandBuilder,
  EmbedBuilder
} = require("discord.js");

const Warn = require("../models/Warn");

const STAFF_ROLES = [
  "1577786409186623524",
  "1577786409186623523"
];

module.exports = {
  data: new SlashCommandBuilder()
    .setName("warnings")
    .setDescription("View a member's warning history.")
    .addUserOption(option =>
      option
        .setName("member")
        .setDescription("Member to view")
        .setRequired(true)
    ),

  async execute(interaction) {

    const hasPermission = STAFF_ROLES.some(role =>
      interaction.member.roles.cache.has(role)
    );

    if (!hasPermission) {
      return interaction.reply({
        content: "❌ You do not have permission.",
        ephemeral: true
      });
    }

    const user = interaction.options.getUser("member");

    const warnData = await Warn.findOne({
      userId: user.id
    });

    if (!warnData) {
      return interaction.reply({
        content: "✅ This member has no warnings.",
        ephemeral: true
      });
    }

    const history = warnData.history.length
      ? warnData.history
          .map((warn, index) =>
            `**${index + 1}.** ${warn.reason}\n👮 Moderator: ${warn.moderator}\n📅 <t:${Math.floor(new Date(warn.date).getTime() / 1000)}:F>`
          )
          .join("\n\n")
      : "No warning history.";

    const embed = new EmbedBuilder()
      .setColor("Orange")
      .setTitle(`⚠️ Warnings for ${user.tag}`)
      .setThumbnail(user.displayAvatarURL())
      .addFields(
        {
          name: "Current Warnings",
          value: `${warnData.warns}/4`,
          inline: true
        },
        {
          name: "History",
          value: history.length > 1024
            ? history.substring(0, 1020) + "..."
            : history
        }
      )
      .setTimestamp()
      .setFooter({
        text: "PSK Official System"
      });

    await interaction.reply({
      embeds: [embed],
      ephemeral: true
    });

  }
};