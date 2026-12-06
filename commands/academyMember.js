
const {
    SlashCommandBuilder,
    PermissionFlagsBits
} = require("discord.js");

const AcademyMember = require("../models/academyMember");
const updateMemberDashboard = require("../utils/updateMemberDashboard");

const STAFF_ROLE_ID = "1577786409173909676";

module.exports = {
    data: new SlashCommandBuilder()
        .setName("academymember")
        .setDescription("Add a member to the PSK Academy statistics.")
        .addUserOption(option =>
            option
                .setName("member")
                .setDescription("Discord member to add")
                .setRequired(true)
        )
        .addStringOption(option =>
            option
                .setName("roblox_username")
                .setDescription("Member's Roblox username")
                .setRequired(true)
        )
        .addStringOption(option =>
            option
                .setName("roblox_id")
                .setDescription("Member's Roblox user ID")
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
            const discordMember = interaction.options.getUser("member");
            const robloxUsername = interaction.options.getString("roblox_username");
            const robloxId = interaction.options.getString("roblox_id");

            const existing = await AcademyMember.findOne({
                discordId: discordMember.id
            });

            if (existing) {
                return interaction.editReply({
                    content: "❌ This member is already registered as an Academy Member."
                });
            }

            await AcademyMember.create({
                discordId: discordMember.id,
                robloxUsername,
                robloxId,
                addedBy: interaction.user.id
            });

            await updateMemberDashboard(interaction.client);

            return interaction.editReply({
                content: `✅ ${discordMember} has been added to the Academy Members database. The dashboard has been updated.`
            });

        } catch (error) {
            console.error("Academy Member command error:", error);

            return interaction.editReply({
                content: "❌ Something went wrong while adding the Academy Member."
            });
        }
    }
};
