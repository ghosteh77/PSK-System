const {
  SlashCommandBuilder,
  EmbedBuilder
} = require("discord.js");

const ApplicationBan = require("../models/ApplicationBan");

const STAFF_ROLE = "1577786409173909676";
const APPBAN_ROLE = "1577786409069060100";
const LOG_CHANNEL = "1577786411627712628";

module.exports = {
  data: new SlashCommandBuilder()
    .setName("appban-remove")
    .setDescription("Remove an application ban.")
    .addUserOption(option =>
      option
        .setName("user")
        .setDescription("Discord User")
        .setRequired(true)
    ),

  async execute(interaction) {

    if (!interaction.member.roles.cache.has(STAFF_ROLE)) {
      return interaction.reply({
        content: "❌ You do not have permission.",
        ephemeral: true
      });
    }

    const user = interaction.options.getUser("user");

    const ban = await ApplicationBan.findOne({
      discordId: user.id
    });

    if (!ban) {
      return interaction.reply({
        content: "❌ This user is not application banned.",
        ephemeral: true
      });
    }

    const member = await interaction.guild.members.fetch(user.id);

    // Remove role
    if (member.roles.cache.has(APPBAN_ROLE)) {
      await member.roles.remove(APPBAN_ROLE);
    }

    // Remove from database
    await ApplicationBan.deleteOne({
      discordId: user.id
    });

    // DM User
    const dmEmbed = new EmbedBuilder()
      .setColor("Green")
      .setTitle("✅ Application Ban Removed")
      .setDescription("Your application ban has been removed.")
      .setTimestamp();

    try {
      await user.send({
        embeds: [dmEmbed]
      });
    } catch (err) {
      console.log(`Could not DM ${user.tag}`);
    }

    // Log
    const logChannel =
      interaction.client.channels.cache.get(LOG_CHANNEL);

    if (logChannel) {

      const logEmbed = new EmbedBuilder()
        .setColor("Green")
        .setTitle("✅ Application Ban Removed")
        .addFields(
          {
            name: "Discord User",
            value: `<@${user.id}>`
          },
          {
            name: "Roblox Username",
            value: ban.robloxUsername
          },
          {
            name: "Removed By",
            value: `<@${interaction.user.id}>`
          }
        )
        .setTimestamp();

      await logChannel.send({
        embeds: [logEmbed]
      });

    }

    await interaction.reply({
      content: `✅ Successfully removed the application ban from <@${user.id}>.`,
      ephemeral: true
    });

  }

};