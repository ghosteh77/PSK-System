const {
  SlashCommandBuilder,
  EmbedBuilder
} = require("discord.js");

const axios = require("axios");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("username")
    .setDescription("View a Roblox profile")
    .addStringOption(option =>
      option
        .setName("username")
        .setDescription("Roblox username")
        .setRequired(true)
    ),

  async execute(interaction) {

    const username = interaction.options.getString("username");

    try {

      const userResponse = await axios.post(
        "https://users.roblox.com/v1/usernames/users",
        {
          usernames: [username],
          excludeBannedUsers: false
        }
      );

      const user = userResponse.data.data[0];

      if (!user) {
        return interaction.reply({
          content: "❌ Roblox user not found."
        });
      }

      const avatarResponse = await axios.get(
        `https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${user.id}&size=420x420&format=Png&isCircular=false`
      );

      const avatar = avatarResponse.data.data[0].imageUrl;

      const embed = new EmbedBuilder()
        .setColor("#ed2755")
        .setTitle("👤 Roblox Profile")
        .setThumbnail(avatar)
        .addFields(
          {
            name: "Username",
            value: user.name,
            inline: true
          },
          {
            name: "Display Name",
            value: user.displayName,
            inline: true
          },
          {
            name: "User ID",
            value: String(user.id),
            inline: true
          }
        )
        .setURL(`https://www.roblox.com/users/${user.id}/profile`);

      await interaction.reply({
        embeds: [embed]
      });

    } catch (error) {
      console.error(error);

      await interaction.reply({
        content: "❌ Failed to fetch Roblox profile."
      });
    }
  }
};