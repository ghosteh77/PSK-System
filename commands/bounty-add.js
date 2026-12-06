const {
  SlashCommandBuilder,
  EmbedBuilder
} = require("discord.js");

const axios = require("axios");
const Bounty = require("../models/Bounty");

const STAFF_ROLE = "1577786409186623524";
const BOUNTY_CHANNEL = "1577786410834854036";

module.exports = {
  data: new SlashCommandBuilder()
    .setName("bounty-add")
    .setDescription("Add a bounty")
    .addStringOption(option =>
      option
        .setName("username")
        .setDescription("Roblox Username")
        .setRequired(true)
    )
    .addIntegerOption(option =>
      option
        .setName("reward")
        .setDescription("Reward Amount")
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

    const reward =
      interaction.options.getInteger("reward");

    try {

      // Get Roblox User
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

      // Get Avatar
      const avatarResponse = await axios.get(
        `https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${robloxUser.id}&size=420x420&format=Png&isCircular=false`
      );

      const avatar =
        avatarResponse.data.data[0].imageUrl;

      // Save to MongoDB
      await Bounty.create({
        robloxId: String(robloxUser.id),
        username: robloxUser.name,
        displayName: robloxUser.displayName,
        reward: reward,
        addedBy: interaction.user.tag
      });

      // Announcement Embed
      const bountyEmbed = new EmbedBuilder()
        .setColor("Red")
        .setTitle("🎯 New Bounty Added")
        .setThumbnail(avatar)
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
          },
          {
            name: "Reward",
            value: `${reward} CP`,
            inline: false
          },
          {
            name: "Profile Link",
            value: `https://www.roblox.com/users/${robloxUser.id}/profile`,
            inline: false
          }
        )
        .setTimestamp();

      // Send to Bounty Channel
      const channel =
        interaction.client.channels.cache.get(
          BOUNTY_CHANNEL
        );

      if (channel) {
        await channel.send({
          embeds: [bountyEmbed]
        });
      }

      // Confirmation Message
      await interaction.reply({
        content: `✅ Bounty added for **${robloxUser.name}**.`,
        ephemeral: true
      });

    } catch (error) {

      console.error(error);

      await interaction.reply({
        content: "❌ Failed to add bounty.",
        ephemeral: true
      });

    }

  }
};