const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  EmbedBuilder
} = require("discord.js");

const Warn = require("../models/Warn");

const STAFF_ROLES = [
  "1577786409186623524",
  "1577786409186623523"
];

const LOG_CHANNEL = "1577786411413938327";

const WARN1_ROLE = "1577786408628916260";
const WARN2_ROLE = "1577786408628916261";
const WARN3_ROLE = "1577786408628916262";

module.exports = {
  data: new SlashCommandBuilder()
    .setName("warn")
    .setDescription("Warn a member.")
    .addUserOption(option =>
      option
        .setName("member")
        .setDescription("Member to warn")
        .setRequired(true)
    )
    .addStringOption(option =>
      option
        .setName("reason")
        .setDescription("Reason for warning")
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
    const reason = interaction.options.getString("reason");

    const member = await interaction.guild.members.fetch(user.id).catch(() => null);

    if (!member) {
      return interaction.reply({
        content: "❌ Member not found.",
        ephemeral: true
      });
    }

    let warnData = await Warn.findOne({
      userId: user.id
    });

    if (!warnData) {
      warnData = new Warn({
        userId: user.id,
        warns: 0,
        history: []
      });
    }

    warnData.warns++;

    warnData.history.push({
      moderator: interaction.user.tag,
      reason
    });

    await warnData.save();

    let action = "";

    if (warnData.warns === 1) {

      await member.roles.add(WARN1_ROLE);

      action = "Warn 1 Issued";

    }

    else if (warnData.warns === 2) {

      await member.roles.remove(WARN1_ROLE).catch(() => {});
      await member.roles.add(WARN2_ROLE);

      action = "Warn 2 Issued";

    }

    else if (warnData.warns === 3) {

      await member.roles.remove(WARN2_ROLE).catch(() => {});
      await member.roles.add(WARN3_ROLE);

      await member.timeout(
        5 * 24 * 60 * 60 * 1000,
        "Reached Warning Level 3"
      );

      action = "Warn 3 Issued + 5 Day Timeout";

    }

    else {

      await member.ban({
        reason: "Reached 4 warnings."
      });

      action = "Member Banned";

    }

    const embed = new EmbedBuilder()
      .setColor("Orange")
      .setTitle("⚠️ Member Warned")
      .addFields(
        {
          name: "Member",
          value: `${user.tag}\n<@${user.id}>`
        },
        {
          name: "Moderator",
          value: `<@${interaction.user.id}>`
        },
        {
          name: "Warning Level",
          value: `${warnData.warns}/4`
        },
        {
          name: "Reason",
          value: reason
        },
        {
          name: "Action Taken",
          value: action
        }
      )
      .setTimestamp()
      .setFooter({
        text: "PSK Official System"
      });

    const logChannel =
      interaction.client.channels.cache.get(LOG_CHANNEL);

    if (logChannel) {
      await logChannel.send({
        embeds: [embed]
      });
    }

    await interaction.reply({
      embeds: [embed],
      ephemeral: true
    });

  }
};