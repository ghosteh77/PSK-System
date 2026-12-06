
const {
    SlashCommandBuilder,
    EmbedBuilder,
    MessageFlags
} = require("discord.js");

const axios = require("axios");
const Member = require("../models/member");

const STAFF_ROLE = "1577786409173909676";

module.exports = {
    data: new SlashCommandBuilder()
        .setName("gangcheck")
        .setDescription("Check a registered member's Roblox groups.")
        .addUserOption(option =>
            option
                .setName("member")
                .setDescription("The registered Discord member to check")
                .setRequired(true)
        ),

    async execute(interaction) {
        if (!interaction.member.roles.cache.has(STAFF_ROLE)) {
            return interaction.reply({
                content: "❌ You don't have permission to use this command.",
                flags: MessageFlags.Ephemeral
            });
        }

        await interaction.deferReply({
            flags: MessageFlags.Ephemeral
        });

        const target = interaction.options.getUser("member");

        try {
            const record = await Member.findOne({
                discordId: target.id
            });

            if (!record) {
                return interaction.editReply(
                    "❌ This user is not registered in the PSK database."
                );
            }

            if (!record.robloxId) {
                return interaction.editReply(
                    "❌ This member has no Roblox ID saved in the PSK database."
                );
            }

            const embed = new EmbedBuilder()
                .setColor("Blue")
                .setTitle("🔎 PSK Roblox Community Check")
                .setThumbnail(
                    record.avatarUrl || target.displayAvatarURL()
                )
                .addFields(
                    {
                        name: "Discord Member",
                        value: `<@${target.id}>`,
                        inline: true
                    },
                    {
                        name: "Roblox Username",
                        value: record.robloxUsername || "Unknown",
                        inline: true
                    },
                    {
                        name: "Roblox User ID",
                        value: String(record.robloxId),
                        inline: true
                    }
                )
                .setFooter({
                    text: "Group membership alone does not establish gang affiliation."
                })
                .setTimestamp();

            try {
                const response = await axios.get(
                    `https://groups.roblox.com/v2/users/${encodeURIComponent(record.robloxId)}/groups/roles`,
                    { timeout: 15000 }
                );

                const groups = response.data.data;

                if (!Array.isArray(groups)) {
                    throw new Error("Unexpected Roblox API response.");
                }

                if (groups.length === 0) {
                    embed.addFields({
                        name: "Roblox Groups",
                        value:
                            "The API returned no groups for this account. " +
                            "This does not establish that the account has no affiliations."
                    });
                } else {
                    const lines = groups.slice(0, 10).map(item => {
                        const group = item.group || {};
                        const role = item.role || {};

                        return (
                            `• **${group.name || "Unknown group"}**\n` +
                            `  Group ID: ${group.id ?? "Unknown"}\n` +
                            `  Role: ${role.name || "Unknown"}`
                        );
                    });

                    embed.addFields({
                        name: `Roblox Groups Returned (${groups.length})`,
                        value: lines.join("\n").slice(0, 1024)
                    });

                    if (groups.length > 10) {
                        embed.addFields({
                            name: "Additional Groups",
                            value:
                                `${groups.length - 10} more groups were returned. ` +
                                "Only the first 10 are displayed."
                        });
                    }
                }
            } catch (error) {
                console.error(
                    "Roblox group check failed:",
                    error.message
                );

                embed.addFields({
                    name: "Roblox Groups",
                    value:
                        "⚠️ **Check unavailable.** The Roblox API request failed. " +
                        "No conclusion can be made about group membership."
                });
            }

            return interaction.editReply({
                embeds: [embed]
            });

        } catch (error) {
            console.error("Gangcheck error:", error);

            return interaction.editReply(
                "❌ The check failed unexpectedly. Please try again later."
            );
        }
    }
};
