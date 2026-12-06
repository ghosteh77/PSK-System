const { SlashCommandBuilder } = require("discord.js");

const AcademyMember = require("../models/academyMember");
const updateMemberDashboard = require("../utils/updateMemberDashboard");

const STAFF_ROLE_ID = "1577786409173909676";

module.exports = {
    data: new SlashCommandBuilder()
        .setName("removeacademymember")
        .setDescription("Remove a member from the Academy Members database.")
        .addUserOption(option =>
            option
                .setName("member")
                .setDescription("The member to remove")
                .setRequired(true)
        ),

    async execute(interaction) {
        if (!interaction.member.roles.cache.has(STAFF_ROLE_ID)) {
            return interaction.reply({
                content: "❌ You do not have permission to use this command.",
                ephemeral: true
            });
        }

        await interaction.deferReply({ ephemeral: true });

        try {
            const user = interaction.options.getUser("member");

            const removed = await AcademyMember.findOneAndDelete({
                discordId: user.id
            });

            if (!removed) {
                return interaction.editReply({
                    content: "❌ This member is not registered as an Academy Member."
                });
            }

            await updateMemberDashboard(interaction.client);

            return interaction.editReply({
                content: `✅ ${user.tag} has been removed from Academy Members. The dashboard has been updated.`
            });

        } catch (error) {
            console.error("Remove Academy Member error:", error);

            return interaction.editReply({
                content: "❌ Something went wrong while removing this member."
            });
        }
    }
};