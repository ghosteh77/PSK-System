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
        .setName("medic-setup")
        .setDescription("Send the Medic Alarm panel"),

    async execute(interaction) {
        const embed = new EmbedBuilder()
            .setColor("Green")
            .setTitle("💉 Medic Alarm")
            .setDescription(
                "If you need a help with our Paramedic Team please create a medic alarm which will call our medic to your postion."
            );

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId("medic_trigger")
                .setLabel("💉 Trigger Medic Alarm")
                .setStyle(ButtonStyle.Success)
        );

        await interaction.channel.send({
            embeds: [embed],
            components: [row]
        });

        await interaction.reply({
            content: "✅ Medic panel sent.",
            flags: MessageFlags.Ephemeral
        });
    }
};
