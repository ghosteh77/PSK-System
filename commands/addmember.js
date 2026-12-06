const {
  SlashCommandBuilder,
  EmbedBuilder,
  MessageFlags
} = require("discord.js");

const axios = require("axios");
const Member = require("../models/member");

const STAFF_ROLE = "1577786409173909676";

module.exports = {
  data: new SlashCommandBuilder()
    .setName("addmember")
    .setDescription("Add a member to the database")

    .addUserOption(option =>
      option
        .setName("member")
        .setDescription("Discord member")
        .setRequired(true)
    )

    .addStringOption(option =>
      option
        .setName("service_number")
        .setDescription("Service Number (AGS-91)")
        .setRequired(true)
    )

    .addStringOption(option =>
      option
        .setName("roblox_username")
        .setDescription("Roblox Username")
        .setRequired(true)
    ),

  async execute(interaction) {
    // STAFF CHECK
    if (!interaction.member.roles.cache.has(STAFF_ROLE)) {
      return interaction.reply({
        content: "❌ You don't have permission.",
        flags: MessageFlags.Ephemeral
      });
    }

    // Acknowledge interaction immediately to prevent 3-second timeout
    await interaction.deferReply();

    const discordUser = interaction.options.getUser("member");
    const serviceNumber = interaction.options.getString("service_number");
    const robloxUsername = interaction.options.getString("roblox_username");

    try {
      // FIND ROBLOX USER
      const userResponse = await axios.post(
        "https://users.roblox.com/v1/usernames/users",
        {
          usernames: [robloxUsername],
          excludeBannedUsers: false
        }
      );

      const robloxUser = userResponse.data.data[0];

      if (!robloxUser) {
        return interaction.editReply({
          content: "❌ Roblox user not found."
        });
      }

      // GET ROBLOX AVATAR
      const avatarResponse = await axios.get(
        `https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${robloxUser.id}&size=420x420&format=Png&isCircular=false`
      );

      const avatar = avatarResponse.data.data[0]?.imageUrl || null;

      // CHECK EXISTING MEMBER
      const existing = await Member.findOne({
        discordId: discordUser.id
      });

      if (existing) {
        return interaction.editReply({
          content: "❌ Member already exists."
        });
      }

      // CREATE MEMBER
      await Member.create({
        discordId: discordUser.id,
        serviceNumber,
        robloxId: String(robloxUser.id),
        robloxUsername: robloxUser.name,
        robloxDisplayName: robloxUser.displayName,
        avatarUrl: avatar,
        cp: 0,
        addedBy: interaction.user.tag
      });

      // =========================
      // WELCOME DM
      // =========================

      const welcomeEmbed = new EmbedBuilder()
        .setColor("Green")
        .setTitle("🎉 Welcome to PSK!")
        .setDescription(
          `Welcome to the **Polizei-Spezialkommando**, ${discordUser}!\n\n` +
          `You have officially been added to the PSK system. 🚔\n\n` +
          `Please make sure you read the relevant PSK information and follow the instructions provided by your leadership.`
        )
        .addFields(
          {
            name: "Service Number",
            value: serviceNumber,
            inline: true
          },
          {
            name: "Roblox Username",
            value: robloxUser.name,
            inline: true
          },
          {
            name: "Roblox Display Name",
            value: robloxUser.displayName,
            inline: true
          }
        )
        .setThumbnail(avatar)
        .setFooter({
          text: "PSK Official System"
        })
        .setTimestamp();

      try {
        await discordUser.send({
          embeds: [welcomeEmbed]
        });
      } catch (dmError) {
        console.log(`⚠️ Could not DM ${discordUser.tag}.`);
      }

      // =========================
      // STAFF CONFIRMATION
      // =========================

      const embed = new EmbedBuilder()
        .setColor("Blue")
        .setTitle("✅ Member Added")
        .setThumbnail(avatar)
        .addFields(
          {
            name: "Discord User",
            value: `<@${discordUser.id}>`
          },
          {
            name: "Service Number",
            value: serviceNumber
          },
          {
            name: "Username",
            value: robloxUser.name,
            inline: true
          },
          {
            name: "Display Name",
            value: robloxUser.displayName,
            inline: true
          },
          {
            name: "Roblox ID",
            value: String(robloxUser.id)
          }
        );

      await interaction.editReply({
        embeds: [embed]
      });

    } catch (err) {
      console.error(err);

      if (interaction.deferred || interaction.replied) {
        await interaction.editReply({
          content: "❌ Error adding member."
        });
      } else {
        await interaction.reply({
          content: "❌ Error adding member.",
          flags: MessageFlags.Ephemeral
        });
      }
    }
  }
};
