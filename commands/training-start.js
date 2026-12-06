const {
  SlashCommandBuilder,
  EmbedBuilder
} = require("discord.js");

const Training = require("../models/training");

const TRAINER_ROLE = "1577786409186623518";

module.exports = {
  data: new SlashCommandBuilder()
    .setName("training-start")
    .setDescription("Start a training session.")

    .addStringOption(option =>
      option
        .setName("servercode")
        .setDescription("Private Server Code")
        .setRequired(true)
    )

    .addStringOption(option =>
      option
        .setName("host")
        .setDescription("Training Host")
        .setRequired(true)
    )

    .addStringOption(option =>
      option
        .setName("description")
        .setDescription("Training Description")
        .setRequired(true)
    )

    .addStringOption(option =>
      option
        .setName("rules")
        .setDescription("Training Rules")
        .setRequired(true)
    )

    .addStringOption(option =>
      option
        .setName("date")
        .setDescription("Scheduled Date")
        .setRequired(true)
    )

    .addIntegerOption(option =>
      option
        .setName("max")
        .setDescription("Maximum Participants")
        .setRequired(true)
    )

    .addRoleOption(option =>
      option
        .setName("ping")
        .setDescription("Role to ping")
        .setRequired(false)
    ),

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
        content: "❌ Run /training-setup first.",
        ephemeral: true
      });
    }

    const serverCode = interaction.options.getString("servercode");
    const host = interaction.options.getString("host");
    const description = interaction.options.getString("description");
    const rules = interaction.options.getString("rules");
    const date = interaction.options.getString("date");
    const max = interaction.options.getInteger("max");
    const ping = interaction.options.getRole("ping");

    training.active = true;
    training.serverCode = serverCode;
    training.host = host;
    training.description = description;
    training.rules = rules;
    training.scheduledDate = date;
    training.maxParticipants = max;
    training.participants = [];
    training.pingRole = ping ? ping.id : null;
    training.guildId = interaction.guild.id;

    await training.save();

    const channel = interaction.guild.channels.cache.get(training.channelId);

    const message = await channel.messages.fetch(training.messageId);
        const {
      ActionRowBuilder,
      ButtonBuilder,
      ButtonStyle
    } = require("discord.js");

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId("training_join")
        .setLabel("✅ Join Training")
        .setStyle(ButtonStyle.Success)
    );

    const embed = new EmbedBuilder()
      .setColor("#fc8c03")
      .setTitle("🪖 PSK Training")
      .setImage("https://i.ibb.co/TDh8XG3n/Chat-GPT-Image-Jul-2-2026-05-17-09-PM.png")
      // Optional banner
      //.setImage("YOUR_BANNER_URL")

      .addFields(
        {
          name: "👤 Host",
          value: host
        },
        {
          name: "📅 Scheduled",
          value: date
        },
        {
          name: "📝 Description",
          value: description
        },
        {
          name: "📖 Rules",
          value: rules
        },
        {
          name: "👥 Participants",
          value: `# **0/${max}**`
        }
      )
      .setFooter({
        text: "Click Join Training to receive the server code."
      });

    await message.edit({
      embeds: [embed],
      components: [row]
    });

    if (ping) {
      await channel.send({
        content: `${ping}`
      });
    }

    await interaction.reply({
      content: "✅ Training started.",
      ephemeral: true
    });

  }
};