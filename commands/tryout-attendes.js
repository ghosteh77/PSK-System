
const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const Tryout = require("../models/Tryout");
const config = require("../utils/tryoutConfig");

module.exports = {
    data: new SlashCommandBuilder()
        .setName("tryout-attendes")
        .setDescription("View everyone registered for a tryout")
        .addStringOption(option =>
            option
                .setName("tryout")
                .setDescription("Choose the tryout")
                .setRequired(true)
                .setAutocomplete(true)
        ),

    async autocomplete(interaction) {
        try {
            const focused = interaction.options.getFocused();

            const tryouts = await Tryout.find({
                guildId: interaction.guildId,
                status: { $in: ["scheduled", "started"] }
            })
                .sort({ startTime: 1 })
                .limit(25);

            const choices = tryouts
                .filter(tryout =>
                    `${tryout.title} #${tryout.tryoutNumber}`
                        .toLowerCase()
                        .includes(focused.toLowerCase())
                )
                .map(tryout => ({
                    name: `${tryout.title} (#${tryout.tryoutNumber})`.slice(0, 100),
                    value: String(tryout._id)
                }));

            await interaction.respond(choices);
        } catch (error) {
            console.error("TRYOUT ATTENDEES AUTOCOMPLETE ERROR:", error);
            await interaction.respond([]);
        }
    },

    async execute(interaction) {
        if (!interaction.member.roles.cache.has(config.HOST_ROLE_ID)) {
            return interaction.reply({
                content: "You do not have permission to view tryout attendees.",
                ephemeral: true
            });
        }

        await interaction.deferReply({ ephemeral: true });

        try {
            const tryout = await Tryout.findOne({
                _id: interaction.options.getString("tryout"),
                guildId: interaction.guildId
            });

            if (!tryout) {
                return interaction.editReply("That tryout could not be found.");
            }

            const attendees = tryout.attendees || [];

            const embed = new EmbedBuilder()
                .setColor(0x2878B5)
                .setTitle(`Attendees: ${tryout.title} (#${tryout.tryoutNumber})`)
                .setDescription(
                    attendees.length
                        ? attendees.map((attendee, index) =>
                            `**${index + 1}.** <@${attendee.userId}> — **Roblox:** ${attendee.robloxUsername || "Not provided"}`
                        ).join("\n").slice(0, 4000)
                        : "There are currently no registered attendees."
                )
                .addFields({
                    name: "Attendance",
                    value: `${attendees.length}/${tryout.maxAttendees}`,
                    inline: true
                })
                .setFooter({ text: "PSK Official System" })
                .setTimestamp();

            return interaction.editReply({ embeds: [embed] });

        } catch (error) {
            console.error("TRYOUT ATTENDEES ERROR:", error);
            return interaction.editReply(
                "There was an error retrieving the tryout attendees."
            );
        }
    }
};
