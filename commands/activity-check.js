const {
  SlashCommandBuilder,
  EmbedBuilder
} = require("discord.js");

const STAFF_ROLE = "1577786409173909676";
const ACTIVITY_CHANNEL = "1578878102166180020";

module.exports = {
  data: new SlashCommandBuilder()
    .setName("activity-check")
    .setDescription("Posts an Activity Check panel."),

 async execute(interaction) {

  if (!interaction.member.roles.cache.has(STAFF_ROLE)) {
    return interaction.reply({
      content: "❌ You don't have permission.",
      ephemeral: true
    });
  }

  const channel = interaction.guild.channels.cache.get(ACTIVITY_CHANNEL);

  if (!channel) {
    return interaction.reply({
      content: "❌ Activity channel not found.",
      ephemeral: true
    });
  }

  const embed = new EmbedBuilder()
    .setColor("Green")
    .setTitle("✨ Activity Check")
    .setDescription(`
🇬🇧

This is an Activity Check.

**Why are we doing this?**

The activity check helps ensure our PSK is stays active and doesn't become inactive.

If you are reading this, please react with ✅ below this message.

Thank you for your cooperation.

━━━━━━━━━━━━━━━━━━━━━━

🇩🇪

Dies ist ein Activity Check.

**Warum tun wir das?**

Die Aktivitätsprüfung hilft sicherzustellen, dass unser PSK aktiv bleibt und nicht inaktiv wird.

Wenn Sie dies lesen, reagieren Sie bitte mit einem ✅ unter dieser Nachricht.

Vielen Dank für Ihre Mitarbeit.
`)
    .setFooter({
      text: "PSK Official System"
    })
    .setTimestamp();

  const message = await channel.send({
    content: "@everyone",
    embeds: [embed]
  });

  await message.react("✅");

  await interaction.reply({
    content: "✅ Activity Check posted.",
    ephemeral: true
  });

  }
};