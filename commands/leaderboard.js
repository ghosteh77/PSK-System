const {
  SlashCommandBuilder,
  EmbedBuilder
} = require("discord.js");

const Member = require("../models/member");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("leaderboard")
    .setDescription("View the CP leaderboard.")
    .addStringOption(option =>
      option
        .setName("type")
        .setDescription("Leaderboard type")
        .setRequired(true)
        .addChoices(
          { name: "Weekly", value: "weeklyCp" },
          { name: "Monthly", value: "monthlyCp" },
          { name: "All Time", value: "allTimeCp" }
        )
    ),

  async execute(interaction) {

    const type = interaction.options.getString("type");

    const members = await Member.find()
      .sort({ [type]: -1 })
      .limit(5);
    

    const title =
      type === "weeklyCp"
        ? "🏆 Weekly CP Leaderboard"
        : type === "monthlyCp"
        ? "🏆 Monthly CP Leaderboard"
        : "🏆 All Time CP Leaderboard";

    const description = members.length
      ? members.map((m, i) =>
          `**${i + 1}.** <@${m.discordId}> • **${m[type]} CP**`
        ).join("\n")
      : "No members found.";

    const embed = new EmbedBuilder()
      .setColor("Gold")
      .setTitle(title)
      .setDescription(description)
      .setTimestamp();

    await interaction.reply({
      embeds: [embed]
    });

  }
};