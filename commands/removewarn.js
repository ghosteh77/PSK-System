const {
  SlashCommandBuilder,
  EmbedBuilder
} = require("discord.js");

const Warn = require("../models/Warn");

const STAFF_ROLES = [
  "1577786409186623524",
  "1577786409186623523"
];

const LOG_CHANNEL = "1548052216135553106";

const WARN1_ROLE = "1547990206194647090";
const WARN2_ROLE = "1547990262297530448";
const WARN3_ROLE = "1547990304659865620";

module.exports = {
  data: new SlashCommandBuilder()
    .setName("removewarn")
    .setDescription("Remove one warning from a member.")
    .addUserOption(option =>
      option
        .setName("member")
        .setDescription("Member")
        .setRequired(true)
    )
    .addStringOption(option =>
      option
        .setName("reason")
        .setDescription("Reason for removing the warning")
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

    const warnData = await Warn.findOne({
      userId: user.id
    });

    if (!warnData || warnData.warns === 0) {
      return interaction.reply({
        content: "❌ This member has no warnings.",
        ephemeral: true
      });
    }

    warnData.warns--;

    if (warnData.history.length > 0) {
      warnData.history.pop();
    }

    await warnData.save();

    // Remove all warning roles
    await member.roles.remove([
      WARN1_ROLE,
      WARN2_ROLE,
      WARN3_ROLE
    ]).catch(() => {});

    // Give the correct warning role back
    if (warnData.warns === 1) {
      await member.roles.add(WARN1_ROLE).catch(() => {});
    }

    if (warnData.warns === 2) {
      await member.roles.add(WARN2_ROLE).catch(() => {});
    }

    if (warnData.warns === 3) {
      await member.roles.add(WARN3_ROLE).catch(() => {});
    }

    // Remove timeout if they're now below Warn 3
    if (warnData.warns < 3) {
      await member.timeout(null).catch(() => {});
    }

    const embed = new EmbedBuilder()
      .setColor("Green")
      .setTitle("✅ Warning Removed")
      .addFields(
        {
          name: "Member",
          value: `<@${user.id}>`,
          inline: true
        },
        {
          name: "Moderator",
          value: `<@${interaction.user.id}>`,
          inline: true
        },
        {
          name: "Warnings Remaining",
          value: `${warnData.warns}/4`,
          inline: false
        },
        {
          name: "Reason",
          value: reason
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