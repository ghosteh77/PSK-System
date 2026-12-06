const {
  SlashCommandBuilder,
  EmbedBuilder
} = require("discord.js");

const Member = require("../models/member");

const STAFF_ROLE = "1577786409186623524";
const CP_LOG_CHANNEL = "1577786411061477458";

module.exports = {
  data: new SlashCommandBuilder()
    .setName("cp-add")
    .setDescription("Add CP to a member")
    .addUserOption(option =>
      option
        .setName("member")
        .setDescription("Member")
        .setRequired(true)
    )
    .addIntegerOption(option =>
      option
        .setName("amount")
        .setDescription("Amount of CP")
        .setRequired(true)
    )
    .addStringOption(option =>
      option
        .setName("reason")
        .setDescription("Reason for adding CP")
        .setRequired(true)
    ),

  async execute(interaction) {

    if (!interaction.member.roles.cache.has(STAFF_ROLE)) {
      return interaction.reply({
        content: "❌ You do not have permission.",
        ephemeral: true
      });
    }

    const user = interaction.options.getUser("member");
    const amount = interaction.options.getInteger("amount");
    const reason = interaction.options.getString("reason");

    const member = await Member.findOne({
      discordId: user.id
    });

    if (!member) {
      return interaction.reply({
        content: "❌ Member not found.",
        ephemeral: true
      });
    }

    member.cp += amount;
member.weeklyCp += amount;
member.monthlyCp += amount;
member.allTimeCp += amount;
    await member.save();

    // Private confirmation embed
    const privateEmbed = new EmbedBuilder()
      .setColor("Green")
      .setTitle("✅ CP Successfully Added")
      .addFields(
        {
          name: "Member",
          value: `<@${user.id}>`,
          inline: true
        },
        {
          name: "Added",
          value: `+${amount} CP`,
          inline: true
        },
        {
          name: "New Total",
          value: `${member.cp} CP`,
          inline: true
        },
        {
          name: "Reason",
          value: reason
        }
      )
      .setFooter({
        text: "Only you can see this message."
      })
      .setTimestamp();

    await interaction.reply({
      embeds: [privateEmbed],
      ephemeral: true
    });

    // Public log embed
    const logChannel = interaction.client.channels.cache.get(CP_LOG_CHANNEL);

    if (logChannel) {

      const logEmbed = new EmbedBuilder()
        .setColor("Green")
        .setTitle("📋 CP Log")
        .addFields(
          {
            name: "Member",
            value: `<@${user.id}>`,
            inline: true
          },
          {
            name: "CP Added",
            value: `+${amount}`,
            inline: true
          },
          {
            name: "New Total",
            value: `${member.cp} CP`,
            inline: true
          },
          {
            name: "Reason",
            value: reason
          },
          {
            name: "Awarded By",
            value: `<@${interaction.user.id}>`
          }
        )
        .setFooter({
          text: "PSK Official System"
        })
        .setTimestamp();

      await logChannel.send({
        embeds: [logEmbed]
      });

    }

  }
};