const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} = require("discord.js");

const STAFF_ROLE = "1577786409173909676";
const PANIC_CHANNEL = "1577786410834854034";

module.exports = {
  data: new SlashCommandBuilder()
    .setName("panic-setup")
    .setDescription("Posts the Panic Alarm button."),

  async execute(interaction) {

    if (!interaction.member.roles.cache.has(STAFF_ROLE)) {
      return interaction.reply({
        content: "❌ You do not have permission.",
        ephemeral: true
      });
    }

    const channel = interaction.guild.channels.cache.get(PANIC_CHANNEL);

    if (!channel) {
      return interaction.reply({
        content: "❌ Panic channel not found.",
        ephemeral: true
      });
    }

    const embed = new EmbedBuilder()
      .setColor("Red")
      .setTitle("🚨 Panic Alarm System")
      .setDescription(
        "If you require immediate assistance, press the button below.\n\nA form will open asking for the reason, then a panic alarm will be sent automatically."
      )
      .setFooter({
        text: "PSK Official System"
      });

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId("panic_trigger")
        .setLabel("🚨 Trigger Panic Alarm")
        .setStyle(ButtonStyle.Danger)
    );

    await channel.send({
      embeds: [embed],
      components: [row]
    });

    await interaction.reply({
      content: "✅ Panic panel created.",
      ephemeral: true
    });

  }
};