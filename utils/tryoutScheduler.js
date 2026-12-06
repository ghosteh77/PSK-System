
const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ChannelType,
    PermissionFlagsBits
} = require("discord.js");

const Tryout = require("../models/Tryout");
const config = require("./tryoutConfig");
const { updateTryoutPost } = require("./tryoutButtons");
const { updateTryoutAnnouncement } = require("./tryoutAnnouncement");

const CHECK_INTERVAL = 15 * 1000;
const CONFIRMATION_WINDOW = 30 * 60 * 1000;

async function createTryoutTicket(client, tryout, user) {
    const existing = tryout.attendees.find(
        attendee => attendee.userId === user.id
    );

    if (!existing || existing.ticketChannelId) return;

    const guild = await client.guilds.fetch(tryout.guildId);

    const overwrites = [
        {
            id: guild.roles.everyone.id,
            deny: [PermissionFlagsBits.ViewChannel]
        },
        {
            id: user.id,
            allow: [
                PermissionFlagsBits.ViewChannel,
                PermissionFlagsBits.SendMessages,
                PermissionFlagsBits.ReadMessageHistory
            ]
        },
        {
            id: tryout.hostId,
            allow: [
                PermissionFlagsBits.ViewChannel,
                PermissionFlagsBits.SendMessages,
                PermissionFlagsBits.ReadMessageHistory
            ]
        }
    ];

    for (const roleId of tryout.helperRoleIds || []) {
        overwrites.push({
            id: roleId,
            allow: [
                PermissionFlagsBits.ViewChannel,
                PermissionFlagsBits.SendMessages,
                PermissionFlagsBits.ReadMessageHistory
            ]
        });
    }

    const ticket = await guild.channels.create({
        name: `tryout-${user.username}`.toLowerCase().replace(/[^a-z0-9-]/g, "-").slice(0, 90),
        type: ChannelType.GuildText,
        parent: config.TICKET_CATEGORY_ID,
        permissionOverwrites: overwrites,
        topic: `tryout-${tryout._id}-${user.id}`
    });

    const embed = new EmbedBuilder()
        .setColor("#FFD700")
        .setTitle(`🎯 ${tryout.title} | Tryout Ticket`)
        .setDescription([
            `Welcome ${user}! Your attendance has been confirmed.`,
            "",
            `**Host:** <@${tryout.hostId}>`,
            `**Start:** <t:${Math.floor(new Date(tryout.startTime).getTime() / 1000)}:F>`,
            "",
            "**Instructions**",
            tryout.details || "Follow the host's instructions.",
            "",
            "**Rules**",
            tryout.rules || "Follow all instructions from the host.",
            "",
            tryout.serverCode ? `**Server information:**\n${tryout.serverCode}` : "",
            "",
            "Please wait for further instructions from your host."
        ].filter(Boolean).join("\n"))
        .setFooter({ text: "PSK | Polizei-Spezialkommando" });

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`tryout_ticket_close_${tryout._id}`)
            .setLabel("Close Ticket")
            .setStyle(ButtonStyle.Danger)
    );

  await ticket.send({
    content: `${user}`,
    embeds: [embed],
    components: [row]
});
await ticket.send({
    embeds: [
        new EmbedBuilder()
            .setColor("#FFD700")
            .setTitle("🗺️ Combat Area")
            .setImage(config.COMBAT_AREA_IMAGE_URL)
    ]
});

    existing.ticketChannelId = ticket.id;
    await tryout.save();
}

async function sendConfirmation(client, tryout) {
    if (tryout.confirmationSent) return;

    tryout.confirmationSent = true;
    tryout.confirmationDeadline = new Date(Date.now() + CONFIRMATION_WINDOW);
    await tryout.save();

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`tryout_confirm_${tryout._id}`)
            .setLabel("Confirm Attendance")
            .setStyle(ButtonStyle.Success)
            .setEmoji("✅")
    );

    const embed = new EmbedBuilder()
        .setColor("#FFD700")
        .setTitle(`⏰ Confirm your attendance: ${tryout.title}`)
        .setDescription([
            "Your tryout begins in approximately 30 minutes.",
            "",
            "Please confirm your attendance within **5 minutes**.",
            "If you do not confirm in time, you will be removed from the attendee list."
        ].join("\n"));

    for (const attendee of tryout.attendees) {
        try {
            const user = await client.users.fetch(attendee.userId);

            await user.send({
                embeds: [embed],
                components: [row]
            });
        } catch (error) {
            console.error(`Could not DM attendee ${attendee.userId}:`, error);
        }
    }
}

async function handleConfirmationButton(interaction) {
    if (!interaction.customId.startsWith("tryout_confirm_")) {
        return false;
    }

    const tryoutId = interaction.customId.replace("tryout_confirm_", "");
    const tryout = await Tryout.findById(tryoutId);

    if (!tryout || tryout.status !== "scheduled") {
        await interaction.reply({
            content: "❌ This tryout is no longer available.",
            ephemeral: true
        });
        return true;
    }

    if (!tryout.confirmationDeadline || new Date() > tryout.confirmationDeadline) {
        await interaction.reply({
            content: "❌ The confirmation deadline has passed.",
            ephemeral: true
        });
        return true;
    }

    const attendee = tryout.attendees.find(
        item => item.userId === interaction.user.id
    );

    if (!attendee) {
        await interaction.reply({
            content: "❌ You are not registered for this tryout.",
            ephemeral: true
        });
        return true;
    }

    if (attendee.confirmed) {
        await interaction.reply({
            content: "✅ You have already confirmed your attendance.",
            ephemeral: true
        });
        return true;
    }

    attendee.confirmed = true;
    attendee.confirmedAt = new Date();
    await tryout.save();

    try {
        await createTryoutTicket(interaction.client, tryout, interaction.user);
    } catch (error) {
        console.error("TRYOUT TICKET ERROR:", error);
        await interaction.reply({
            content: "Your attendance is confirmed, but the ticket could not be created. Please contact your host.",
            ephemeral: true
        });
        return true;
    }

    await updateTryoutPost(interaction.client, tryout);

    await interaction.reply({
        content: "✅ Attendance confirmed! Your private tryout ticket has been created.",
        ephemeral: true
    });

    return true;
}

async function processTryouts(client) {
    const now = new Date();

    const tryouts = await Tryout.find({
        status: "scheduled"
    });

    for (const tryout of tryouts) {
        const startTime = new Date(tryout.startTime);
        const confirmationTime = startTime.getTime() - 30 * 60 * 1000;

        if (!tryout.confirmationSent && now.getTime() >= confirmationTime) {
            await sendConfirmation(client, tryout);
        }

        if (
            tryout.confirmationSent &&
            tryout.confirmationDeadline &&
            now >= new Date(tryout.confirmationDeadline)
        ) {
          const previousAttendees = [...tryout.attendees];

const unconfirmedAttendees = previousAttendees.filter(
    attendee => !attendee.confirmed
);

tryout.attendees = previousAttendees.filter(
    attendee => attendee.confirmed
);

tryout.confirmationDeadline = null;
await tryout.save();

const guild = await client.guilds.fetch(tryout.guildId);

for (const attendee of unconfirmedAttendees) {
    try {
        const member = await guild.members.fetch(attendee.userId);
        await member.roles.remove("1575584333731864606");
    } catch (error) {
        console.error(
            `Could not remove tryout role from ${attendee.userId}:`,
            error
        );
    }
}

if (tryout.attendees.length !== previousAttendees.length) {
    await updateTryoutPost(client, tryout);
}
        }

        if (now >= startTime && tryout.status === "scheduled") {
            tryout.status = "started";
            await tryout.save();

            for (const attendee of tryout.attendees.filter(a => a.confirmed)) {
                try {
                    const user = await client.users.fetch(attendee.userId);

                    await user.send({
                        content: `🎯 Your tryout **${tryout.title}** is starting now! Please check your private tryout ticket for instructions.`
                    });
                } catch (error) {
                    console.error("TRYOUT START DM ERROR:", error);
                }
            }

            await updateTryoutAnnouncement(client);
        }
    }
}

function startTryoutScheduler(client) {
    processTryouts(client).catch(console.error);

    setInterval(() => {
        processTryouts(client).catch(console.error);
    }, CHECK_INTERVAL);

    console.log("✅ Tryout scheduler started.");
}

async function handleTryoutTicketClose(interaction) {
    try {
        const tryoutId = interaction.customId.replace(
            "tryout_ticket_close_",
            ""
        );

        const tryout = await Tryout.findById(tryoutId);

        if (!tryout) {
            return interaction.reply({
                content: "❌ Tryout not found.",
                ephemeral: true
            });
        }

        if (interaction.user.id !== tryout.hostId) {
            return interaction.reply({
                content: "❌ Only the tryout host can close this ticket.",
                ephemeral: true
            });
        }

        const ticketPrefix = `tryout-${tryout._id}-`;

const validTicket =
    interaction.channel.topic &&
    interaction.channel.topic.startsWith(ticketPrefix);

if (!validTicket) {
    return interaction.reply({
        content: "❌ This is not a valid ticket for this tryout.",
        ephemeral: true
    });
}

        await interaction.reply({
            content: "🔒 This tryout ticket will close in 5 seconds."
        });

        setTimeout(async () => {
            await interaction.channel.delete().catch(console.error);
        }, 5000);

    } catch (error) {
        console.error("TRYOUT TICKET CLOSE ERROR:", error);

        if (!interaction.replied && !interaction.deferred) {
            await interaction.reply({
                content: "❌ Could not close this tryout ticket.",
                ephemeral: true
            });
        }
    }
}
module.exports = {
    startTryoutScheduler,
    handleConfirmationButton,
    handleTryoutTicketClose,
};
