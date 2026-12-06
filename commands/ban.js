const {
    SlashCommandBuilder,
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle
} = require("discord.js");

const STAFF_ROLES = [
    "1577786409186623524",
    "1577786409186623523"
];

const LOG_CHANNEL = "1577786411413938327";
const APPEAL_LINK = "https://appeal.gg/ty9RkKvNTw";

module.exports = {
    data: new SlashCommandBuilder()
        .setName("ban")
        .setDescription("Ban a member from the server.")
        .addUserOption(option =>
            option
                .setName("member")
                .setDescription("Member to ban")
                .setRequired(true)
        )
        .addStringOption(option =>
            option
                .setName("reason")
                .setDescription("Reason for the ban")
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

        const user = interaction.options.getUser("member");
        const reason = interaction.options.getString("reason");

        const member = await interaction.guild.members.fetch(user.id).catch(() => null);

        if (!member) {
            return interaction.reply({
                content: "❌ Member not found.",
                ephemeral: true
            });
        }

        if (!member.bannable) {
            return interaction.reply({
                content: "❌ I cannot ban this member.",
                ephemeral: true
            });
        }

        // DM Embed
        const dmEmbed = new EmbedBuilder()
            .setColor("Red")
            .setTitle("🔨 You Have Been Banned")
            .setDescription("You have been permanently banned from the server.")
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
                },
                {
                    name: "Date",
                    value: `<t:${Math.floor(Date.now() / 1000)}:F>`,
                    inline: false
                }
            )
            .setTimestamp()
            .setFooter({
                text: "PSK Official System"
            });

        const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
        .setLabel("Appeal Ban")
        .setStyle(ButtonStyle.Link)
        .setURL(APPEAL_LINK)
);

        // Attempt to DM
        try {
            await user.send({
    embeds: [dmEmbed],
    components: [row]
});
        } catch (err) {
            console.log("Couldn't DM user before banning.");
        }

        // Ban member
        await member.ban({
            reason: `${reason} | Moderator: ${interaction.user.tag}`
        });

        // Log Embed
        const logEmbed = new EmbedBuilder()
            .setColor("DarkRed")
            .setTitle("🔨 Member Banned")
            .addFields(
                {
                    name: "Member",
                    value: `${user.tag}\n<@${user.id}>`,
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
            content: `✅ **${user.tag}** has been banned.`,
            ephemeral: true
        });

    }
};