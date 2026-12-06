const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const AcademyMember = require("../models/academyMember");

module.exports = {
    data: new SlashCommandBuilder()
        .setName("academymembers")
        .setDescription("View everyone registered as an Academy Member."),

    async execute(interaction) {
        await interaction.deferReply({ ephemeral: true });

        try {
            const members = await AcademyMember.find().sort({ joinedAt: 1 });

            if (members.length === 0) {
                return interaction.editReply({
                    content: "There are currently no registered Academy Members."
                });
            }

            const embed = new EmbedBuilder()
                .setColor("#FFFF00")
                .setTitle("🎓 PSK | Academy Members")
                .setDescription(
                    members.map((member, index) =>
                        `**${index + 1}.** <@${member.discordId}>\n` +
                        `> **Roblox Username:** ${member.robloxUsername}\n` +
                        `> **Roblox ID:** ${member.robloxId}\n` +
                        `> **Joined:** <t:${Math.floor(new Date(member.joinedAt).getTime() / 1000)}:d>`
                    ).join("\n\n")
                )
                .setFooter({
                    text: `Total Academy Members: ${members.length}`
                })
                .setTimestamp();

            return interaction.editReply({
                embeds: [embed]
            });

        } catch (error) {
            console.error("Academy Members command error:", error);

            return interaction.editReply({
                content: "❌ Could not retrieve the Academy Members list."
            });
        }
    }
};