const {
    SlashCommandBuilder,
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    MessageFlags
} = require("discord.js");

module.exports = {
    data: new SlashCommandBuilder()
        .setName("support-setup")
        .setDescription("Set up the support ticket panel"),

    async execute(interaction) {
        const embed = new EmbedBuilder()
            .setColor("Green")
            .setTitle("🎫 PSK Support")
            .setDescription(
                `**🇩🇪 Deutsch**

Brauchst du Hilfe oder hast du eine Frage?
Klicke unten auf Support Ticket.
Ein Supportmitglied wird dir so schnell wie möglich helfen.

**🇬🇧 English**

Need help or have a question?
Click the button below to open a support ticket.
A support member will help you as soon as possible.`
            )
            .setFooter({
                text: "PSK Official System"
            });

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId("support_ticket")
                .setLabel("🎫 Open Support Ticket")
                .setStyle(ButtonStyle.Success)
        );

        await interaction.channel.send({
            embeds: [embed],
            components: [row]
        });

        return interaction.reply({
            content: "✅ Support panel created.",
            flags: MessageFlags.Ephemeral
        });
    }
};
