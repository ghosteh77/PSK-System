const {
  SlashCommandBuilder,
  EmbedBuilder
} = require("discord.js");

const Member = require("../models/member");

const STAFF_ROLE = "1577786409173909676";

module.exports = {
  data: new SlashCommandBuilder()
    .setName("removemember")
    .setDescription("Remove a member from the system.")
    .addStringOption(option =>
      option
        .setName("roblox")
        .setDescription("Roblox Username")
        .setRequired(true)
    ),

  async execute(interaction) {

    if (!interaction.member.roles.cache.has(STAFF_ROLE)) {
      return interaction.reply({
        content: "❌ You don't have permission.",
        ephemeral: true
      });
    }

    const roblox =
      interaction.options.getString("roblox");

    const member = await Member.findOne({
      robloxUsername: roblox
    });

    if (!member) {
      return interaction.reply({
        content: "❌ Member not found in database.",
        ephemeral: true
      });
    }

    await Member.deleteOne({
      robloxUsername: roblox
    });

    const embed = new EmbedBuilder()
      .setColor("Red")
      .setTitle("🗑️ Member Removed")
      .addFields(
        {
          name: "Discord User",
          value: `<@${member.discordId}>`
        },
        {
          name: "Service Number",
          value: member.serviceNumber
        },
        {
          name: "Roblox Username",
          value: member.robloxUsername
        },
        {
          name: "Display Name",
          value: member.robloxDisplayName
        }
      )
      .setTimestamp();

    await interaction.reply({
      embeds: [embed],
      ephemeral: true
    });

  }

};