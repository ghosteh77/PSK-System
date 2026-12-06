const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  EmbedBuilder
} = require("discord.js");

const Training = require("../models/training");

const TRAINER_ROLE = "1577786409186623518";
const TRAINING_CHANNEL = "1577786411061477462";

module.exports = {
  data: new SlashCommandBuilder()
    .setName("training-setup")
    .setDescription("Creates the training panel."),

  async execute(interaction) {

    if (!interaction.member.roles.cache.has(TRAINER_ROLE)) {
      return interaction.reply({
        content: "❌ You don't have permission.",
        ephemeral: true
      });
    }

    const channel =
      interaction.guild.channels.cache.get(TRAINING_CHANNEL);

    if (!channel) {
      return interaction.reply({
        content: "❌ Training channel not found.",
        ephemeral: true
      });
    }

    const embed = new EmbedBuilder()
      .setColor("#fc8c03")
      .setTitle("🎓 PSK Training")
      .setImage("https://i.ibb.co/TDh8XG3n/Chat-GPT-Image-Jul-2-2026-05-17-09-PM.png")
      //.setImage("PUT_YOUR_BANNER_IMAGE_URL_HERE")
      .setDescription(
`Welcome to the PSK Training Centre.

Here you can view all currently scheduled trainings. If you join the training and the Mods watching you and say that your good you can earn 2cp as a gift

━━━━━━━━━━━━━━━━━━━━━━

## ❌ There are no trainings at the moment.

Please check back later.`
      )
      .setFooter({
        text: "PSK Official System"
      })
      .setTimestamp();

    const message = await channel.send({
      embeds: [embed]
    });

    await Training.deleteMany({});

    await Training.create({
      active: false,
      messageId: message.id,
      channelId: channel.id
    });

    await interaction.reply({
      content: "✅ Training panel created.",
      ephemeral: true
    });

  }
};