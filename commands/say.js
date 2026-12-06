const {
    SlashCommandBuilder,
    EmbedBuilder
} = require("discord.js");

const STAFF_ROLES = [
    "1577786409186623524",
    "1577786409186623523"
];

module.exports = {
    data: new SlashCommandBuilder()
        .setName("say")
        .setDescription("Send a professional announcement.")
        .addChannelOption(option =>
            option
                .setName("channel")
                .setDescription("Where to send it")
                .setRequired(true)
        )
        .addStringOption(option =>
            option
                .setName("message")
                .setDescription("Message")
                .setRequired(true)
        )
        .addStringOption(option =>
            option
                .setName("title")
                .setDescription("Embed title")
                .setRequired(false)
        )
        .addStringOption(option =>
            option
                .setName("color")
                .setDescription("red, blue, green, yellow, orange, purple")
                .setRequired(false)
        )
        .addStringOption(option =>
            option
                .setName("thumbnail")
                .setDescription("Thumbnail image URL")
                .setRequired(false)
        )
        .addStringOption(option =>
            option
                .setName("image")
                .setDescription("Large image URL")
                .setRequired(false)
        )
        .addStringOption(option =>
            option
                .setName("footer")
                .setDescription("Footer")
                .setRequired(false)
        )
        .addRoleOption(option =>
            option
                .setName("ping")
                .setDescription("Role to ping")
                .setRequired(false)
        ),

    async execute(interaction) {

        if (!STAFF_ROLES.some(r => interaction.member.roles.cache.has(r))) {
            return interaction.reply({
                content: "❌ No permission.",
                ephemeral: true
            });
        }

        const channel = interaction.options.getChannel("channel");
        const message = interaction.options.getString("message");
        const title = interaction.options.getString("title");
        const thumbnail = interaction.options.getString("thumbnail");
        const image = interaction.options.getString("image");
        const footer = interaction.options.getString("footer");
        const ping = interaction.options.getRole("ping");
        const colorInput = interaction.options.getString("color") || "Blue";

        let color = "Blue";

        switch (colorInput.toLowerCase()) {
            case "red":
                color = "Red";
                break;
            case "green":
                color = "Green";
                break;
            case "yellow":
                color = "Yellow";
                break;
            case "orange":
                color = "Orange";
                break;
            case "purple":
                color = "Purple";
                break;
            case "blue":
            default:
                color = "Blue";
        }

        const embed = new EmbedBuilder()
            .setColor(color)
            .setDescription(message)
            .setTimestamp();

        if (title) embed.setTitle(title);
        if (thumbnail) embed.setThumbnail(thumbnail);
        if (image) embed.setImage(image);
        if (footer) embed.setFooter({ text: footer });

        await channel.send({
            content: ping ? `${ping}` : undefined,
            embeds: [embed]
        });

        await interaction.reply({
            content: "✅ Announcement sent.",
            ephemeral: true
        });

    }
};