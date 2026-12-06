const {
  SlashCommandBuilder,
  EmbedBuilder
} = require("discord.js");

const ApplicationBan = require("../models/ApplicationBan");

const STAFF_ROLE = "1577786409173909676";
const APPBAN_ROLE = "1577786409069060100";
const LOG_CHANNEL = "1577786411627712628";

module.exports = {
  data: new SlashCommandBuilder()
    .setName("appban-add")
    .setDescription("Application ban a user.")
    .addUserOption(option =>
      option
        .setName("user")
        .setDescription("Discord user")
        .setRequired(true)
    )
    .addStringOption(option =>
      option
        .setName("roblox")
        .setDescription("Roblox Username")
        .setRequired(true)
    )
    .addStringOption(option =>
      option
        .setName("reason")
        .setDescription("Reason")
        .setRequired(true)
    )
   .addStringOption(option =>
  option
    .setName("duration")
    .setDescription("Application ban duration")
    .setRequired(true)
    .addChoices(
      { name: "7 Days", value: "7d" },
      { name: "14 Days", value: "14d" },
      { name: "30 Days", value: "30d" },
      { name: "60 Days", value: "60d" },
      { name: "90 Days", value: "90d" },
      { name: "Permanent", value: "permanent" }
    )
)
.addStringOption(option =>
  option
    .setName("evidence")
    .setDescription("Evidence Link")
    .setRequired(false)
),

async execute(interaction) {

    if (!interaction.member.roles.cache.has(STAFF_ROLE)) {
      return interaction.reply({
        content: "❌ You do not have permission.",
        ephemeral: true
      });
    }
await interaction.deferReply({ ephemeral: true });
    const user =
      interaction.options.getUser("user");

    const roblox =
      interaction.options.getString("roblox");

    const reason =
      interaction.options.getString("reason");

    const evidence =
      interaction.options.getString("evidence") || "No evidence provided";
          const member = await interaction.guild.members.fetch(user.id);
const duration =
  interaction.options.getString("duration");

let expiresAt = null;

if (duration !== "permanent") {
  const days = parseInt(duration);

  expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + days);
}
    // Save to MongoDB
    await ApplicationBan.create({
  discordId: user.id,
  robloxUsername: roblox,
  reason: reason,
  evidence: evidence,
  duration: duration,
  expiresAt: expiresAt,
  issuedBy: interaction.user.tag
});

    // Give application ban role
    await member.roles.add(APPBAN_ROLE);

    // DM the user
    const dmEmbed = new EmbedBuilder()
      .setColor("Red")
      .setTitle("🚫 Application Ban")
      .setDescription(
        "You have been application banned from the server."
      )
      .addFields(
        {
          name: "Roblox Username",
          value: roblox
        },
        {
          name: "Reason",
          value: reason
        },
        {
  name: "Evidence",
  value: evidence
},
{
  name: "Duration",
  value: duration === "permanent"
    ? "Permanent"
    : `${parseInt(duration)} Days`
}
      )
      .setFooter({
        text: "PSK Official System"
      })
      .setTimestamp();

    try {
      await user.send({
        embeds: [dmEmbed]
      });
    } catch (err) {
      console.log(`Could not DM ${user.tag}`);
    }

    // Log channel
    const logChannel =
      interaction.client.channels.cache.get(LOG_CHANNEL);

    if (logChannel) {

      const logEmbed = new EmbedBuilder()
        .setColor("DarkRed")
        .setTitle("🚫 Application Ban Issued")
        .addFields(
          {
            name: "Discord User",
            value: `<@${user.id}>`
          },
          {
            name: "Roblox Username",
            value: roblox
          },
          {
            name: "Reason",
            value: reason
          },
         {
  name: "Evidence",
  value: evidence
},
{
  name: "Duration",
  value: duration === "permanent"
    ? "Permanent"
    : `${parseInt(duration)} Days`
},
{
  name: "Issued By",
  value: `<@${interaction.user.id}>`
}
        )
        .setTimestamp();

      await logChannel.send({
        embeds: [logEmbed]
      });

    }

   await interaction.editReply({
  content: `✅ Successfully application banned <@${user.id}>.`
});

  }

};