
const {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} = require("discord.js");

const axios = require("axios");
const Bounty = require("../models/Bounty");

const TRACKING_CHANNEL = "1577786410834854037";
const PLACE_ID = 7711635737;
const CHECK_INTERVAL = 40 * 1000;

let trackingStarted = false;

async function checkBountyTracking(client) {
  const channel = await client.channels
    .fetch(TRACKING_CHANNEL)
    .catch(() => null);

  if (!channel || !channel.isTextBased() || !channel.guild) {
    console.error("Bounty tracking channel unavailable.");
    return;
  }

  const bounties = await Bounty.find();

  if (!bounties.length) return;

  // Check Roblox users in batches of 100.
  for (let i = 0; i < bounties.length; i += 100) {
    const batch = bounties.slice(i, i + 100);

    try {
      const response = await axios.post(
        "https://presence.roblox.com/v1/presence/users",
        {
          userIds: batch.map(bounty => Number(bounty.robloxId))
        },
        { timeout: 15000 }
      );

      const presences = response.data.userPresences || [];

      for (const bounty of batch) {
        const presence = presences.find(
          p => String(p.userId) === String(bounty.robloxId)
        );

        if (!presence) continue;

        const isPlaying =
          presence.userPresenceType === 2 &&
          (
            presence.rootPlaceId === PLACE_ID ||
            presence.placeId === PLACE_ID
          );

        // Player is no longer playing Emergency Hamburg.
        if (!isPlaying) {
          if (bounty.trackingMessageId) {
            const stoppedEmbed = new EmbedBuilder()
              .setColor("Orange")
              .setTitle("🎯 Bounty No Longer Playing")
              .setDescription(
                `**${bounty.username}** is no longer playing Emergency Hamburg.`
              )
              .addFields(
                {
                  name: "Username",
                  value: bounty.username,
                  inline: true
                },
                {
                  name: "Display Name",
                  value: bounty.displayName,
                  inline: true
                }
              )
              .setTimestamp();

            // Send a separate offline notification.
            await channel.send({
              embeds: [stoppedEmbed]
            });

            // Keep the original online message in Discord.
            // Clear its tracking ID so a future session gets a new message.
            bounty.trackingMessageId = null;
            bounty.trackingChannelId = null;

            await bounty.save();
          }

          continue;
        }

        // Player is playing Emergency Hamburg.
        const embed = new EmbedBuilder()
          .setColor("Red")
          .setTitle("🎯 Bounty Tracking")
          .setURL(`https://www.roblox.com/users/${bounty.robloxId}/profile`)
          .setDescription(
            `🇬🇧 **${bounty.username}** is playing Emergency Hamburg. Join them now to claim your CP!`
          )
          .addFields(
            {
              name: "Username",
              value: bounty.username,
              inline: true
            },
            {
              name: "Display Name",
              value: bounty.displayName,
              inline: true
            },
            {
              name: "Reward",
              value: `${bounty.reward} CP`,
              inline: false
            }
          )
          .setFooter({
            text: "Updated every 30 seconds• Claims require staff review"
          })
          .setThumbnail(
  `https://www.roblox.com/headshot-thumbnail/image?userId=${bounty.robloxId}&width=420&height=420&format=png`
)
          .setTimestamp();

        const row = new ActionRowBuilder();

        const gameId = presence.gameId;
        const currentPlace = presence.placeId;

        if (gameId && currentPlace) {
          row.addComponents(
            new ButtonBuilder()
              .setLabel("Join Server")
              .setStyle(ButtonStyle.Link)
              .setURL(
                `https://www.roblox.com/games/start?placeId=${currentPlace}&gameInstanceId=${gameId}`
              )
          );
        } else {
          embed.addFields({
            name: "Server",
            value: "The exact server is unavailable. Check the player's profile."
          });

          row.addComponents(
            new ButtonBuilder()
              .setLabel("Roblox Profile")
              .setStyle(ButtonStyle.Link)
              .setURL(
                `https://www.roblox.com/users/${bounty.robloxId}/profile`
              )
          );
        }

        // Update the existing online tracking message.
        if (
          bounty.trackingMessageId &&
          bounty.trackingChannelId === TRACKING_CHANNEL
        ) {
          const oldMessage = await channel.messages
            .fetch(bounty.trackingMessageId)
            .catch(() => null);

          if (oldMessage) {
            await oldMessage.edit({
              embeds: [embed],
              components: [row]
            });

            continue;
          }

          // Message no longer exists; create a replacement.
          bounty.trackingMessageId = null;
          bounty.trackingChannelId = null;
          await bounty.save();
        }

        // Create a new online tracking message.
        const message = await channel.send({
          embeds: [embed],
          components: [row]
        });

        bounty.trackingMessageId = message.id;
        bounty.trackingChannelId = TRACKING_CHANNEL;

        await bounty.save();
      }
    } catch (error) {
      console.error(
        "Bounty tracking error:",
        error.response?.data || error.message
      );
    }
  }
}

function startBountyTracking(client) {
  if (trackingStarted) return;

  trackingStarted = true;

  const run = async () => {
    try {
      await checkBountyTracking(client);
    } catch (error) {
      console.error("Bounty tracking cycle failed:", error);
    }
  };

  run();

  setInterval(run, CHECK_INTERVAL);

  console.log("Bounty tracking started.");
}

module.exports = startBountyTracking;
