
const {
    ContainerBuilder,
    MediaGalleryBuilder,
    MediaGalleryItemBuilder,
    SeparatorBuilder,
    SeparatorSpacingSize,
    SectionBuilder,
    TextDisplayBuilder,
    ButtonBuilder,
    ButtonStyle,
    MessageFlags
} = require("discord.js");

const Tryout = require("../models/Tryout");
const config = require("./tryoutConfig");

async function updateTryoutAnnouncement(client) {
    const channel = await client.channels.fetch(
        config.ANNOUNCEMENT_CHANNEL_ID
    );

    if (!channel || !channel.isTextBased()) {
        throw new Error("Tryout announcement channel not found.");
    }

    const activeTryout = await Tryout.findOne({
        guildId: channel.guild.id,
        status: "scheduled"
    }).sort({ startTime: 1 });

    const container = new ContainerBuilder()
        .setAccentColor(0xFFD800)

        .addMediaGalleryComponents(
            new MediaGalleryBuilder().addItems(
                new MediaGalleryItemBuilder()
                    .setURL(config.BANNER_URL)
            )
        )

        .addSeparatorComponents(
            new SeparatorBuilder()
                .setDivider(true)
                .setSpacing(SeparatorSpacingSize.Small)
        )

        .addSectionComponents(
            new SectionBuilder()
                .addTextDisplayComponents(
                    new TextDisplayBuilder().setContent(
                        "Tryouts are a new way of entering into PSK.\n" +
                        "They are a purely combat focused event where you can play\n" +
                        "as a team or individually."
                    )
                )
                .setButtonAccessory(
                    new ButtonBuilder()
                        .setCustomId("tryout_ping_toggle")
                        .setLabel("Toggle Tryout Ping")
                        .setStyle(ButtonStyle.Primary)
                )
        )

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                "**The players that perform the best will be selected as PSK members**, provided they pass some other processes.\n" +
                "Information about what is in the tryout will be given just before it begins.\n" +
                "If there are no spots available, you may be able to get a spot 30 minutes\n" +
                "before the training starts, as those who have not confirmed their\n" +
                "attendance before this point will be removed."
            )
        )

        .addSeparatorComponents(
            new SeparatorBuilder()
                .setDivider(true)
                .setSpacing(SeparatorSpacingSize.Small)
        );

    if (activeTryout) {
        const remaining = Math.max(
            0,
            activeTryout.maxAttendees - activeTryout.attendees.length
        );

        container
            .addTextDisplayComponents(
                new TextDisplayBuilder().setContent(
                    `## ${activeTryout.title}\n` +
                    `**Tryout ID:** \`${activeTryout.tryoutNumber}\`\n` +
                    `**Tryout Type:** ${activeTryout.tryoutType}\n` +
                    `**Language:** ${activeTryout.language}\n` +
                    `**Host:** <@${activeTryout.hostId}>\n` +
                    `**Date:** <t:${Math.floor(new Date(activeTryout.startTime).getTime() / 1000)}:F>\n\n` +
                    `**Instructions**\n${activeTryout.details}\n\n` +
                    `**Rules**\n${activeTryout.rules}`
                )
            )

            .addSeparatorComponents(
                new SeparatorBuilder()
                    .setDivider(true)
                    .setSpacing(SeparatorSpacingSize.Small)
            )

            .addSectionComponents(
                new SectionBuilder()
                    .addTextDisplayComponents(
                        new TextDisplayBuilder().setContent(
                            `# ${activeTryout.attendees.length}/${activeTryout.maxAttendees}\n**Places Filled**`
                        )
                    )
                    .setButtonAccessory(
                        new ButtonBuilder()
                            .setCustomId(`tryout_attend_${activeTryout._id}`)
                            .setLabel("Attend Tryout")
                            .setEmoji("✅")
                            .setStyle(ButtonStyle.Success)
                            .setDisabled(remaining === 0)
                    )
            )

            .addSeparatorComponents(
                new SeparatorBuilder()
                    .setDivider(true)
                    .setSpacing(SeparatorSpacingSize.Small)
            )

            // Visual role mention inside the announcement.
            .addTextDisplayComponents(
                new TextDisplayBuilder().setContent(
                    `**Tryout Pinger:** <@&${config.PING_ROLE_ID}>`
                )
            );
    } else {
        container.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                "There are no tryouts planned at the moment."
            )
        );
    }

    const recentMessages = await channel.messages.fetch({
        limit: 100
    });

    const existingMessage = recentMessages.find(msg =>
        msg.author.id === client.user.id &&
        JSON.stringify(msg.components).includes("tryout_ping_toggle")
    );

    const messageData = {
        components: [container],
        flags: MessageFlags.IsComponentsV2
    };

    if (existingMessage) {
        await existingMessage.edit(messageData);
    } else {
        await channel.send(messageData);
    }
}

module.exports = {
    updateTryoutAnnouncement
};
