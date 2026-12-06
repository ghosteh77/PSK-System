const {
    SlashCommandBuilder,
    PermissionFlagsBits,
    EmbedBuilder
} = require("discord.js");

const AcademyMember = require("../models/academyMember");

module.exports = {
    data: new SlashCommandBuilder()
        .setName("addacademy")
        .setDescription("Add a member to the PSK Academy")
        .addUserOption(option =>
            option
                .setName("discord_user")
                .setDescription("The Discord user")
                .setRequired(true)
        )
        .addStringOption(option =>
            option
                .setName("roblox_username")
                .setDescription("The Roblox username")
                .setRequired(true)
        )
        .addStringOption(option =>
            option
                .setName("roblox_id")
                .setDescription("The Roblox user ID")
                .setRequired(true)
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    async execute(interaction) {
        const discordUser = interaction.options.getUser("discord_user");
        const robloxUsername = interaction.options.getString("roblox_username");
        const robloxId = interaction.options.getString("roblox_id");

        try {
            const existing = await AcademyMember.findOne({
                discordId: discordUser.id
            });

            if (existing) {
                return interaction.reply({
                    content: "❌ This Discord user is already registered as an Academy member.",
                    ephemeral: true
                });
            }

            const academyMember = new AcademyMember({
                discordId: discordUser.id,
                robloxUsername,
                robloxId,
                addedBy: interaction.user.id
            });

            await academyMember.save();

            const embed = new EmbedBuilder()
                .setColor("Green")
                .setTitle("🎓 Academy Member Added")
                .addFields(
                    {
                        name: "Discord User",
                        value: `${discordUser}`,
                        inline: true
                    },
                    {
                        name: "Roblox Username",
                        value: robloxUsername,
                        inline: true
                    },
                    {
                        name: "Roblox Profile",
                        value: `https://www.roblox.com/users/${robloxId}/profile`
                    },
                    {
                        name: "Added By",
                        value: `${interaction.user}`
                    }
                )
                .setTimestamp()
                .setFooter({
                    text: "PSK Official System"
                });

            return interaction.reply({
                embeds: [embed]
            });

        } catch (error) {
            console.error("Add academy member error:", error);

            return interaction.reply({
                content: "❌ There was an error adding this Academy member.",
                ephemeral: true
            });
        }
    }
};