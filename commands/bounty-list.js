const {
  SlashCommandBuilder,
  AttachmentBuilder
} = require("discord.js");

const Bounty = require("../models/Bounty");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("bounty-list")
    .setDescription("View all active bounties"),

  async execute(interaction) {

    const bounties = await Bounty.find();

    if (!bounties.length) {
      return interaction.reply({
        content: "❌ There are currently no active bounties.",
        ephemeral: true
      });
    }

    let content = "";

    bounties.forEach((bounty, index) => {

      content +=
`---------------
Bounty ${index + 1}
Username: ${bounty.username}
Display Name: ${bounty.displayName}
Reward: ${bounty.reward} CP
Profile Link: https://www.roblox.com/users/${bounty.robloxId}/profile
---------------

`;

    });

    const attachment = new AttachmentBuilder(
      Buffer.from(content, "utf8"),
      { name: "bounty-list.txt" }
    );

    await interaction.reply({
      files: [attachment],
      ephemeral: true
    });

  }
};