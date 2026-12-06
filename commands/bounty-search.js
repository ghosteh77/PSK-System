const {
  SlashCommandBuilder,
  EmbedBuilder
} = require("discord.js");

const axios = require("axios");
const Bounty = require("../models/Bounty");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("bounty-search")
    .setDescription("Search if a Roblox user has a bounty.")
    .addStringOption(option =>
      option
        .setName("username")
        .setDescription("Roblox Username")
        .setRequired(true)
    ),

  async execute(interaction) {

    const username =
      interaction.options.getString("username");

    try {

      // Get Roblox user
      const userResponse = await axios.post(
        "https://users.roblox.com/v1/usernames/users",
        {
          usernames: [username],
          excludeBannedUsers: false
        }
      );

      const robloxUser =
        userResponse.data.data[0];

      if (!robloxUser) {
        return interaction.reply({
          content: "❌ Roblox user not found.",
          ephemeral: true
        });
      }

      // Search bounty database
      const bounty = await Bounty.findOne({
        robloxId: String(robloxUser.id)
      });

      if (!bounty) {

        const embed = new EmbedBuilder()
          .setColor("Green")
          .setTitle("✅ No Active Bounty")
          .addFields(
            {
              name: "Username",
              value: robloxUser.name,
              inline: true
            },
            {
              name: "Display Name",
              value: robloxUser.displayName,
              inline: true
            }
          )
          .setTimestamp();

        return interaction.reply({
          embeds: [embed],
          ephemeral: true
        });

      }

      const avatarResponse = await axios.get(
        `https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${robloxUser.id}&size=420x420&format=Png&isCircular=false`
      );

      const avatar =
        avatarResponse.data.data[0].imageUrl;

      const embed = new EmbedBuilder()
        .setColor("Red")
        .setTitle("🎯 Active Bounty Found")
        .setThumbnail(avatar)
        .addFields(
          {
            name: "Username",
            value: bounty.username,
            inline: true
          },
          {
            name: "Display Name",
            value: bounty.displayName,
            inline: true
          },
          {
            name: "Reward",
            value: `${bounty.reward} CP`
          },
          {
            name: "Profile",
            value: `https://www.roblox.com/users/${bounty.robloxId}/profile`
          }
        )
        .setTimestamp();

      await interaction.reply({
        embeds: [embed],
        ephemeral: true
      });

    } catch (err) {

      console.error(err);

      await interaction.reply({
        content: "❌ Failed to search the bounty database.",
        ephemeral: true
      });

    }

  }
};