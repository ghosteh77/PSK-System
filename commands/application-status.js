
const {
  SlashCommandBuilder,
  ContainerBuilder,
  MediaGalleryBuilder,
  MediaGalleryItemBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags
} = require("discord.js");

const STAFF_ROLE = "1577786409186623524";
const PING_ROLE = "1577786409069060098";

const ApplicationSettings = require("../models/applicationSettings");
const updateMemberDashboard = require("../utils/updateMemberDashboard");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("application-status")
    .setDescription("Change the application status")
    .addStringOption(option =>
      option
        .setName("status")
        .setDescription("Choose whether applications are open or closed")
        .setRequired(true)
        .addChoices(
          { name: "Open", value: "open" },
          { name: "Close", value: "closed" }
        )
    ),

  async execute(interaction) {
    if (!interaction.member.roles.cache.has(STAFF_ROLE)) {
      return interaction.reply({
        content: "❌ You don't have permission.",
        ephemeral: true
      });
    }

    await interaction.deferReply({ ephemeral: true });

    const status = interaction.options.getString("status");
    const isOpen = status === "open";

    const banner = isOpen
      ? "https://i.ibb.co/GQJGgmP3/Application-Open.png"
      : "https://i.ibb.co/0VZkCDJB/Applications-Closed.png";

    const container = new ContainerBuilder()
  .addTextDisplayComponents(
    new TextDisplayBuilder().setContent("@everyone")
  )
  .addSeparatorComponents(
    new SeparatorBuilder().setDivider(true)
  )
      .setAccentColor(isOpen ? 0x2CFC03 : 0xFC0303)
      .addMediaGalleryComponents(
        new MediaGalleryBuilder().addItems(
          new MediaGalleryItemBuilder().setURL(banner)
        )
      )
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          isOpen
            ? "🇩🇪\nDie Bewerbungsphase ist derzeit geöffnet!\nEs kann bis zu 3 Tage dauern, bis unsere Supportmitglieder auf Ihre Bewerbung antworten."
            : "🇩🇪\nDie Bewerbungen sind derzeit geschlossen."
        )
      )
      .addSeparatorComponents(
        new SeparatorBuilder().setDivider(true)
      )
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          isOpen
            ? "🇬🇧\nThe applications are currently open!\nPlease allow up to 3 days for our staff team to respond to your application."
            : "🇬🇧\nThe applications are currently closed."
        )
      )
      .addSeparatorComponents(
        new SeparatorBuilder().setDivider(true)
      );

    const buttons = [];

    if (isOpen) {
      buttons.push(
        new ButtonBuilder()
          .setLabel("📋 Apply Here")
          .setStyle(ButtonStyle.Link)
          .setURL("https://discord.com/channels/1537037770202284133/1547626510477828096")
      );
    }

    buttons.push(
      new ButtonBuilder()
        .setLabel("ℹ️ Requirements / Anforderungen")
        .setStyle(ButtonStyle.Link)
        .setURL("https://discord.com/channels/1537037770202284133/1547627956803735563"),

      new ButtonBuilder()
        .setCustomId("application_appeal")
        .setLabel("⛔ Appeal Application Ban")
        .setStyle(ButtonStyle.Secondary)
    );

    container.addActionRowComponents(
      new ActionRowBuilder().addComponents(buttons)
    );

    const settings = await ApplicationSettings.findOneAndUpdate(
      {},
      { status },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    let announcement = null;

    if (settings.announcementChannelId && settings.announcementMessageId) {
      const channel = await interaction.client.channels.fetch(
        settings.announcementChannelId
      ).catch(() => null);

      if (channel && channel.messages) {
        announcement = await channel.messages.fetch(
          settings.announcementMessageId
        ).catch(() => null);
      }
    }

    if (announcement) {
      await announcement.edit({
        components: [container],
        flags: MessageFlags.IsComponentsV2
      });
    } else {
const message = await interaction.channel.send({
  components: [container],
  flags: MessageFlags.IsComponentsV2,
  allowedMentions: {
    parse: ["everyone"]
  }
});

      settings.announcementChannelId = message.channel.id;
      settings.announcementMessageId = message.id;
      await settings.save();
    }

    await updateMemberDashboard(interaction.client);

    return interaction.editReply({
      content: `✅ Applications are now **${status}**. The announcement has been updated.`
    });
  }
};
