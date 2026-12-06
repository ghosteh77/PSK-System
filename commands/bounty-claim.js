const {
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} = require("discord.js");

const Member = require("../models/member");
const Bounty = require("../models/Bounty");

const CLAIM_CHANNEL = "1577786410834854038";

module.exports = {
  data: new SlashCommandBuilder()
    .setName("bounty-claim")
    .setDescription("Submit a bounty claim")
    .addStringOption(option =>
      option
        .setName("username")
        .setDescription("Bounty username")
        .setRequired(true)
    )
    .addStringOption(option =>
      option
        .setName("evidence")
        .setDescription("Paste an image, video, Discord message link, or clip URL")
        .setRequired(true)
    ),

  async execute(interaction) {

    const member = await Member.findOne({
      discordId: interaction.user.id
    });

    if (!member) {
      return interaction.reply({
        content: "❌ You are not registered in the system.",
        ephemeral: true
      });
    }

    const username =
      interaction.options.getString("username");

    const evidence =
      interaction.options.getString("evidence");

    const bounty =
      await Bounty.findOne({
        username
      });

    if (!bounty) {
      return interaction.reply({
        content: "❌ Bounty not found.",
        ephemeral: true
      });
    }

   const target = await Member.findOne({
  robloxUsername: bounty.username
});

const embed = new EmbedBuilder()
  .setColor("Yellow")
  .setTitle("🎯 Bounty Claim")
  .setThumbnail(interaction.user.displayAvatarURL({ dynamic: true }))
  .addFields(
    {
      name: "Status",
      value: "🟡 Pending"
    },
    {
      name: "Submitted By",
      value: `<@${interaction.user.id}>`,
      inline: true
    },
    {
      name: "Service Number",
      value: member.serviceNumber || "Unknown",
      inline: true
    },
    {
      name: "Roblox Username",
      value: member.robloxUsername || "Unknown",
      inline: true
    },
    {
      name: "Target",
      value: bounty.displayName,
      inline: true
    },
    {
      name: "Target Username",
      value: bounty.username,
      inline: true
    },
    {
      name: "Reward",
      value: `${bounty.reward} CP`,
      inline: true
    },
    {
      name: "Evidence",
      value: `[Click Here](${evidence})`
    }
  )
  .setTimestamp()
  .setFooter({
    text: "PSK Official System"
  });

if (target?.avatarUrl) {
  embed.setThumbnail(target.avatarUrl);
}
    const row = new ActionRowBuilder()
      .addComponents(
        new ButtonBuilder()
          .setCustomId(`claim_accept_${interaction.user.id}_${bounty.reward}`)
          .setLabel("Accept")
          .setStyle(ButtonStyle.Success),

        new ButtonBuilder()
          .setCustomId(`claim_reject_${interaction.user.id}`)
          .setLabel("Reject")
          .setStyle(ButtonStyle.Danger)
      );

    const channel =
      interaction.client.channels.cache.get(
        CLAIM_CHANNEL
      );

    if (channel) {
      await channel.send({
        embeds: [embed],
        components: [row]
      });
    }

    await interaction.reply({
      content: "✅ Claim submitted for review.",
      ephemeral: true
    });

  }
};