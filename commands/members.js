const {
  SlashCommandBuilder,
  EmbedBuilder
} = require("discord.js");

const Member = require("../models/member");

const STAFF_ROLE = "1577786409173909676";

module.exports = {
  data: new SlashCommandBuilder()
    .setName("members")
    .setDescription("View all registered members."),

  async execute(interaction) {

    if (!interaction.member.roles.cache.has(STAFF_ROLE)) {
      return interaction.reply({
        content: "❌ You do not have permission.",
        ephemeral: true
      });
    }

    const members = await Member.find().sort({
      serviceNumber: 1
    });

    if (members.length === 0) {
      return interaction.reply({
        content: "❌ No members are registered.",
        ephemeral: true
      });
    }

    const embed = new EmbedBuilder()
      .setColor("Blue")
      .setTitle("👥 Registered Members")
      .setDescription(
        members.map((member, index) =>
`**${index + 1}.** <@${member.discordId}>
**Service Number:** ${member.serviceNumber}
**Roblox:** ${member.robloxUsername}
**CP:** ${member.cp}
`).join("\n")
      )
      .setFooter({
        text: `Total Members: ${members.length}`
      })
      .setTimestamp();

    await interaction.reply({
      embeds: [embed],
      ephemeral: true
    });

  }

};