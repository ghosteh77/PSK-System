const {
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("psk-test")
    .setDescription("Displays the PSK Recruitment Test."),

  async execute(interaction) {

    const embed = new EmbedBuilder()
      .setColor("#03fc18")
      .setTitle("📝 PSK Recruitment Test")
      .setDescription("## **Test 1/3**\n\n### ⏱️ 1st Test\n\nYou have **50 seconds** to travel from the **Police Station** to the **Clothing Store**.\n\nGood luck!")

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId("pou_next_2")
        .setLabel("Next ▶")
        .setStyle(ButtonStyle.Primary)
    );

    await interaction.reply({
      embeds: [embed],
      components: [row]
    });

  }
};