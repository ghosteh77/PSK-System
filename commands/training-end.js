const {
  SlashCommandBuilder,
  EmbedBuilder
} = require("discord.js");

const Training = require("../models/training");

const TRAINER_ROLE = "1577786409186623518";

module.exports = {
  data: new SlashCommandBuilder()
    .setName("training-end")
    .setDescription("Ends the current training."),

  async execute(interaction) {

    if (!interaction.member.roles.cache.has(TRAINER_ROLE)) {
      return interaction.reply({
        content: "❌ You don't have permission.",
        ephemeral: true
      });
    }

    const training = await Training.findOne();

    if (!training) {
      return interaction.reply({
        content: "❌ No training panel found.",
        ephemeral: true
      });
    }

    const channel = interaction.guild.channels.cache.get(training.channelId);

    const message = await channel.messages.fetch(training.messageId);

    const embed = new EmbedBuilder()
     .setImage("https://i.ibb.co/TDh8XG3n/Chat-GPT-Image-Jul-2-2026-05-17-09-PM.png")
    .setColor("#fc8c03")
      .setTitle("📚 PSK Training")
      // .setImage("YOUR_BANNER_URL")
      .setDescription(`
Welcome to the PSK Training Centre.

Here you can view all currently scheduled trainings.

━━━━━━━━━━━━━━━━━━━━━━

## ❌ There are no trainings at the moment.

Please check back later.
`)
      .setFooter({
        text: "PSK Official System"
      })
      .setTimestamp();

    await message.edit({
      embeds: [embed],
      components: []
    });

    training.active = false;
    training.host = null;
    training.serverCode = null;
    training.description = null;
    training.rules = null;
    training.scheduledDate = null;
    training.participants = [];
    training.pingRole = null;

    await training.save();

    await interaction.reply({
      content: "✅ Training ended successfully.",
      ephemeral: true
    });

  }
};