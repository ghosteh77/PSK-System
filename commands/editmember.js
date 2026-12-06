const {
  SlashCommandBuilder,
  EmbedBuilder
} = require("discord.js");

const Member = require("../models/member");

const STAFF_ROLE = "1577786409173909676";

module.exports = {
  data: new SlashCommandBuilder()
    .setName("editmember")
    .setDescription("Edit a member's service number.")
    .addStringOption(option =>
      option
        .setName("roblox")
        .setDescription("Roblox Username")
        .setRequired(true)
    )
    .addStringOption(option =>
      option
        .setName("service_number")
        .setDescription("New Service Number")
        .setRequired(true)
    ),

  async execute(interaction) {

    if (!interaction.member.roles.cache.has(STAFF_ROLE)) {
      return interaction.reply({
        content: "❌ You do not have permission.",
        ephemeral: true
      });
    }

    const roblox = interaction.options.getString("roblox");
    const newServiceNumber = interaction.options.getString("service_number");

    const member = await Member.findOne({
      robloxUsername: roblox
    });

    if (!member) {
      return interaction.reply({
        content: "❌ Member not found.",
        ephemeral: true
      });
    }

    const oldServiceNumber = member.serviceNumber;

    member.serviceNumber = newServiceNumber;
    await member.save();

    const embed = new EmbedBuilder()
      .setColor("Blue")
      .setTitle("✏️ Member Updated")
      .addFields(
        {
          name: "Member",
          value: `<@${member.discordId}>`
        },
        {
          name: "Roblox Username",
          value: member.robloxUsername
        },
        {
          name: "Old Service Number",
          value: oldServiceNumber
        },
        {
          name: "New Service Number",
          value: newServiceNumber
        }
      )
      .setTimestamp();

    await interaction.reply({
      embeds: [embed]
    });

  }
};