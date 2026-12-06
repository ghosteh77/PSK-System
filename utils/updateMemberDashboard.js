
const {
    ContainerBuilder,
    TextDisplayBuilder,
    SeparatorBuilder,
    MediaGalleryBuilder,
    MessageFlags
} = require("discord.js");

const AcademyMember = require("../models/academyMember");
const Member = require("../models/member");
const ApplicationSettings = require("../models/applicationSettings");
const Tryout = require("../models/Tryout");

const GUILD_ID = "1577786408628916256";
const CHANNEL_ID = "1577786409970835559";

const BANNER_URL = "https://i.ibb.co/fGKdzzYW/Screenshot-2026-12-05-203324.png";

async function updateMemberDashboard(client) {
    try {
        const guild = await client.guilds.fetch(GUILD_ID);
        const channel = await guild.channels.fetch(CHANNEL_ID);

        if (!channel || !channel.isTextBased()) {
            console.log("❌ Member dashboard channel not found.");
            return;
        }

        const academyCount = await AcademyMember.countDocuments();
        const pouCount = await Member.countDocuments();
        const applicationSettings = await ApplicationSettings.findOne();

        const nextTryout = await Tryout.findOne({
            guildId: GUILD_ID,
            status: "scheduled",
            startTime: { $gte: new Date() }
        }).sort({ startTime: 1 });

        const applicationStatus =
            applicationSettings?.status === "open"
                ? "🟢 OPEN"
                : "🔴 CLOSED";

        let nextTryoutText = "None scheduled";

        if (nextTryout) {
            const tryoutNumber = nextTryout.tryoutNumber
                ? `#${nextTryout.tryoutNumber}`
                : nextTryout.title;

            const timestamp = Math.floor(
                new Date(nextTryout.startTime).getTime() / 1000
            );

            nextTryoutText = `**${tryoutNumber}** • <t:${timestamp}:R>`;
        }

        const container = new ContainerBuilder()
            .setAccentColor(0x03fc6f);

        // Banner
        container.addMediaGalleryComponents(
            new MediaGalleryBuilder().addItems(
                item => item
                    .setURL(BANNER_URL)
                    .setDescription("PSK Official Statistics")
            )
        );

        // Applications and next tryout
        container.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                `**Applications:** ${applicationStatus}  |  **Next Tryout:** ${nextTryoutText}`
            )
        );

        container.addSeparatorComponents(
            new SeparatorBuilder()
        );

        // Pass rates
        container.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                `## 📊 Pass Rates (All-Time)\n` +
                `**Applications:** \`96.77%\`  |  **Tryouts:** \`18.00%\`\n` +
                `**Entry Tests:** \`64.41%\`  |  **Final Tests:** \`86.57%\``
            )
        );

        container.addSeparatorComponents(
            new SeparatorBuilder()
        );

        // Success rates
        container.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                `**Attempt Success Rate:** \`N/A\`\n` +
                `**Unique Success Rate:** \`N/A\`\n` +
                `ⓘ Success-rate statistics will be displayed when tracking is available.`
            )
        );

        container.addSeparatorComponents(
            new SeparatorBuilder()
        );

        // Personnel
        container.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                `## 👥 Personnel\n` +
                `**PSK Members:** \`${pouCount}\`  |  **Academy Members:** \`${academyCount}\`\n` +
                `**Countries:** 🇩🇪 🇬🇧 🇮🇳 🇰🇼 🇳🇱 🇹🇷 🇪🇸 🇫🇷 🇺🇸 🇨🇳 🇷🇴 🇵🇸`
            )
        );

        container.addSeparatorComponents(
            new SeparatorBuilder()
        );

        // Last updated
        container.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                `-# Updated automatically • Last update: <t:${Math.floor(Date.now() / 1000)}:R>`
            )
        );

        const messages = await channel.messages.fetch({ limit: 100 });

        const existing = messages.find(message =>
            message.author.id === client.user.id &&
            message.components?.some(component =>
                component.type === 17
            )
        );

        const payload = {
            components: [container],
            flags: MessageFlags.IsComponentsV2
        };

        if (existing) {
            await existing.edit(payload);
            console.log("✅ PSK V2 dashboard updated.");
        } else {
            await channel.send(payload);
            console.log("✅ PSK V2 dashboard created.");
        }

    } catch (error) {
        console.error("❌ Member dashboard error:", error);
    }
}

module.exports = updateMemberDashboard;
