const Training = require("./models/training");
require("dotenv").config();
const express = require("express");
const app = express();
const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const updateMemberDashboard = require("./utils/updateMemberDashboard");
const startBountyTracking = require("./utils/bountyTracking");
const { startTryoutScheduler } = require("./utils/tryoutScheduler");
const ApplicationAppeal = require("./models/applicationAppeal");
const medicAttendance = new Map();


const {
  Client,
  GatewayIntentBits,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  ModalBuilder,
  TextInputBuilder,
  Collection,
  Events,
  TextInputStyle
} = require("discord.js");

const Member = require("./models/member");
const {
    handleTryoutButton,
    handleTryoutModal,
    handleTryoutUnregister
} = require("./utils/tryoutButtons");

 const client = new Client({
 intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers
]
});

client.on("error", console.error);

client.on("shardDisconnect", (event) => {
  console.log("❌ Discord disconnected:", event?.code);
});

client.on("shardReconnecting", () => {
  console.log("🔄 Reconnecting to Discord...");
});

client.on("shardResume", () => {
  console.log("✅ Discord connection resumed");
});

client.commands = new Collection();

const commandsPath = path.join(__dirname, "commands");
const commandFiles = fs
  .readdirSync(commandsPath)
  .filter(file =>
    file.endsWith(".js") &&
    file !== "tryout-start.js"
  );

for (const file of commandFiles) {
  try {
    const command = require(`./commands/${file}`);

    console.log(`Loading command: ${file}`);

    if (!command.data) {
      console.log(`❌ ${file} is missing module.exports.data`);
      continue;
    }

    client.commands.set(command.data.name, command);

  } catch (err) {
    console.error(`❌ Error loading ${file}:`, err);
  }
}

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("✅ MongoDB Connected"))
  .catch(err => console.error(err));


client.once(Events.ClientReady, async () => {
  console.log(`✅ ${client.user.tag} is online`);
  startBountyTracking(client);
  startTryoutScheduler(client);

  await updateMemberDashboard(client);
  const { updateTryoutAnnouncement } = require("./utils/tryoutAnnouncement");

try {
    await updateTryoutAnnouncement(client);
    console.log("✅ Tryout announcement loaded.");
} catch (error) {
    console.error("❌ Tryout announcement error:", error);
}
});

client.on(Events.GuildMemberAdd, async (member) => {
    const PSK_GUILD_ID = "1577786408628916256";
    const WELCOME_CHANNEL_ID = "1577786409639747722";

    if (member.guild.id !== PSK_GUILD_ID) return;

    try {
        await updateMemberDashboard(member.client);
      const channel = await member.guild.channels.fetch(
            WELCOME_CHANNEL_ID
        );

        if (!channel || !channel.isTextBased()) {
            console.error("PSK welcome channel not found.");
            return;
        }

        const welcomeEmbed = new EmbedBuilder()
            .setColor("#0004ff")
            .setTitle("👋 Willkommen bei PSK! | Welcome to PSK")
            .addFields(
                {
                    name: "🇩🇪 Willkommen",
                    value:
                        "Schön, dass du den Weg zu uns gefunden hast! Bitte verifiziere dich zuerst im Channel <#1547626413409173575>, damit du Zugriff auf alle weiteren Bereiche bekommst.\n\n" +
                        "Sobald du verifiziert bist, kannst du dich direkt im Channel <#1547626510477828096> bewerben.\n\n" +
                        "Viel Spaß und viel Erfolg bei der PSK!"
                },
                {
                    name: "🇬🇧 Welcome",
                    value:
                        "Great to have you here! Please verify yourself first in the <#1547626413409173575> channel to gain access to the rest of the server.\n\n" +
                        "Once verified, you can apply directly in the <#1547626510477828096> channel.\n\n" +
                        "Have fun and good luck at PSK!"
                }
            )
            .setImage("https://i.ibb.co/v6Mq3qx0/466551-E7-2-DCD-4-CED-8-AC2-AD7-E1-D03-CC9-A.png")
            .setFooter({ text: "PSK Official System" })
            .setTimestamp();

        await channel.send({
            content: `${member}`,
            embeds: [welcomeEmbed]
        });

    } catch (error) {
        console.error("PSK welcome message error:", error);
    }
});
client.on(Events.GuildMemberRemove, async (member) => {
    if (member.guild.id !== "1537037770202284133") return;

    await updateMemberDashboard(member.client);
});
const panicAttendance = new Map();
// ===============================
// DISCORD SERVER INVITE AUTOMOD
// ===============================

client.on("messageCreate", async (message) => {
    if (message.author.bot || !message.guild) return;

    const TARGET_ROLE_ID = "1577786409069060098";

    if (!message.member?.roles.cache.has(TARGET_ROLE_ID)) return;

    const discordInviteRegex =
        /(?:https?:\/\/)?(?:www\.)?(?:discord\.gg\/|discord\.com\/invite\/|discordapp\.com\/invite\/)[A-Za-z0-9-]+/i;

    if (!discordInviteRegex.test(message.content)) return;

    try {
        await message.delete();

        const dmEmbed = new EmbedBuilder()
            .setColor("Red")
            .setTitle("🚫 Discord Server Link Not Allowed")
            .setDescription(
                `You cannot send Discord server invite links in **${message.guild.name}**.`
            )
            .addFields({
                name: "What happened?",
                value: "Your message containing a Discord server invite was removed by the PSK AutoMod."
            })
            .setFooter({ text: "PSK Official System" })
            .setTimestamp();

        await message.author.send({
            embeds: [dmEmbed]
        }).catch(() => {
            console.log(
                `Could not DM ${message.author.tag} about the removed invite.`
            );
        });

    } catch (error) {
        console.error("❌ Discord invite AutoMod error:", error);
    }
});

client.on(Events.InteractionCreate, async interaction => {
// MODAL SUBMISSIONS
if (interaction.isModalSubmit()) {
    if (await handleTryoutModal(interaction)) return;
        

    // APPLICATION BAN APPEAL SUBMISSION
    if (interaction.customId === "application_appeal_modal") {
        try {
            await interaction.deferReply({ ephemeral: true });

            const reason = interaction.fields.getTextInputValue("appeal_reason");
 const TICKET_OPEN_ROLE = "1577786409069060100";

 const STAFF_ROLES = [
    "1577786409186623524",
    "1577786409186623523"
];

const APPEAL_MOD_ROLES = [
    "1577786409186623524",
    "1577786409186623523"
];

            const existingAppeal = await ApplicationAppeal.findOne({
                guildId: interaction.guild.id,
                userId: interaction.user.id,
                status: { $in: ["open", "claimed"] }
            });

            if (existingAppeal) {
                return interaction.editReply({
                    content: "❌ You already have an open appeal ticket."
                });
            }

            const channel = await interaction.guild.channels.create({
                name: `appeal-${interaction.user.username}`
                    .toLowerCase()
                    .replace(/[^a-z0-9-]/g, "-")
                    .slice(0, 90),
                type: 0,
                topic: `Application ban appeal | User: ${interaction.user.id}`,
permissionOverwrites: [
    {
        id: interaction.guild.roles.everyone.id,
        deny: ["ViewChannel"]
    },
    {
        id: interaction.user.id,
        allow: ["ViewChannel", "SendMessages", "ReadMessageHistory"]
    },
    {
        id: TICKET_OPEN_ROLE,
        allow: ["ViewChannel", "SendMessages", "ReadMessageHistory"]
    },
    ...APPEAL_MOD_ROLES.map(roleId => ({
        id: roleId,
        allow: ["ViewChannel", "SendMessages", "ReadMessageHistory"]
    })),
    {
        id: interaction.client.user.id,
        allow: ["ViewChannel", "SendMessages", "ReadMessageHistory", "ManageChannels"]
    }
]
            });

            await ApplicationAppeal.create({
                guildId: interaction.guild.id,
                userId: interaction.user.id,
                channelId: channel.id,
                reason,
                status: "open"
            });

            const embed = new EmbedBuilder()
                .setColor("#f71a02")
                .setTitle("⛔ Application Ban Appeal")
                .setDescription(
                    `**Applicant:** ${interaction.user}\n\n**Appeal reason:**\n${reason}`
                )
                .setFooter({ text: "PSK Official System" })
                .setTimestamp();

            const row = new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setCustomId("appeal_claim")
                    .setLabel("Claim Appeal")
                    .setStyle(ButtonStyle.Success),
                new ButtonBuilder()
                    .setCustomId("appeal_close")
                    .setLabel("Close Appeal")
                    .setStyle(ButtonStyle.Danger)
            );

            await channel.send({
                content: `${interaction.user} ${STAFF_ROLES.map(roleId => `<@&${roleId}>`).join(" ")}`,
                embeds: [embed],
                components: [row]
            });

            return interaction.editReply({
                content: `✅ Your appeal ticket has been created: ${channel}`
            });

        } catch (error) {
            console.error("APPLICATION APPEAL ERROR:", error);

            if (interaction.deferred || interaction.replied) {
                return interaction.editReply({
                    content: "❌ Something went wrong creating your appeal ticket. Please contact staff."
                }).catch(console.error);
            }
        }
    }
}

// TRYOUT BUTTONS
if (interaction.isButton()) {
    if (await handleTryoutButton(interaction)) return;
    if (await handleTryoutUnregister(interaction)) return;
}
 

// SLASH COMMAND AUTOCOMPLETE
if (interaction.isAutocomplete()) {
    const command = client.commands.get(interaction.commandName);

    if (!command || !command.autocomplete) return;

    try {
        await command.autocomplete(interaction);
    } catch (error) {
        console.error("AUTOCOMPLETE ERROR:", error);

        if (!interaction.responded) {
            await interaction.respond([]).catch(console.error);
        }
    }

    return;
}

  // SLASH COMMANDS
  if (interaction.isChatInputCommand()) {

    const command =
      client.commands.get(interaction.commandName);

    if (!command) return;

    try {

      await command.execute(interaction);

    } catch (error) {

      console.error(error);

      if (interaction.replied || interaction.deferred) {

        await interaction.followUp({
          content: "❌ Command error.",
          ephemeral: true
        });

      } else {

        await interaction.reply({
          content: "❌ Command error.",
          ephemeral: true
        });

      }

    }

    return;
  }
// MODALS
if (interaction.isModalSubmit()) {
  // PANIC MODAL SUBMISSION
if (interaction.customId === "panic_modal") {
    try {
        const member = await Member.findOne({
            discordId: interaction.user.id
        });

        if (!member) {
            return interaction.reply({
                content: "❌ You must be registered to use the panic alarm.",
                ephemeral: true
            });
        }

        const reason = interaction.fields.getTextInputValue("reason");

        const channel = await interaction.client.channels.fetch(
            "1577786410834854034"
        );

        if (!channel || !channel.isTextBased()) {
            return interaction.reply({
                content: "❌ Panic channel could not be found.",
                ephemeral: true
            });
        }

        const panicAlarmId = `${interaction.user.id}_${Date.now()}`;

        const embed = new EmbedBuilder()
            .setColor("Red")
            .setTitle("🚨 PANIC ALARM ACTIVATED")
            .setThumbnail(member.avatarUrl || null)
            .addFields(
                { name: "Officer", value: `<@${interaction.user.id}>` },
                { name: "Service Number", value: member.serviceNumber || "Unknown" },
                { name: "Roblox Username", value: member.robloxUsername || "Unknown" },
                { name: "Reason", value: reason }
            )
            .setTimestamp();

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId(`attending_${panicAlarmId}`)
                .setLabel("✅ Attending")
                .setStyle(ButtonStyle.Success),

            new ButtonBuilder()
                .setLabel("🎮 View Roblox Profile")
                .setStyle(ButtonStyle.Link)
                .setURL(`https://www.roblox.com/users/${member.robloxId}/profile`)
        );

        const panicMessage = await channel.send({
            content: "@everyone",
            embeds: [embed],
            components: [row],
            allowedMentions: { parse: ["everyone"] }
        });

        setTimeout(async () => {
            await panicMessage.delete().catch(console.error);
        }, 15 * 60 * 1000);

        return interaction.reply({
            content: "✅ Panic alarm sent.",
            ephemeral: true
        });

    } catch (error) {
        console.error("PANIC ALARM ERROR:", error);

        if (!interaction.replied && !interaction.deferred) {
            return interaction.reply({
                content: "❌ The panic alarm could not be sent. Please contact staff.",
                ephemeral: true
            });
        }
    }
}

  // Medic Modal
  if (interaction.customId === "medic_modal") {

    const member = await Member.findOne({
        discordId: interaction.user.id
    });

    if (!member) {
        return interaction.reply({
            content: "❌ You are not registered.",
            ephemeral: true
        });
    }

    const reason =
        interaction.fields.getTextInputValue("reason");

    const embed = new EmbedBuilder()
        .setColor("Green")
        .setTitle("💉 Trigger Medic Alarm")
        .setThumbnail(member.avatarUrl)
        .addFields(
            {
                name: "Officer",
                value: `<@${interaction.user.id}>`
            },
            {
                name: "Service Number",
                value: member.serviceNumber
            },
            {
                name: "Roblox Username",
                value: member.robloxUsername
            },
            {
                name: "Reason",
                value: reason
            }
        )
        .setTimestamp();

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`medic_attending_${interaction.user.id}`)
            .setLabel("✅ Attending")
            .setStyle(ButtonStyle.Success)
    );

    const channel =
        interaction.client.channels.cache.get("1577786410834854035");

    await channel.send({
        content: "@everyone",
        embeds: [embed],
        components: [row]
    });

    return interaction.reply({
        content: "✅ Medic alarm sent.",
        ephemeral: true
    });
}

// CP Reward Modal
if (interaction.customId.startsWith("cpreward_")) {

  const STAFF_ROLE = "1577786409173909676";

  if (!interaction.member.roles.cache.has(STAFF_ROLE)) {
    return interaction.reply({
      content: "❌ You do not have permission.",
      ephemeral: true
    });
  }
  const userId = interaction.customId.split("_")[1];

  const member = await Member.findOne({
    discordId: userId
  });

  if (!member) {
    return interaction.reply({
      content: "❌ Member not found.",
      ephemeral: true
    });
  }

  const reason = interaction.fields.getTextInputValue("reason");

  member.cp += 2;
  member.weeklyCp += 2;
  member.monthlyCp += 2;
  member.allTimeCp += 2;

  await member.save();

  const logChannel = interaction.client.channels.cache.get("1577786411061477458");

  if (logChannel) {

    const embed = new EmbedBuilder()
      .setColor("Green")
      .setTitle("✅ CP Awarded")
      .addFields(
        {
          name: "Member",
          value: `<@${userId}>`,
          inline: true
        },
        {
          name: "Added",
          value: "+2 CP",
          inline: true
        },
        {
          name: "New Total",
          value: `${member.cp} CP`,
          inline: true
        },
        {
          name: "Reason",
          value: reason
        },
        {
          name: "Awarded By",
          value: `<@${interaction.user.id}>`
        }
      )
      .setTimestamp()
      .setFooter({
        text: "PSK Official System"
      });

    await logChannel.send({
      embeds: [embed]
    });
  }

return interaction.reply({
  content: "✅ +2 CP awarded successfully.",
  ephemeral: true
});
} 
} //
// BUTTONS
if (interaction.isButton()) {

  // TRYOUT CONFIRMATION BUTTONS
const { handleConfirmationButton } = require("./utils/tryoutScheduler");

if (interaction.customId.startsWith("tryout_confirm_")) {
    return handleConfirmationButton(interaction);
}

  
    // TRYOUT TICKET CLOSE
if (interaction.customId.startsWith("tryout_ticket_close_")) {
    const { handleTryoutTicketClose } = require("./utils/tryoutScheduler");
    return handleTryoutTicketClose(interaction);
}

// TRYOUT PING TOGGLE
if (interaction.customId === "tryout_ping_toggle") {
    const config = require("./utils/tryoutConfig");

    try {
        await interaction.deferReply({ ephemeral: true });

        const member = await interaction.guild.members.fetch(
            interaction.user.id
        );

        const pingRole = await interaction.guild.roles.fetch(
            config.PING_ROLE_ID
        );

        if (!pingRole) {
            return interaction.editReply(
                "❌ Tryout ping role could not be found."
            );
        }

        if (member.roles.cache.has(config.PING_ROLE_ID)) {
            await member.roles.remove(pingRole);

            return interaction.editReply(
                "🔕 Tryout pings have been turned off."
            );
        }

        await member.roles.add(pingRole);

        return interaction.editReply(
            "🔔 Tryout pings have been turned on! (Press again to turn off)"
        );

    } catch (error) {
        console.error("TRYOUT PING ERROR:", error);

        return interaction.editReply(
            "❌ Could not update your tryout ping role. Please contact staff."
        ).catch(console.error);
    }
}
  // ====================
// SUPPORT TICKET CREATE
// ====================

if (interaction.customId === "support_ticket") {

    const STAFF_ROLE = "1577786409173909676";

    // Check for existing ticket
    const existing = interaction.guild.channels.cache.find(channel =>
        channel.topic === `support-${interaction.user.id}`
    );

    if (existing) {
        return interaction.reply({
            content: `❌ You already have a support ticket: ${existing}`,
            ephemeral: true
        });
    }

    // Create ticket channel
    const ticketChannel = await interaction.guild.channels.create({
        name: `support-${interaction.user.username}`,
        type: 0,
        topic: `support-${interaction.user.id}`,

        permissionOverwrites: [
            {
                id: interaction.guild.roles.everyone.id,
                deny: [
                    "ViewChannel"
                ]
            },

            {
                id: interaction.user.id,
                allow: [
                    "ViewChannel",
                    "SendMessages",
                    "ReadMessageHistory"
                ]
            },

            {
                id: STAFF_ROLE,
                allow: [
                    "ViewChannel",
                    "SendMessages",
                    "ReadMessageHistory"
                ]
            }
        ]
    });

  // ====================
  // TRYOUT PING TOGGLE
  // ====================

  if (interaction.customId === "tryout_ping_toggle") {
      const config = require("./utils/tryoutConfig");

      try {
          const member = await interaction.guild.members.fetch(
              interaction.user.id
          );

          const pingRole = await interaction.guild.roles.fetch(
              config.PING_ROLE_ID
          );

          if (!pingRole) {
              return interaction.reply({
                  content: "❌ Tryout ping role could not be found.",
                  ephemeral: true
              });
          }

          if (member.roles.cache.has(config.PING_ROLE_ID)) {
              await member.roles.remove(pingRole);

              return interaction.reply({
                  content: "🔕 Tryout pings have been turned off.",
                  ephemeral: true
              });
          }

          await member.roles.add(pingRole);

          return interaction.reply({
              content: "🔔 Tryout pings have been turned on!",
              ephemeral: true
          });

      } catch (error) {
          console.error("TRYOUT PING ERROR:", error);

          if (!interaction.replied && !interaction.deferred) {
              return interaction.reply({
                  content: "❌ Could not update your tryout ping role. Please contact staff.",
                  ephemeral: true
              });
          }
      }

      return;
  }


    // Buttons
    const ticketRow = new ActionRowBuilder().addComponents(

        new ButtonBuilder()
            .setCustomId("support_claim")
            .setLabel("🟢 Claim Ticket")
            .setStyle(ButtonStyle.Success),

        new ButtonBuilder()
            .setCustomId("support_close")
            .setLabel("🔒 Close Ticket")
            .setStyle(ButtonStyle.Danger)

    );

    // Welcome embed
    const ticketEmbed = new EmbedBuilder()
        .setColor("Green")
        .setTitle("🎫 Support Ticket")
        .setDescription(
            `Welcome ${interaction.user}!\n\n` +
            "Please explain what you need help with.\n\n" +
            "A member of the support team will assist you shortly."
        )
        .setFooter({
            text: "PSK Official System"
        })
        .setTimestamp();

    // Send ticket message
    const ticketMessage = await ticketChannel.send({
        content: `<@${interaction.user.id}> <@&${STAFF_ROLE}>`,
        embeds: [ticketEmbed],
        components: [ticketRow]
    });

    // Pin welcome message
    await ticketMessage.pin();

    return interaction.reply({
        content: `✅ Your support ticket has been created: ${ticketChannel}`,
        ephemeral: true
    });
}
// ====================
// SUPPORT CLAIM
// ====================

if (interaction.customId === "support_claim") {

    const STAFF_ROLE = "1577786409173909676";

    if (!interaction.member.roles.cache.has(STAFF_ROLE)) {
        return interaction.reply({
            content: "❌ Only support staff can claim tickets.",
            ephemeral: true
        });
    }

    const embed = EmbedBuilder
        .from(interaction.message.embeds[0])
        .setColor("Green")
        .setFooter({
            text: `Claimed by ${interaction.user.username}`
        });

    const claimedRow = new ActionRowBuilder().addComponents(

        new ButtonBuilder()
            .setCustomId("support_claimed")
            .setLabel(`✅ Claimed by ${interaction.user.username}`)
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(true),

        new ButtonBuilder()
            .setCustomId("support_close")
            .setLabel("🔒 Close Ticket")
            .setStyle(ButtonStyle.Danger)

    );

    await interaction.update({
        embeds: [embed],
        components: [claimedRow]
    });

    return;
}
// ====================
// SUPPORT CLOSE
// ====================

if (interaction.customId === "support_close") {

    const STAFF_ROLE = "1577786409173909676";

    if (!interaction.member.roles.cache.has(STAFF_ROLE)) {
        return interaction.reply({
            content: "❌ Only support staff can close tickets.",
            ephemeral: true
        });
    }

    await interaction.reply({
        content: "🔒 Closing support ticket in 5 seconds..."
    });

    setTimeout(async () => {

        await interaction.channel
            .delete()
            .catch(console.error);

    }, 5000);

    return;
}

// PANIC TRIGGER BUTTON
if (interaction.customId === "panic_trigger") {

    const modal = new ModalBuilder()
        .setCustomId("panic_modal")
        .setTitle("Panic Alarm");

    const reasonInput = new TextInputBuilder()
        .setCustomId("reason")
        .setLabel("Reason for the panic alarm")
        .setStyle(TextInputStyle.Paragraph)
        .setRequired(true);

    modal.addComponents(
        new ActionRowBuilder().addComponents(reasonInput)
    );

    return interaction.showModal(modal);
}

// MEDIC TRIGGER BUTTON
if (interaction.customId === "medic_trigger") {

    const modal = new ModalBuilder()
        .setCustomId("medic_modal")
        .setTitle("Medic Alarm");

    const reason = new TextInputBuilder()
        .setCustomId("reason")
        .setLabel("Reason for requesting a medic")
        .setStyle(TextInputStyle.Paragraph)
        .setRequired(true);

    modal.addComponents(
        new ActionRowBuilder().addComponents(reason)
    );

    return interaction.showModal(modal);
}

// MEDIC ATTENDING BUTTON
if (interaction.customId.startsWith("medic_attending_")) {

    const medicUserId = interaction.customId.split("_")[2];

    if (!medicAttendance.has(medicUserId)) {
        medicAttendance.set(medicUserId, []);
    }

    const attendees = medicAttendance.get(medicUserId);

    if (attendees.includes(interaction.user.id)) {
        return interaction.reply({
            content: "❌ You have already marked yourself as attending.",
            ephemeral: true
        });
    }

    attendees.push(interaction.user.id);

    const reviewChannel = await interaction.client.channels.fetch(
    "1577786411413938331"
).catch(() => null);

if (!reviewChannel || !reviewChannel.isTextBased()) {
    console.error("❌ Medic attendance review channel not found or inaccessible.");

    return interaction.reply({
        content: "❌ The medic review channel is unavailable. Please contact staff.",
        ephemeral: true
    });
}
    
    const embed = new EmbedBuilder()
        .setColor("Green")
        .setTitle("💉 Medic Attendance Review")
        .addFields(
            {
                name: "Officer Requesting Medic",
                value: `<@${medicUserId}>`,
                inline: true
            },
            {
                name: "Attending Officer",
                value: `<@${interaction.user.id}>`,
                inline: true
            }
        )
        .setTimestamp();

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`medicreward_${interaction.user.id}`)
            .setLabel("✅ Approve +2 CP")
            .setStyle(ButtonStyle.Success),

        new ButtonBuilder()
            .setCustomId(`medicreject_${interaction.user.id}`)
            .setLabel("❌ Reject")
            .setStyle(ButtonStyle.Danger)
    );

    await reviewChannel.send({
        embeds: [embed],
        components: [row]
    });

    return interaction.reply({
        content: "✅ Your attendance has been submitted for approval.",
        ephemeral: true
    });
}
  

// MEDIC ACCEPT
if (interaction.customId.startsWith("medicreward_")) {

    const STAFF_ROLE = "1577786409173909676";

    if (!interaction.member.roles.cache.has(STAFF_ROLE)) {
        return interaction.reply({
            content: "❌ You do not have permission.",
            ephemeral: true
        });
    }

    const userId = interaction.customId.split("_")[1];

    const member = await Member.findOne({
        discordId: userId
    });

    if (!member) {
        return interaction.reply({
            content: "❌ Member not found.",
            ephemeral: true
        });
    }

    // Give +2 CP
    member.cp += 2;
    member.weeklyCp += 2;
    member.monthlyCp += 2;
    member.allTimeCp += 2;

    await member.save();

    // Send CP log
    const cpLog = interaction.client.channels.cache.get(
        "1577786411061477458"
    );

    if (cpLog) {
   const cpEmbed = new EmbedBuilder()
    .setColor("Green")
    .setTitle("💉 Medic Attendance Approved")
    .addFields(
        {
            name: "Member",
            value: `<@${userId}>`,
            inline: true
        },
        {
            name: "Reward",
            value: "+2 CP",
            inline: true
        },
        {
            name: "New Total",
            value: `${member.cp} CP`,
            inline: true
        },
        {
            name: "Approved By",
            value: `<@${interaction.user.id}>`,
            inline: false
        }
    )
    .setTimestamp()
    .setFooter({
        text: "PSK Official System"
    });

await cpLog.send({
    embeds: [cpEmbed]
});
    } else {
        console.error("❌ CP log channel not found.");
    }

    // Update the review message
    const updatedEmbed = EmbedBuilder
        .from(interaction.message.embeds[0])
        .setColor("Green")
        .setTitle("✅ Medic Attendance Approved");

    await interaction.message.edit({
        embeds: [updatedEmbed],
        components: []
    });

    return interaction.reply({
        content: "✅ Medic attendance approved and +2 CP awarded.",
        ephemeral: true
    });
}



// Application Ban Appeal Button
if (interaction.isButton() && interaction.customId === "application_appeal") {
  const modal = new ModalBuilder()
    .setCustomId("application_appeal_modal")
    .setTitle("Appeal Application Ban");

  const reasonInput = new TextInputBuilder()
    .setCustomId("appeal_reason")
    .setLabel("Why should your application ban be appealed?")
    .setPlaceholder("Explain why you are appealing your application ban...")
    .setStyle(TextInputStyle.Paragraph)
    .setRequired(true)
    .setMaxLength(1000);

  const row = new ActionRowBuilder().addComponents(reasonInput);

  modal.addComponents(row);

  await interaction.showModal(modal);
  return;
}

// Claim Application Appeal
if (interaction.isButton() && interaction.customId === "appeal_claim") {
  const STAFF_ROLE = "1577786409173909676";

  if (!interaction.member.roles.cache.has(STAFF_ROLE)) {
    return interaction.reply({
      content: "❌ Only the appeal staff team can claim appeals.",
      ephemeral: true
    });
  }

  const appeal = await ApplicationAppeal.findOne({
    channelId: interaction.channel.id,
    status: "open"
  });

  if (!appeal) {
    return interaction.reply({
      content: "❌ This appeal is already claimed or closed.",
      ephemeral: true
    });
  }

  appeal.status = "claimed";
  appeal.claimedBy = interaction.user.id;
  await appeal.save();

  const embed = EmbedBuilder.from(interaction.message.embeds[0]);
  embed.setFooter({ text: `Claimed by ${interaction.user.username}` });

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("appeal_claimed")
      .setLabel(`Claimed by ${interaction.user.username}`)
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(true),
    new ButtonBuilder()
      .setCustomId("appeal_close")
      .setLabel("Close Appeal")
      .setStyle(ButtonStyle.Danger)
  );

  await interaction.update({
    embeds: [embed],
    components: [row]
  });

  return;
}

// Close Application Appeal
if (interaction.isButton() && interaction.customId === "appeal_close") {
  const STAFF_ROLE = "1577786409173909676";

  if (!interaction.member.roles.cache.has(STAFF_ROLE)) {
    return interaction.reply({
      content: "❌ Only the appeal staff team can close appeals.",
      ephemeral: true
    });
  }

  await ApplicationAppeal.findOneAndUpdate(
    { channelId: interaction.channel.id },
    { status: "closed" }
  );

  await interaction.reply({
    content: "🔒 This appeal ticket will close in 5 seconds."
  });

  setTimeout(async () => {
    await interaction.channel.delete().catch(console.error);
  }, 5000);

  return;
}

    if (interaction.customId === "application_ticket") {

  const existing = interaction.guild.channels.cache.find(c =>
    c.topic === interaction.user.id
  );

  if (existing) {
    return interaction.reply({
      content: `❌ You already have an application ticket: ${existing}`,
      ephemeral: true
    });
  }

  const channel = await interaction.guild.channels.create({
    name: `application-${interaction.user.username}`,
    type: 0,
    topic: interaction.user.id,
    permissionOverwrites: [
  {
    id: interaction.guild.roles.everyone.id,
    deny: ["ViewChannel"]
  },
  {
    id: interaction.user.id,
    allow: [
      "ViewChannel",
      "SendMessages",
      "ReadMessageHistory"
    ]
  },
  {
    id: "1577786409173909676",
    allow: [
      "ViewChannel",
      "SendMessages",
      "ReadMessageHistory"
    ]
  }
]
});
const ticketRow = new ActionRowBuilder().addComponents(
  new ButtonBuilder()
    .setCustomId("application_claim")
    .setLabel("🟢 Claim Application")
    .setStyle(ButtonStyle.Success),

  new ButtonBuilder()
    .setCustomId("application_close")
    .setLabel("🔒 Close Ticket")
    .setStyle(ButtonStyle.Danger)
);

const embed = new EmbedBuilder()
  .setColor("Green")
  .setTitle("📋 Application Ticket")
  .setDescription(
`Welcome ${interaction.user}!

Please wait for a member of the application team to review your application.`
  );

const ticketMessage = await channel.send({
  content: `<@${interaction.user.id}>\n<@&1577786409186623524> <@&1577786409186623523>`,
  embeds: [embed],
  components: [ticketRow]
});

await ticketMessage.pin();

await interaction.reply({
  content: `✅ Your application ticket has been created: ${channel}`,
  ephemeral: true
});
    }

    if (interaction.customId === "application_claim") {

  const APPLICATION_ROLE = "1577786409173909676";

  if (!interaction.member.roles.cache.has(APPLICATION_ROLE)) {
    return interaction.reply({
      content: "❌ Only the application team can claim applications.",
      ephemeral: true
    });
  }

  const embed = EmbedBuilder.from(interaction.message.embeds[0]);

  embed.setFooter({
    text: `Claimed by ${interaction.user.username}`
  });

  const claimedRow = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("application_claimed")
      .setLabel(`✅ Claimed by ${interaction.user.username}`)
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(true),

    new ButtonBuilder()
      .setCustomId("application_close")
      .setLabel("🔒 Close Ticket")
      .setStyle(ButtonStyle.Danger)
  );

  await interaction.update({
    embeds: [embed],
    components: [claimedRow]
  });

  return;
}
if (interaction.customId === "application_close") {

  const STAFF_ROLE = "1577786409173909676";

  if (!interaction.member.roles.cache.has(STAFF_ROLE)) {
    return interaction.reply({
      content: "❌ Only staff can close tickets.",
      ephemeral: true
    });
  }

  await interaction.reply({
    content: "🔒 Closing ticket in 5 seconds..."
  });

  setTimeout(async () => {
    await interaction.channel.delete().catch(console.error);
  }, 5000);

  return;
}
  // TRAINING JOIN BUTTON
if (interaction.customId === "training_join") {

  const TRAINING_ROLE = "1577786409056604360";

  const training = await Training.findOne();

  if (!training || !training.active) {
    return interaction.reply({
      content: "❌ There is no active training.",
      ephemeral: true
    });
  }

  if (training.participants.includes(interaction.user.id)) {
    return interaction.reply({
      content: "❌ You have already joined this training.",
      ephemeral: true
    });
  }

  training.participants.push(interaction.user.id);
  await training.save();

  // Give role
  await interaction.member.roles.add(TRAINING_ROLE);

  const channel = interaction.guild.channels.cache.get(training.channelId);
  const message = await channel.messages.fetch(training.messageId);

  const embed = EmbedBuilder.from(message.embeds[0]);

  embed.spliceFields(
    4,
    1,
    {
      name: "👥 Participants",
      value: `# **${training.participants.length}/${training.maxParticipants}**`
    }
  );

  await message.edit({
    embeds: [embed],
    components: message.components
  });

  // DM the user
  const dmRow = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("training_leave")
      .setLabel("Leave Training")
      .setStyle(ButtonStyle.Danger)
  );

  try {
    await interaction.user.send({
      content:
`✅ You joined the training.

**Server Code**
\`${training.serverCode}\`

If you need to leave the training, press the button below.`,
      components: [dmRow]
    });
  } catch {
    console.log("Couldn't DM user.");
  }

  return interaction.reply({
    content: "✅ You have joined the training. Check your DMs for the server code.",
    ephemeral: true
  });

}
// TRAINING LEAVE BUTTON
if (interaction.customId === "training_leave") {

  const TRAINING_ROLE = "1577786409056604360";

  const training = await Training.findOne();

  if (!training) {
    return interaction.reply({
      content: "❌ No active training.",
      ephemeral: true
    });
  }

  training.participants =
    training.participants.filter(
      id => id !== interaction.user.id
    );

  await training.save();

  const guild = client.guilds.cache.get(training.guildId);

  if (guild) {
    const member = await guild.members.fetch(interaction.user.id).catch(() => null);

    if (member) {
      await member.roles.remove(TRAINING_ROLE);
    }
  }

  if (!guild) {
  return interaction.update({
    content: "❌ Training server could not be found.",
    components: []
  });
}

const channel = guild.channels.cache.get(training.channelId);
  const message = await channel.messages.fetch(training.messageId);

  const embed = EmbedBuilder.from(message.embeds[0]);

  embed.spliceFields(
    4,
    1,
    {
      name: "👥 Participants",
      value: `# **${training.participants.length}/${training.maxParticipants}**`
    }
  );

  await message.edit({
    embeds: [embed],
    components: message.components
  });

  return interaction.update({
    content: "✅ You have left the training.",
    components: []
  });

}
  // PSK TEST PAGE 2
if (interaction.customId === "pou_next_2") {

  const embed = new EmbedBuilder()
    .setColor("#03fc7f")
    .setTitle("📝 PSK Recruitment Test")
    .setDescription("## **Test 2/3**\n\n### ⚡ 2nd Test\n\nTase the Tester **4 times**.\n\nYou have **7 chances**.")

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("pou_back_1")
      .setLabel("◀ Back")
      .setStyle(ButtonStyle.Secondary),

    new ButtonBuilder()
      .setCustomId("pou_next_3")
      .setLabel("Next ▶")
      .setStyle(ButtonStyle.Primary)
  );

  return interaction.update({
    embeds: [embed],
    components: [row]
  });
}

// PSK TEST PAGE 3
if (interaction.customId === "pou_next_3") {

  const embed = new EmbedBuilder()
    .setColor("#03fc7f")
    .setTitle("📝 PSK Recruitment Test")
    .setDescription("## **Test 3/3**\n\n### 🔫 3rd Test\n\nFight the Tester using the **G36**.\n\nGood luck!")

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("pou_back_2")
      .setLabel("◀ Back")
      .setStyle(ButtonStyle.Secondary)
  );

  return interaction.update({
    embeds: [embed],
    components: [row]
  });
}

// BACK TO PAGE 1
if (interaction.customId === "pou_back_1") {

  const embed = new EmbedBuilder()
    .setColor("#03fc88")
    .setTitle("📝 PSK Recruitment Test")
    .setDescription("## **Test 1/3**\n\n### ⏱️ 1st Test\n\nYou have **30 seconds** to travel from the **Police Station** to the **Harbor**.")

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("pou_next_2")
      .setLabel("Next ▶")
      .setStyle(ButtonStyle.Primary)
  );

  return interaction.update({
    embeds: [embed],
    components: [row]
  });
}

// BACK TO PAGE 2
if (interaction.customId === "pou_back_2") {

  const embed = new EmbedBuilder()
    .setColor("#03fc7f")
    .setTitle("📝 PSK Recruitment Test")
    .setDescription("## **Test 2/3**\n\n### ⚡ 2nd Test\n\nTase the Tester **3 times**.\n\nYou have **7 chances**.")

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("pou_back_1")
      .setLabel("◀ Back")
      .setStyle(ButtonStyle.Secondary),

    new ButtonBuilder()
      .setCustomId("pou_next_3")
      .setLabel("Next ▶")
      .setStyle(ButtonStyle.Primary)
  );

  return interaction.update({
    embeds: [embed],
    components: [row]
  });
}

  // PANIC ALERT BUTTON
  if (interaction.customId === "panic_alert") {

    await interaction.channel.send({
      content:
`@everyone

🚨 PANIC ALARM 🚨

An officer requires immediate assistance.

Please respond immediately.`
    });

    return interaction.reply({
      content: "✅ Alert sent.",
      ephemeral: true
    });

  }

  // ATTENDING BUTTON
  if (interaction.customId.startsWith("attending_")) {

 const panicParts = interaction.customId.split("_");
const panicUserId = panicParts[1];
const panicAlarmId = panicParts.slice(1).join("_");

if (!panicAttendance.has(panicAlarmId)) {
    panicAttendance.set(panicAlarmId, []);
}

const attendees = panicAttendance.get(panicAlarmId);

    if (attendees.includes(interaction.user.id)) {
      return interaction.reply({
        content: "❌ You have already marked yourself as attending.",
        ephemeral: true
      });
    }

    attendees.push(interaction.user.id);

    const reviewChannel = interaction.client.channels.cache.get(
    "1577786411413938330"
);

if (reviewChannel) {

    const embed = new EmbedBuilder()
        .setColor("Green")
        .setTitle("🚨 Panic Attendance Review")
        .addFields(
            {
                name: "Officer Needing Help",
                value: `<@${panicUserId}>`,
                inline: true
            },
            {
                name: "Attending Officer",
                value: `<@${interaction.user.id}>`,
                inline: true
            }
        )
        .setTimestamp();

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`panicreward_${interaction.user.id}`)
            .setLabel("✅ Approve +2 CP")
            .setStyle(ButtonStyle.Success),

        new ButtonBuilder()
            .setCustomId(`panicreject_${interaction.user.id}`)
            .setLabel("❌ Reject")
            .setStyle(ButtonStyle.Danger)
    );

    await reviewChannel.send({
        embeds: [embed],
        components: [row]
    });
}


 return interaction.reply({
    content: `✅ You are now attending <@${panicUserId}>.`,
    ephemeral: true
});
  }

// PANIC ATTENDANCE APPROVE
if (interaction.customId.startsWith("panicreward_")) {

    const STAFF_ROLE = "1577786409173909676";

    if (!interaction.member.roles.cache.has(STAFF_ROLE)) {
        return interaction.reply({
            content: "❌ You do not have permission.",
            ephemeral: true
        });
    }

    const userId = interaction.customId.split("_")[1];

    const member = await Member.findOne({
        discordId: userId
    });

    if (!member) {
        return interaction.reply({
            content: "❌ Member not found.",
            ephemeral: true
        });
    }

    // Give +2 CP
    member.cp += 2;
    member.weeklyCp += 2;
    member.monthlyCp += 2;
    member.allTimeCp += 2;

    await member.save();

    // Send Panic approval log
    const cpLog = await interaction.client.channels.fetch(
        "1577786411061477458"
    ).catch(() => null);

    if (cpLog && cpLog.isTextBased()) {
        const cpEmbed = new EmbedBuilder()
            .setColor("Green")
            .setTitle("🚨 Panic Attendance Approved")
            .addFields(
                {
                    name: "Member",
                    value: `<@${userId}>`,
                    inline: true
                },
                {
                    name: "Reward",
                    value: "+2 CP",
                    inline: true
                },
                {
                    name: "New Total",
                    value: `${member.cp} CP`,
                    inline: true
                },
                {
                    name: "Approved By",
                    value: `<@${interaction.user.id}>`,
                    inline: false
                }
            )
            .setTimestamp()
            .setFooter({
                text: "PSK Official System"
            });

        await cpLog.send({
            embeds: [cpEmbed]
        });
    } else {
        console.error("❌ Panic attendance CP log channel not found.");
    }

    // Update the review message
    const updatedEmbed = EmbedBuilder
        .from(interaction.message.embeds[0])
        .setColor("Green")
        .setTitle("✅ Panic Attendance Approved");

    await interaction.message.edit({
        embeds: [updatedEmbed],
        components: []
    });

    return interaction.reply({
        content: "✅ Panic attendance approved and +2 CP awarded.",
        ephemeral: true
    });
}



// PANIC ATTENDANCE REJECT
if (interaction.customId.startsWith("panicreject_")) {

    const STAFF_ROLE = "1577786409173909676";

    if (!interaction.member.roles.cache.has(STAFF_ROLE)) {
        return interaction.reply({
            content: "❌ You do not have permission.",
            ephemeral: true
        });
    }

    const updatedEmbed = EmbedBuilder
        .from(interaction.message.embeds[0])
        .setColor("Red")
        .setTitle("❌ Panic Attendance Rejected");

    await interaction.message.edit({
        embeds: [updatedEmbed],
        components: []
    });

    return interaction.reply({
        content: "❌ Panic attendance rejected.",
        ephemeral: true
    });
}
// +2 CP BUTTON
if (interaction.customId.startsWith("cpreward_")) {

  const {
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    ActionRowBuilder
  } = require("discord.js");

  const modal = new ModalBuilder()
    .setCustomId(interaction.customId)
    .setTitle("Award +2 CP");

  const reason = new TextInputBuilder()
    .setCustomId("reason")
    .setLabel("Reason for awarding CP")
    .setStyle(TextInputStyle.Paragraph)
    .setRequired(true);

  modal.addComponents(
    new ActionRowBuilder().addComponents(reason)
  );

  return interaction.showModal(modal);
}



  // BOUNTY ACCEPT
  if (interaction.customId.startsWith("claim_accept_")) {

    const STAFF_ROLE =
      "1577786409173909676";

    if (
      !interaction.member.roles.cache.has(STAFF_ROLE)
    ) {
      return interaction.reply({
        content: "❌ No permission.",
        ephemeral: true
      });
    }

    const parts =
      interaction.customId.split("_");

    const userId = parts[2];
    const reward = Number(parts[3]);

    const member =
      await Member.findOne({
        discordId: userId
      });

    if (!member) {
      return interaction.reply({
        content: "❌ Member not found.",
        ephemeral: true
      });
    }

    member.cp += reward;
member.weeklyCp += reward;
member.monthlyCp += reward;
member.allTimeCp += reward;

    await member.save();

    const embed =
      interaction.message.embeds[0];

    const updatedEmbed =
      EmbedBuilder.from(embed)
        .setColor("Green")
        .spliceFields(
          0,
          1,
          {
            name: "Status",
            value: "🟢 Accepted"
          }
        );

    await interaction.message.edit({
      embeds: [updatedEmbed],
      components: []
    });

    const cpLog =
      interaction.client.channels.cache.get(
        "1577786411061477458"
      );

    if (cpLog) {

      await cpLog.send({
        content:
`✅ BOUNTY REWARD GIVEN

Member: <@${userId}>
Reward: +${reward} CP
New Total: ${member.cp} CP

Approved By:
<@${interaction.user.id}>`
      });

    }

    return interaction.reply({
      content: "✅ Claim accepted.",
      ephemeral: true
    });

  }

  // BOUNTY REJECT
  if (interaction.customId.startsWith("claim_reject_")) {

    const STAFF_ROLE =
      "1577786409173909676";

    if (
      !interaction.member.roles.cache.has(STAFF_ROLE)
    ) {
      return interaction.reply({
        content: "❌ No permission.",
        ephemeral: true
      });
    }

    const embed =
      interaction.message.embeds[0];

    const updatedEmbed =
      EmbedBuilder.from(embed)
        .setColor("Red")
        .spliceFields(
          0,
          1,
          {
            name: "Status",
            value: "🔴 Rejected"
          }
        );

    await interaction.message.edit({
      embeds: [updatedEmbed],
      components: []
    });

    return interaction.reply({
      content: "❌ Claim rejected.",
      ephemeral: true
    });
}
}
});

app.get("/", (req, res) => {
  res.send("PSK Official System Online");
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Web server running on port ${PORT}`);
});

console.log("Reached login");

client.login(process.env.TOKEN)
  .then(() => console.log("Login promise resolved"))
  .catch(err => {
    console.error("Login failed:");
    console.error(err);
  });