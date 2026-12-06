
const {
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    ActionRowBuilder,
    EmbedBuilder,
    ButtonBuilder,
    ButtonStyle
} = require("discord.js");

const Tryout = require("../models/Tryout");
const TryoutBan = require("../models/TryoutBan");
const { updateTryoutAnnouncement } = require("./tryoutAnnouncement");

async function updateTryoutPost(client) {
    await updateTryoutAnnouncement(client);
}

// ATTEND BUTTON
async function handleTryoutButton(interaction) {
    if (!interaction.customId.startsWith("tryout_attend_")) {
        return false;
    }

    try {
        const tryoutId = interaction.customId.replace("tryout_attend_", "");

        const tryout = await Tryout.findById(tryoutId);

        if (!tryout || tryout.guildId !== interaction.guildId || tryout.status !== "scheduled") {
            await interaction.reply({
                content: "❌ This tryout is no longer available.",
                ephemeral: true
            });
            return true;
        }

        const ban = await TryoutBan.findOne({
            guildId: tryout.guildId,
            userId: interaction.user.id
        });

        if (ban) {
            await interaction.reply({
                content: `❌ You are banned from PSK tryouts.\n**Reason:** ${ban.reason}`,
                ephemeral: true
            });
            return true;
        }

        const alreadyRegistered = tryout.attendees.some(
            attendee => attendee.userId === interaction.user.id
        );

        if (alreadyRegistered) {
            await interaction.reply({
                content: "You are already registered for this tryout.",
                ephemeral: true
            });
            return true;
        }

        if (tryout.attendees.length >= tryout.maxAttendees) {
            await interaction.reply({
                content: "❌ This tryout is full.",
                ephemeral: true
            });
            return true;
        }

        const modal = new ModalBuilder()
            .setCustomId(`tryout_register_modal_${tryoutId}`)
            .setTitle("Register for Tryout");

        const usernameInput = new TextInputBuilder()
            .setCustomId("roblox_username")
            .setLabel("What is your Roblox username?")
            .setPlaceholder("Enter your Roblox username")
            .setStyle(TextInputStyle.Short)
            .setRequired(true)
            .setMaxLength(20);

        modal.addComponents(
            new ActionRowBuilder().addComponents(usernameInput)
        );

        await interaction.showModal(modal);
        return true;

    } catch (error) {
        console.error("TRYOUT BUTTON ERROR:", error);

        if (!interaction.replied && !interaction.deferred) {
            await interaction.reply({
                content: "❌ Something went wrong. Please try again.",
                ephemeral: true
            }).catch(() => {});
        }

        return true;
    }
}

// MODAL SUBMISSION
async function handleTryoutModal(interaction) {
    if (!interaction.customId.startsWith("tryout_register_modal_")) {
        return false;
    }

    // Acknowledge immediately, before database or Discord operations.
    try {
        await interaction.deferReply({ ephemeral: true });
    } catch (error) {
        console.error("TRYOUT MODAL ACKNOWLEDGEMENT ERROR:", error);
        return true;
    }

    try {
        const tryoutId = interaction.customId.replace(
            "tryout_register_modal_",
            ""
        );

        const robloxUsername = interaction.fields
            .getTextInputValue("roblox_username")
            .trim();

        const tryout = await Tryout.findById(tryoutId);

        if (!tryout || tryout.guildId !== interaction.guildId || tryout.status !== "scheduled") {
            await interaction.editReply("❌ This tryout is no longer available.");
            return true;
        }

        const ban = await TryoutBan.findOne({
            guildId: tryout.guildId,
            userId: interaction.user.id
        });

        if (ban) {
            await interaction.editReply(
                `❌ You are banned from PSK tryouts.\n**Reason:** ${ban.reason}`
            );
            return true;
        }

        if (tryout.attendees.some(a => a.userId === interaction.user.id)) {
            await interaction.editReply("You are already registered.");
            return true;
        }

        if (tryout.attendees.length >= tryout.maxAttendees) {
            await interaction.editReply("❌ This tryout is full.");
            return true;
        }

        tryout.attendees.push({
            userId: interaction.user.id,
            robloxUsername,
            confirmed: false
        });

        await tryout.save();

        const TRYOUT_ATTENDEE_ROLE_ID = "1577786409056604362";

        try {
            const guild = await interaction.client.guilds.fetch(tryout.guildId);
            const member = await guild.members.fetch(interaction.user.id);
            await member.roles.add(TRYOUT_ATTENDEE_ROLE_ID);
        } catch (error) {
            console.error("TRYOUT ATTENDEE ROLE ERROR:", error);
        }

        try {
            await updateTryoutPost(interaction.client);
        } catch (error) {
            console.error("TRYOUT ANNOUNCEMENT UPDATE ERROR:", error);
        }

        const date = `<t:${Math.floor(new Date(tryout.startTime).getTime() / 1000)}:F>`;

        const embed = new EmbedBuilder()
            .setColor(0xF1C40F)
            .setTitle("Tryout Registration")
            .setDescription(
                `You have successfully registered for **${tryout.title}**!`
            )
            .addFields(
                { name: "Tryout ID", value: String(tryout.tryoutNumber || "N/A"), inline: true },
                { name: "Type", value: tryout.tryoutType, inline: true },
                { name: "Language", value: tryout.language, inline: true },
                { name: "Roblox Username", value: robloxUsername, inline: true },
                { name: "Time", value: date },
                { name: "Host", value: `<@${tryout.hostId}>` },
                { name: "Attendance", value: "You must confirm your attendance when requested before the tryout." },
                { name: "Rules and Information", value: tryout.rules || "Follow all instructions given by the host." }
            )
            .setFooter({
                text: "Click Unregister below if you no longer wish to attend."
            });

        const unregisterButton = new ButtonBuilder()
            .setCustomId(`tryout_unregister_${tryout._id}`)
            .setLabel("Unregister")
            .setStyle(ButtonStyle.Danger);

        const row = new ActionRowBuilder().addComponents(unregisterButton);

        let dmSent = true;

        try {
            await interaction.user.send({
                embeds: [embed],
                components: [row]
            });
        } catch (error) {
            dmSent = false;
            console.error("TRYOUT DM ERROR:", error);
        }

        await interaction.editReply(
            dmSent
                ? "✅ You are registered! Check your DMs for your tryout details."
                : "✅ You are registered, but I couldn't DM you. Please enable server DMs to receive your tryout details."
        );

        return true;

    } catch (error) {
        console.error("TRYOUT MODAL ERROR:", error);

        await interaction.editReply(
            "❌ Could not complete your registration."
        ).catch(() => {});

        return true;
    }
}

// DM UNREGISTER BUTTON
async function handleTryoutUnregister(interaction) {
    if (!interaction.customId.startsWith("tryout_unregister_")) {
        return false;
    }

    try {
        const tryoutId = interaction.customId.replace(
            "tryout_unregister_",
            ""
        );

        const tryout = await Tryout.findById(tryoutId);

        if (!tryout) {
            await interaction.reply({
                content: "This tryout could not be found.",
                ephemeral: true
            });
            return true;
        }

        const attendeeIndex = tryout.attendees.findIndex(
            attendee => attendee.userId === interaction.user.id
        );

        if (attendeeIndex === -1) {
            await interaction.reply({
                content: "You are not registered for this tryout.",
                ephemeral: true
            });
            return true;
        }

        tryout.attendees.splice(attendeeIndex, 1);
        await tryout.save();

        const TRYOUT_ATTENDEE_ROLE_ID = "1577786409056604362";

        try {
            const guild = await interaction.client.guilds.fetch(tryout.guildId);
            const member = await guild.members.fetch(interaction.user.id);

            const otherTryouts = await Tryout.find({
                guildId: tryout.guildId,
                status: "scheduled",
                "attendees.userId": interaction.user.id
            });

            if (otherTryouts.length === 0) {
                await member.roles.remove(TRYOUT_ATTENDEE_ROLE_ID);
            }
        } catch (error) {
            console.error("TRYOUT ATTENDEE ROLE REMOVAL ERROR:", error);
        }

        await updateTryoutPost(interaction.client);

        await interaction.update({
            content: "You have successfully unregistered from this tryout.",
            embeds: [],
            components: []
        });

        return true;

    } catch (error) {
        console.error("TRYOUT UNREGISTER ERROR:", error);

        if (!interaction.replied && !interaction.deferred) {
            await interaction.reply({
                content: "❌ Could not unregister you.",
                ephemeral: true
            }).catch(() => {});
        }

        return true;
    }
}

module.exports = {
    handleTryoutButton,
    handleTryoutModal,
    handleTryoutUnregister,
    updateTryoutPost
};
