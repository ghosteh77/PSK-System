const {
  SlashCommandBuilder,
  EmbedBuilder
} = require("discord.js");

const Member = require("../models/member");

const STAFF_ROLE = "1577786409186623524";

module.exports = {
  data: new SlashCommandBuilder()
    .setName("cp-remove")
    .setDescription("Remove CP from a member")
    .addUserOption(option =>
      option
        .setName("member")
        .setDescription("Member")
        .setRequired(true)
    )
    .addIntegerOption(option =>
      option
        .setName("amount")
        .setDescription("Amount of CP to remove")
        .setRequired(true)
    )
    .addStringOption(option =>
      option
        .setName("reason")
        .setDescription("Reason for removing CP")
        .setRequired(true)
    ),

  async execute(interaction) {

    if (!interaction.member.roles.cache.has(STAFF_ROLE)) {
      return interaction.reply({
        content: "❌ You do not have permission.",
        ephemeral: true
      });
    }

    const user =
      interaction.options.getUser("member");

    const amount =
      interaction.options.getInteger("amount");

    const reason =
      interaction.options.getString("reason");

    const member =
      await Member.findOne({
        discordId: user.id
      });

    if (!member) {
      return interaction.reply({
        content: "❌ Member not found.",
        ephemeral: true
      });
    }

    member.cp -= amount;

    if (member.cp < 0) {
      member.cp = 0;
    }

    await member.save();

   const logChannel = interaction.client.channels.cache.get("1515053485262110810");

const logEmbed = new EmbedBuilder()
  .setColor("Red")
  .setTitle("❌ CP Removed")
  .addFields(
    {
      name: "Member",
      value: `<@${user.id}>`
    },
    {
      name: "Removed",
      value: `${amount} CP`,
      inline: true
    },
    {
      name: "New Total",
      value: `${member.cp} CP`,
      inline: true
    },
    {
      name: "Reason",
      value: reason
    },
    {
      name: "Removed By",
      value: `<@${interaction.user.id}>`
    }
  )
  .setTimestamp();

if (logChannel) {
  await logChannel.send({
    embeds: [logEmbed]
  });
}

const replyEmbed = new EmbedBuilder()
  .setColor("Red")
  .setTitle("❌ CP Removed")
  .setDescription(`Successfully removed **${amount} CP** from <@${user.id}>.`)
  .addFields(
    {
      name: "New Total",
      value: `${member.cp} CP`
    }
  )
  .setTimestamp();

await interaction.reply({
  embeds: [replyEmbed],
  ephemeral: true
});   
  }

}; 