const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");

const Tryout = require("../models/Tryout");
const TryoutCounter = require("../models/TryoutCounter");
const TryoutBan = require("../models/TryoutBan");
const TryoutLog = require("../models/TryoutLog");
const config = require("../utils/tryoutConfig");
const { updateTryoutAnnouncement } = require("../utils/tryoutAnnouncement");
const updateMemberDashboard = require("../utils/updateMemberDashboard");

const ATTENDEE_ROLE_ID = "1577786409056604362";

async function recordTryoutLog(interaction, tryout, action, details) {
    try {
        await TryoutLog.create({
            guildId: interaction.guildId,
            tryoutId: tryout._id,
            action,
            details,
            performedBy: interaction.user.id
        });
    } catch (error) {
        console.error("Tryout logging error:", error);
    }
}

module.exports = {
    data: new SlashCommandBuilder()
        .setName("tryout")
        .setDescription("Manage PSK tryouts")

        .addSubcommand(sub => sub.setName("add-attendee").setDescription("Add an attendee to a tryout")
            .addStringOption(o => o.setName("tryout").setDescription("Tryout").setRequired(true).setAutocomplete(true))
            .addUserOption(o => o.setName("user").setDescription("Attendee").setRequired(true)))

        .addSubcommand(sub => sub.setName("add-helper").setDescription("Add a helper")
            .addStringOption(o => o.setName("tryout").setDescription("Tryout").setRequired(true).setAutocomplete(true))
            .addRoleOption(o => o.setName("role").setDescription("Helper role").setRequired(true)))

        .addSubcommand(sub => sub.setName("ban-attendee").setDescription("Ban someone from tryouts")
            .addUserOption(o => o.setName("user").setDescription("User").setRequired(true))
            .addStringOption(o => o.setName("reason").setDescription("Reason").setRequired(true)))

        .addSubcommand(sub => sub.setName("cancel").setDescription("Cancel a tryout")
            .addStringOption(o => o.setName("tryout").setDescription("Tryout").setRequired(true).setAutocomplete(true))
            .addStringOption(o => o.setName("reason").setDescription("Cancellation reason").setRequired(true)))

        .addSubcommand(sub => sub.setName("create").setDescription("Create a new tryout")
            .addStringOption(o => o.setName("name").setDescription("Tryout name").setRequired(true))
            .addStringOption(o => o.setName("date").setDescription("Start date and time in ISO format").setRequired(true))
            .addIntegerOption(o => o.setName("max-attendees").setDescription("Maximum attendees").setMinValue(1).setMaxValue(100).setRequired(true))
            .addStringOption(o => o.setName("tryout-type").setDescription("Tryout type").setRequired(true).addChoices(
                { name: "Versus Members", value: "Versus Members" },
                { name: "Open Tryout", value: "Open Tryout" },
                { name: "Private Tryout", value: "Private Tryout" }
            ))
            .addStringOption(o => o.setName("language").setDescription("Language").setRequired(true).addChoices(
                { name: "English", value: "🇬🇧 (EN)" },
                { name: "German", value: "🇩🇪 (DE)" },
                { name: "Both", value: "🇬🇧 🇩🇪 (EN/DE)" }
            ))
            .addStringOption(o => o.setName("rules").setDescription("Rules").setRequired(true))
            .addStringOption(o => o.setName("instructions").setDescription("Instructions").setRequired(true))
            .addStringOption(o => o.setName("server-code").setDescription("Optional server code"))
            .addRoleOption(o => o.setName("helper-role").setDescription("Optional helper role")))

        .addSubcommand(sub => sub.setName("end").setDescription("End a tryout")
            .addStringOption(o => o.setName("tryout").setDescription("Tryout").setRequired(true).setAutocomplete(true)))

        .addSubcommand(sub => sub.setName("helper-ping").setDescription("Ping tryout helpers")
            .addStringOption(o => o.setName("tryout").setDescription("Tryout").setRequired(true).setAutocomplete(true)))

        .addSubcommand(sub => sub.setName("history").setDescription("View tryout history")
            .addUserOption(o => o.setName("user").setDescription("Optional user")))

        .addSubcommand(sub => sub.setName("info").setDescription("View tryout information")
            .addStringOption(o => o.setName("tryout").setDescription("Tryout").setRequired(true).setAutocomplete(true)))

        .addSubcommand(sub => sub.setName("log").setDescription("View tryout logs")
            .addStringOption(o => o.setName("tryout").setDescription("Tryout").setRequired(true).setAutocomplete(true)))

        .addSubcommand(sub => sub.setName("remove-attendee").setDescription("Remove an attendee")
            .addStringOption(o => o.setName("tryout").setDescription("Tryout").setRequired(true).setAutocomplete(true))
            .addUserOption(o => o.setName("user").setDescription("Attendee").setRequired(true)))

        .addSubcommand(sub => sub.setName("remove-helper").setDescription("Remove a helper")
            .addStringOption(o => o.setName("tryout").setDescription("Tryout").setRequired(true).setAutocomplete(true))
            .addRoleOption(o => o.setName("role").setDescription("Helper role").setRequired(true)))

        .addSubcommand(sub => sub.setName("start").setDescription("Start a scheduled tryout")
            .addStringOption(o => o.setName("tryout").setDescription("Tryout").setRequired(true).setAutocomplete(true))),

    async autocomplete(interaction) {
        try {
            const focused = interaction.options.getFocused();

            const tryouts = await Tryout.find({
                guildId: interaction.guildId,
                status: { $in: ["scheduled", "started"] }
            }).sort({ startTime: 1 }).limit(25);

            const choices = tryouts
                .filter(t => `${t.title} #${t.tryoutNumber}`.toLowerCase().includes(focused.toLowerCase()))
                .map(t => ({
                    name: `${t.title} (#${t.tryoutNumber})`.slice(0, 100),
                    value: String(t._id)
                }));

            await interaction.respond(choices);
        } catch (error) {
            console.error("Tryout autocomplete error:", error);
            await interaction.respond([]);
        }
    },

    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();

        const hostCommands = [
            "create", "start", "end", "cancel",
            "add-attendee", "remove-attendee",
            "add-helper", "remove-helper", "helper-ping",
            "ban-attendee", "log"
        ];

        if (
            hostCommands.includes(subcommand) &&
            !interaction.member.roles.cache.has(config.HOST_ROLE_ID)
        ) {
            return interaction.reply({
                content: "You do not have permission to manage tryouts.",
                ephemeral: true
            });
        }

        if (subcommand === "create") {
            const name = interaction.options.getString("name");
            const startTime = new Date(interaction.options.getString("date"));
            const maxAttendees = interaction.options.getInteger("max-attendees");
            const tryoutType = interaction.options.getString("tryout-type");
            const language = interaction.options.getString("language");
            const rules = interaction.options.getString("rules");
            const instructions = interaction.options.getString("instructions");
            const serverCode = interaction.options.getString("server-code") || "";
            const helperRole = interaction.options.getRole("helper-role");

            if (Number.isNaN(startTime.getTime()) || startTime <= new Date()) {
                return interaction.reply({
                    content: "Please provide a valid future date and time.",
                    ephemeral: true
                });
            }

            await interaction.deferReply({ ephemeral: true });

            try {
const counter = await TryoutCounter.findOneAndUpdate(
    { _id: "tryoutNumber" },
    { $inc: { sequence: 1 } },
    {
        new: true,
        upsert: true,
        setDefaultsOnInsert: true
    }
);

const tryoutNumber = counter.sequence;
                const tryout = await Tryout.create({
                    guildId: interaction.guildId,
                    title: name,
                    tryoutNumber: tryoutNumber,
                    tryoutType,
                    language,
                    hostId: interaction.user.id,
                    startTime,
                    maxAttendees,
                    rules,
                    details: instructions,
                    serverCode,
                    helperRoleIds: helperRole ? [helperRole.id] : [],
                    status: "scheduled"
                });

                await recordTryoutLog(
                    interaction,
                    tryout,
                    "Tryout Created",
                    `Created tryout: ${tryout.title}`
                );

                await updateTryoutAnnouncement(interaction.client);
                await updateMemberDashboard(interaction.client);

                return interaction.editReply(`Tryout **${name}** (#${tryoutNumber}) has been created successfully.`);
            } catch (error) {
                console.error("Tryout creation error:", error);
                return interaction.editReply("There was an error creating the tryout.");
            }
        }

        if (subcommand === "start" || subcommand === "end") {
            await interaction.deferReply({ ephemeral: true });

            try {
                const tryout = await Tryout.findOne({
                    _id: interaction.options.getString("tryout"),
                    guildId: interaction.guildId
                });

                if (!tryout) return interaction.editReply("That tryout could not be found.");

                if (subcommand === "start") {
                    if (tryout.status !== "scheduled") {
                        return interaction.editReply("This tryout is not scheduled.");
                    }

                    tryout.status = "started";
                    await tryout.save();

                    await recordTryoutLog(interaction, tryout, "Tryout Started", `Started ${tryout.title}.`);

                    await updateTryoutAnnouncement(interaction.client);
                    await updateMemberDashboard(interaction.client);

                    return interaction.editReply(`Tryout **${tryout.title}** has started.`);
                }

                if (!["started", "scheduled"].includes(tryout.status)) {
                    return interaction.editReply("This tryout has already ended or been cancelled.");
                }

                tryout.status = "completed";
                await tryout.save();

                await recordTryoutLog(interaction, tryout, "Tryout Ended", `Ended ${tryout.title}.`);

                for (const attendee of tryout.attendees) {
                    const hasAnotherTryout = await Tryout.exists({
                        _id: { $ne: tryout._id },
                        guildId: interaction.guildId,
                        status: "scheduled",
                        "attendees.userId": attendee.userId
                    });

                    if (!hasAnotherTryout) {
                        try {
                            const member = await interaction.guild.members.fetch(attendee.userId);
                            await member.roles.remove(ATTENDEE_ROLE_ID);
                        } catch (error) {
                            console.error("Could not remove attendee role:", error);
                        }
                    }
                }

                await updateTryoutAnnouncement(interaction.client);
                await updateMemberDashboard(interaction.client);

                return interaction.editReply(`Tryout **${tryout.title}** has ended.`);
            } catch (error) {
                console.error("Tryout status error:", error);
                return interaction.editReply("There was an error updating the tryout.");
            }
        }

        if (subcommand === "add-attendee" || subcommand === "remove-attendee") {
            await interaction.deferReply({ ephemeral: true });

            try {
                const tryout = await Tryout.findOne({
                    _id: interaction.options.getString("tryout"),
                    guildId: interaction.guildId
                });

                if (!tryout) return interaction.editReply("That tryout could not be found.");
                if (tryout.status !== "scheduled") {
                    return interaction.editReply("Attendees can only be changed for scheduled tryouts.");
                }

                const user = interaction.options.getUser("user");
                const existingIndex = tryout.attendees.findIndex(a => a.userId === user.id);

                if (subcommand === "add-attendee") {
                    if (existingIndex !== -1) return interaction.editReply("That user is already registered.");
                    if (tryout.attendees.length >= tryout.maxAttendees) {
                        return interaction.editReply("This tryout has reached its attendee limit.");
                    }

                    tryout.attendees.push({
                        userId: user.id,
                        robloxUsername: "Added by host",
                        confirmed: false
                    });

                    await tryout.save();

                    const member = await interaction.guild.members.fetch(user.id);
                    await member.roles.add(ATTENDEE_ROLE_ID);

                    await recordTryoutLog(interaction, tryout, "Attendee Added", `Added ${user.tag} (${user.id}).`);

                    await updateTryoutAnnouncement(interaction.client);
                    await updateMemberDashboard(interaction.client);

                    return interaction.editReply(`${user} has been added to **${tryout.title}**.`);
                }

                if (existingIndex === -1) return interaction.editReply("That user is not registered for this tryout.");

                tryout.attendees.splice(existingIndex, 1);
                await tryout.save();

                const hasAnotherTryout = await Tryout.exists({
                    _id: { $ne: tryout._id },
                    guildId: interaction.guildId,
                    status: "scheduled",
                    "attendees.userId": user.id
                });

                if (!hasAnotherTryout) {
                    try {
                        const member = await interaction.guild.members.fetch(user.id);
                        await member.roles.remove(ATTENDEE_ROLE_ID);
                    } catch (error) {
                        console.error("Could not remove attendee role:", error);
                    }
                }

                await recordTryoutLog(interaction, tryout, "Attendee Removed", `Removed ${user.tag} (${user.id}).`);

                await updateTryoutAnnouncement(interaction.client);
                await updateMemberDashboard(interaction.client);

                return interaction.editReply(`${user} has been removed from **${tryout.title}**.`);
            } catch (error) {
                console.error("Tryout attendee management error:", error);
                return interaction.editReply("There was an error managing the attendee.");
            }
        }

        if (subcommand === "add-helper" || subcommand === "remove-helper") {
            await interaction.deferReply({ ephemeral: true });

            try {
                const tryout = await Tryout.findOne({
                    _id: interaction.options.getString("tryout"),
                    guildId: interaction.guildId
                });

                if (!tryout) return interaction.editReply("That tryout could not be found.");

                if (!["scheduled", "started"].includes(tryout.status)) {
                    return interaction.editReply("Helpers can only be changed for scheduled or active tryouts.");
                }

                const role = interaction.options.getRole("role");
                const alreadyAdded = tryout.helperRoleIds.includes(role.id);

                if (subcommand === "add-helper") {
                    if (alreadyAdded) {
                        return interaction.editReply("That role is already assigned as a helper.");
                    }

                    tryout.helperRoleIds.push(role.id);
                    await tryout.save();

                    await recordTryoutLog(interaction, tryout, "Helper Added", `Added helper role ${role.name} (${role.id}).`);

                    await updateTryoutAnnouncement(interaction.client);
                    await updateMemberDashboard(interaction.client);

                    return interaction.editReply(`${role} has been added as a helper for **${tryout.title}**.`);
                }

                if (!alreadyAdded) {
                    return interaction.editReply("That role is not assigned to this tryout.");
                }

                tryout.helperRoleIds = tryout.helperRoleIds.filter(id => id !== role.id);
                await tryout.save();

                await recordTryoutLog(interaction, tryout, "Helper Removed", `Removed helper role ${role.name} (${role.id}).`);

                await updateTryoutAnnouncement(interaction.client);
                await updateMemberDashboard(interaction.client);

                return interaction.editReply(`${role} has been removed as a helper from **${tryout.title}**.`);
            } catch (error) {
                console.error("Tryout helper management error:", error);
                return interaction.editReply("There was an error managing the helper role.");
            }
        }

        if (subcommand === "info") {
            await interaction.deferReply({ ephemeral: true });

            try {
                const tryout = await Tryout.findOne({
                    _id: interaction.options.getString("tryout"),
                    guildId: interaction.guildId
                });

                if (!tryout) return interaction.editReply("That tryout could not be found.");

                const embed = new EmbedBuilder()
                    .setTitle(`${tryout.title} (#${tryout.tryoutNumber})`)
                    .setColor(0x2878B5)
                    .addFields(
                        { name: "Type", value: tryout.tryoutType || "Not specified", inline: true },
                        { name: "Status", value: tryout.status, inline: true },
                        { name: "Language", value: tryout.language || "Not specified", inline: true },
                        { name: "Host", value: `<@${tryout.hostId}>`, inline: true },
                        { name: "Start time", value: `<t:${Math.floor(new Date(tryout.startTime).getTime() / 1000)}:F>`, inline: true },
                        { name: "Attendees", value: `${tryout.attendees.length}/${tryout.maxAttendees}`, inline: true },
                        { name: "Helpers", value: tryout.helperRoleIds.length ? tryout.helperRoleIds.map(id => `<@&${id}>`).join(", ") : "None" },
                        { name: "Rules", value: (tryout.rules || "None").slice(0, 1024) },
                        { name: "Instructions", value: (tryout.details || "None").slice(0, 1024) }
                    )
                    .setTimestamp();

                if (tryout.serverCode) {
                    embed.addFields({ name: "Server code", value: tryout.serverCode.slice(0, 1024) });
                }

                return interaction.editReply({ embeds: [embed] });
            } catch (error) {
                console.error("Tryout info error:", error);
                return interaction.editReply("There was an error retrieving that tryout.");
            }
        }

        if (subcommand === "history") {
            await interaction.deferReply({ ephemeral: true });

            try {
                const user = interaction.options.getUser("user") || interaction.user;

                const tryouts = await Tryout.find({
    guildId: interaction.guildId,
    $or: [
        { "attendees.userId": user.id },
        { "completedAttendees.userId": user.id }
    ]
}).sort({ startTime: -1 }).limit(10);

                if (!tryouts.length) {
                    return interaction.editReply(`No tryout history found for ${user.tag}.`);
                }

                const history = tryouts.map(t => {
                    const attendee =
    t.attendees.find(a => a.userId === user.id) ||
    (t.completedAttendees || []).find(a => a.userId === user.id);
                    const date = `<t:${Math.floor(new Date(t.startTime).getTime() / 1000)}:d>`;
                    return `**${t.title} (#${t.tryoutNumber})** — ${t.status} — ${date}\nRoblox username: ${attendee?.robloxUsername || "Not provided"}`;
                });

                const embed = new EmbedBuilder()
                    .setTitle(`Tryout history: ${user.username}`)
                    .setColor(0x2878B5)
                    .setDescription(history.join("\n\n").slice(0, 4000))
                    .setFooter({ text: "Showing up to 10 tryouts" });

                return interaction.editReply({ embeds: [embed] });
            } catch (error) {
                console.error("Tryout history error:", error);
                return interaction.editReply("There was an error retrieving tryout history.");
            }
        }

        if (subcommand === "cancel") {
            await interaction.deferReply({ ephemeral: true });

            try {
                const tryout = await Tryout.findOne({
                    _id: interaction.options.getString("tryout"),
                    guildId: interaction.guildId
                });

                if (!tryout) {
                    return interaction.editReply("That tryout could not be found.");
                }

                if (!["scheduled", "started"].includes(tryout.status)) {
                    return interaction.editReply("This tryout has already ended or been cancelled.");
                }

                const reason = interaction.options.getString("reason");

                tryout.status = "cancelled";
                await tryout.save();

                await recordTryoutLog(interaction, tryout, "Tryout Cancelled", `Reason: ${reason}`);

                for (const attendee of tryout.attendees) {
                    const hasAnotherTryout = await Tryout.exists({
                        _id: { $ne: tryout._id },
                        guildId: interaction.guildId,
                        status: "scheduled",
                        "attendees.userId": attendee.userId
                    });

                    if (!hasAnotherTryout) {
                        try {
                            const member = await interaction.guild.members.fetch(attendee.userId);
                            await member.roles.remove(ATTENDEE_ROLE_ID);
                        } catch (error) {
                            console.error("Could not remove attendee role:", error);
                        }
                    }
                }

                await updateTryoutAnnouncement(interaction.client);
                await updateMemberDashboard(interaction.client);

                return interaction.editReply(
                    `Tryout **${tryout.title}** has been cancelled.\n**Reason:** ${reason}`
                );
            } catch (error) {
                console.error("Tryout cancellation error:", error);
                return interaction.editReply("There was an error cancelling the tryout.");
            }
        }

        if (subcommand === "helper-ping") {
            await interaction.deferReply({ ephemeral: true });

            try {
                const tryout = await Tryout.findOne({
                    _id: interaction.options.getString("tryout"),
                    guildId: interaction.guildId
                });

                if (!tryout) {
                    return interaction.editReply("That tryout could not be found.");
                }

                if (!["scheduled", "started"].includes(tryout.status)) {
                    return interaction.editReply("Helpers can only be pinged for scheduled or active tryouts.");
                }

                if (!tryout.helperRoleIds || tryout.helperRoleIds.length === 0) {
                    return interaction.editReply("No helper roles have been assigned to this tryout.");
                }

                const roleMentions = tryout.helperRoleIds
                    .map(roleId => `<@&${roleId}>`)
                    .join(" ");

                const channel = await interaction.guild.channels.fetch(
                    tryout.announcementChannelId || config.ANNOUNCEMENT_CHANNEL_ID
                );

                if (!channel || !channel.isTextBased()) {
                    return interaction.editReply("The tryout announcement channel could not be found.");
                }

                await channel.send({
                    content: `${roleMentions}\nHelpers are requested for **${tryout.title}** (#${tryout.tryoutNumber}).`,
                    allowedMentions: {
                        roles: tryout.helperRoleIds
                    }
                });

                await recordTryoutLog(interaction, tryout, "Helpers Pinged", "Pinged the assigned helper roles.");

                return interaction.editReply("The helper roles have been pinged successfully.");
            } catch (error) {
                console.error("Tryout helper ping error:", error);
                return interaction.editReply("There was an error pinging the helpers.");
            }
        }

        if (subcommand === "ban-attendee") {
            await interaction.deferReply({ ephemeral: true });

            try {
                const user = interaction.options.getUser("user");
                const reason = interaction.options.getString("reason");

                await TryoutBan.findOneAndUpdate(
                    {
                        guildId: interaction.guildId,
                        userId: user.id
                    },
                    {
                        $set: {
                            reason,
                            bannedBy: interaction.user.id,
                            bannedAt: new Date()
                        }
                    },
                    {
                        upsert: true,
                        new: true
                    }
                );

                const tryouts = await Tryout.find({
                    guildId: interaction.guildId,
                    status: "scheduled",
                    "attendees.userId": user.id
                });

                for (const tryout of tryouts) {
                    tryout.attendees = tryout.attendees.filter(
                        attendee => attendee.userId !== user.id
                    );

                    await tryout.save();

                    await recordTryoutLog(
                        interaction,
                        tryout,
                        "Attendee Banned",
                        `Banned ${user.tag}. Reason: ${reason}`
                    );
                }

                const stillRegistered = await Tryout.exists({
                    guildId: interaction.guildId,
                    status: "scheduled",
                    "attendees.userId": user.id
                });

                if (!stillRegistered) {
                    try {
                        const member = await interaction.guild.members.fetch(user.id);
                        await member.roles.remove(ATTENDEE_ROLE_ID);
                    } catch (error) {
                        console.error("Could not remove attendee role:", error);
                    }
                }

                await updateTryoutAnnouncement(interaction.client);
                await updateMemberDashboard(interaction.client);

                return interaction.editReply(
                    `**${user.tag}** has been banned from PSK tryouts.\n**Reason:** ${reason}`
                );
            } catch (error) {
                console.error("Tryout ban error:", error);
                return interaction.editReply("There was an error banning this user.");
            }
        }

        if (subcommand === "log") {
            await interaction.deferReply({ ephemeral: true });

            try {
                const tryout = await Tryout.findOne({
                    _id: interaction.options.getString("tryout"),
                    guildId: interaction.guildId
                });

                if (!tryout) {
                    return interaction.editReply("That tryout could not be found.");
                }

                const logs = await TryoutLog.find({
                    guildId: interaction.guildId,
                    tryoutId: tryout._id
                })
                    .sort({ createdAt: -1 })
                    .limit(15);

                if (!logs.length) {
                    return interaction.editReply(
                        "No logs have been recorded for this tryout yet."
                    );
                }

                const description = logs.map(log => {
                    const timestamp = Math.floor(
                        new Date(log.createdAt).getTime() / 1000
                    );

                    return `**${log.action}** — <@${log.performedBy}>\n${log.details || "No additional details"}\n<t:${timestamp}:R>`;
                }).join("\n\n");

                const embed = new EmbedBuilder()
                    .setTitle(`Tryout logs: ${tryout.title} (#${tryout.tryoutNumber})`)
                    .setColor(0x2878B5)
                    .setDescription(description.slice(0, 4000))
                    .setFooter({ text: "Showing the latest 15 recorded actions" })
                    .setTimestamp();

                return interaction.editReply({ embeds: [embed] });
            } catch (error) {
                console.error("Tryout log error:", error);
                return interaction.editReply(
                    "There was an error retrieving tryout logs."
                );
            }
        }

        return interaction.reply({
            content: `The \`/tryout ${subcommand}\` action is not connected yet.`,
            ephemeral: true
        });
    }
};