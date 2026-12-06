
const {
    SlashCommandBuilder,
    PermissionFlagsBits,
    MessageFlags,
    EmbedBuilder
} = require("discord.js");

module.exports = {
    data: new SlashCommandBuilder()
        .setName("ipban")
        .setDescription("Ban a member from the server.")
        .addUserOption(option =>
            option
                .setName("member")
                .setDescription("The member to ban")
                .setRequired(true)
        )
        .addStringOption(option =>
            option
                .setName("reason")
                .setDescription("Reason for the ban")
                .setRequired(true)
                .setMaxLength(500)
        )
        .setDefaultMemberPermissions(
            PermissionFlagsBits.BanMembers
        ),

    async execute(interaction) {
        if (!interaction.inGuild()) {
            return interaction.reply({
                content: "❌ This command can only be used in a server.",
                flags: MessageFlags.Ephemeral
            });
        }

        if (!interaction.memberPermissions.has(
            PermissionFlagsBits.BanMembers
        )) {
            return interaction.reply({
                content: "❌ You need the Ban Members permission.",
                flags: MessageFlags.Ephemeral
            });
        }

        const target = interaction.options.getUser("member");
        const reason = interaction.options.getString("reason");

        try {
            const targetMember =
                await interaction.guild.members.fetch(target.id)
                    .catch(() => null);

            if (!targetMember) {
                return interaction.reply({
                    content:
                        "❌ This user is not a current member. " +
                        "Use the standard server ban command for users who have already left.",
                    flags: MessageFlags.Ephemeral
                });
            }

            if (!targetMember.bannable) {
                return interaction.reply({
                    content:
                        "❌ I cannot ban this member. Check my permissions " +
                        "and role hierarchy.",
                    flags: MessageFlags.Ephemeral
                });
            }

            await interaction.guild.members.ban(target.id, {
                reason:
                    `${reason} | Banned by ${interaction.user.tag}`
            });

            const embed = new EmbedBuilder()
                .setColor("Red")
                .setTitle("🔨 Member Banned")
                .addFields(
                    {
                        name: "Member",
                        value: `${target.tag} (${target.id})`
                    },
                    {
                        name: "Reason",
                        value: reason
                    },
                    {
                        name: "Moderator",
                        value: `${interaction.user.tag}`
                    }
                )
                .setTimestamp()
                .setFooter({ text: "PSK Official System" });

            return interaction.reply({
                embeds: [embed]
            });
        } catch (error) {
            console.error("IP ban command error:", error);

            if (interaction.replied || interaction.deferred) {
                return interaction.followUp({
                    content: "❌ The ban failed. Check the bot's permissions.",
                    flags: MessageFlags.Ephemeral
                });
            }

            return interaction.reply({
                content: "❌ The ban failed. Check the bot's permissions.",
                flags: MessageFlags.Ephemeral
            });
        }
    }
};
