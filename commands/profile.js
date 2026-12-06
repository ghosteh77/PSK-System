const {
  SlashCommandBuilder,
  EmbedBuilder
} = require("discord.js");

const Member = require("../models/member");

function getRank(cp) {
  if (cp >= 120) return "Elite Member";
  if (cp >= 70) return "Official Member";
  return "Academy";
}

function getProgress(cp) {
  if (cp >= 120) {
    return {
      percent: 100,
      next: 0
    };
  }

  if (cp >= 70) {
    return {
      percent: Math.floor(((cp - 70) / 50) * 100),
      next: 120 - cp
    };
  }

  return {
    percent: Math.floor((cp / 70) * 100),
    next: 70 - cp
  };
}

function progressBar(percent) {
  percent = Math.max(0, Math.min(percent, 100));

  const filled = Math.round(percent / 10);
  const empty = 10 - filled;

  return "🟩".repeat(filled) + "⬛".repeat(empty);
}


module.exports = {
  data: new SlashCommandBuilder()
    .setName("profile")
    .setDescription("View a member profile")
    .addUserOption(option =>
      option
        .setName("member")
        .setDescription("Select a member")
        .setRequired(true)
    ),

  async execute(interaction) {

    const user =
      interaction.options.getUser("member");

    const member =
      await Member.findOne({
        discordId: user.id
      });

    if (!member) {
      return interaction.reply({
        content: "❌ Member not found in database.",
        ephemeral: true
      });
    }

    const rank =
      getRank(member.cp);

    const progress =
      getProgress(member.cp);

    const embed =
      new EmbedBuilder()
        .setColor("#0bef44")
        .setAuthor({
          name: `[${member.serviceNumber}] ${member.robloxUsername}`
        })
        .setThumbnail(member.avatarUrl)
        .addFields(
          {
            name: "💎 Member Points",
            value: `${member.cp} CP`
          },
          {
            name: "🚀 Progress",
            value:
              `${progressBar(progress.percent)} ${progress.percent}%\n${progress.next} CP to next level`
          },
          {
            name: "🏅 Progress Tier",
            value: rank
          },
          {
            name: "👤 Display Name",
            value: member.robloxDisplayName,
            inline: true
          },
          {
            name: "🆔 Roblox ID",
            value: member.robloxId,
            inline: true
          }
        )
       .setFooter({
  text: member.joinedAt
    ? `Joined ${member.joinedAt.toDateString()}`
    : "Join date unknown"
});

    await interaction.reply({
      embeds: [embed]
    });
  }
};