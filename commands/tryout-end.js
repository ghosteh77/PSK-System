
const { SlashCommandBuilder } = require("discord.js");

const Tryout = require("../models/Tryout");
const config = require("../utils/tryoutConfig");
const { updateTryoutPost } = require("../utils/tryoutButtons");
const { updateTryoutAnnouncement } = require("../utils/tryoutAnnouncement");
const updateMemberDashboard = require("../utils/updateMemberDashboard");

module.exports = {
    data: new SlashCommandBuilder()
        .setName("tryout-end")
        .setDescription("End a scheduled or ongoing tryout.")
        .addStringOption(option =>
            option.setName("tryout")
                .setDescription("Select the tryout to end")
                .setRequired(true)
                .setAutocomplete(true)
        ),

    async autocomplete(interaction) {
        if (!interaction.member.roles.cache.has(config.HOST_ROLE_ID)) {
            return interaction.respond([]);
        }

        const focused = interaction.options.getFocused().toLowerCase();

        const tryouts = await Tryout.find({
            guildId: interaction.guild.id,
            status: { $in: ["scheduled", "started"] }
        }).limit(25);

        const choices = tryouts
            .filter(tryout =>
                tryout.title.toLowerCase().includes(focused)
            )
            .map(tryout => ({
                name: `${tryout.title} (${tryout.status})`.slice(0, 100),
                value: tryout._id.toString()
            }));

        await interaction.respond(choices);
    },

    async execute(interaction) {
        try {
            if (!interaction.member.roles.cache.has(config.HOST_ROLE_ID)) {
                return interaction.reply({
                    content: "❌ Only Tryout Hosts can end tryouts.",
                    ephemeral: true
                });
            }

            await interaction.deferReply({ ephemeral: true });

            const tryoutId = interaction.options.getString("tryout");

            const tryout = await Tryout.findOne({
                _id: tryoutId,
                guildId: interaction.guild.id
            });

            if (!tryout) {
                return interaction.editReply("❌ Tryout not found.");
            }

            if (!["scheduled", "started"].includes(tryout.status)) {
                return interaction.editReply(
                    "❌ This tryout has already ended or been cancelled."
                );
            }

            // Remove Tryout Attendee role from registered attendees
            const TRYOUT_ATTENDEE_ROLE_ID = "1575584333731864606";

            for (const attendee of endedAttendees) {
                try {
                    const member = await interaction.guild.members.fetch(
                        attendee.userId
                    );

                    const otherTryouts = await Tryout.find({
                        guildId: tryout.guildId,
                        _id: { $ne: tryout._id },
                        status: "scheduled",
                        "attendees.userId": attendee.userId
                    });

                    if (otherTryouts.length === 0) {
                        await member.roles.remove(TRYOUT_ATTENDEE_ROLE_ID);
                    }
                } catch (error) {
                    console.error(
                        `TRYOUT ROLE REMOVAL ERROR for ${attendee.userId}:`,
                        error
                    );
                }
            }

            // Mark tryout as completed
           const endedAttendees = [...(tryout.attendees || [])];

tryout.completedAttendees = [
    ...(tryout.completedAttendees || []),
    ...endedAttendees.map(attendee =>
        typeof attendee.toObject === "function"
            ? attendee.toObject()
            : attendee
    )
];

tryout.attendees = [];
tryout.status = "completed";

            // Refresh tryout announcement
            await updateTryoutPost(interaction.client, tryout);
            await updateTryoutAnnouncement(interaction.client);

            // Refresh PSK Official Statistics dashboard
            await updateMemberDashboard(interaction.client);

            return interaction.editReply(
                `✅ Tryout **${tryout.title}** has been ended.`
            );

        } catch (error) {
            console.error("TRYOUT END ERROR:", error);

            return interaction.editReply(
                "❌ Something went wrong while ending the tryout."
            );
        }
    }
};
