const {
  SlashCommandBuilder,
  EmbedBuilder
} = require("discord.js");

const Bounty = require("../models/Bounty");

const STAFF_ROLE = "1577786409173909676";

module.exports = {
  data: new SlashCommandBuilder()
    .setName("bounty-remove")
    .setDescription("Remove a bounty")
    .addStringOption(option =>
      option
        .setName("username")
        .setDescription("Roblox Username")
        .setRequired(true)
    ),

  async execute(interaction) {

    if (!interaction.member.roles.cache.has(STAFF_ROLE)) {
      return interaction.reply({
        content: "❌ You do not have permission to use this command.",
        ephemeral: true
      });
    }

    const username =
      interaction.options.getString("username");

    const bounty = await Bounty.findOne({
      username: username
    });

    if (!bounty) {
      return interaction.reply({
        content: "❌ Bounty not found.",
        ephemeral: true
      });
    }

    await Bounty.deleteOne({
      _id: bounty._id
    });

    const embed = new EmbedBuilder()
      .setColor("Green")
      .setTitle("✅ Bounty Removed")
      .addFields(
        {
          name: "Username",
          value: bounty.username
        },
        {
          name: "Display Name",
          value: bounty.displayName
        },
        {
          name: "Reward",
          value: `${bounty.reward} CP`
        }
      )
      .setTimestamp();

    await interaction.reply({
      embeds: [embed]
    });

  }
};