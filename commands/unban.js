const {
    SlashCommandBuilder,
    EmbedBuilder
} = require("discord.js");

const STAFF_ROLES = [
    "1577786409186623524",
    "1577786409186623523"
];

const LOG_CHANNEL = "1577786411413938327";

module.exports = {
    data: new SlashCommandBuilder()
        .setName("unban")
        .setDescription("Unban a user from the server.")
        .addStringOption(option =>
            option
                .setName("userid")
                .setDescription("The Discord User ID to unban")
                .setRequired(true)
        )
        .addStringOption(option =>
            option
                .setName("reason")
                .setDescription("Reason for the unban")
                .setRequired(true)
        ),

    async execute(interaction) {

        const hasPermission = STAFF_ROLES.some(role =>
            interaction.member.roles.cache.has(role)
        );

        if (!hasPermission) {
            return interaction.reply({
                content: "❌ You do not have permission to use this command.",
                ephemeral: true
            });
        }

        const userId = interaction.options.getString("userid");
        const reason = interaction.options.getString("reason");

        try {

            const user = await interaction.client.users.fetch(userId);

            // Attempt to DM the user (works only if a DM channel already exists)
            try {
                const dmEmbed = new EmbedBuilder()
                    .setColor("Green")
                    .setTitle("✅ You Have Been Unbanned")
                    .setDescription("Your ban has been lifted.")
                    .addFields(
                        {
                            name: "Server",
                            value: interaction.guild.name,
                            inline: true
                        },
                        {
                            name: "Moderator",
                            value: interaction.user.tag,
                            inline: true
                        },
                        {
                            name: "Reason",
                            value: reason,
                            inline: false
                        }
                    )
                    .setTimestamp()
                    .setFooter({
                        text: "PSK Official System"
                    });

                await user.send({
                    embeds: [dmEmbed]
                });
            } catch {
                // Ignore if the DM can't be delivered
            }

            await interaction.guild.members.unban(userId, reason);

            const logEmbed = new EmbedBuilder()
                .setColor("Green")
                .setTitle("🔓 Member Unbanned")
                .addFields(
                    {
                        name: "User",
                        value: `${user.tag}\n(${user.id})`,
                        inline: true
                    },
                    {
                        name: "Moderator",
                        value: `<@${interaction.user.id}>`,
                        inline: true
                    },
                    {
                        name: "Reason",
                        value: reason,
                        inline: false
                    }
                )
                .setTimestamp()
                .setFooter({
                    text: "PSK Official System"
                });

            const logChannel = interaction.client.channels.cache.get(LOG_CHANNEL);

            if (logChannel) {
                await logChannel.send({
                    embeds: [logEmbed]
                });
            }

            await interaction.reply({
                content: `✅ Successfully unbanned **${user.tag}**.`,
                ephemeral: true
            });

        } catch (err) {

            console.error(err);

            await interaction.reply({
                content: "❌ Failed to unban that user. Make sure the User ID is correct and they are currently banned.",
                ephemeral: true
            });

        }

    }
};