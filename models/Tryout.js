
const mongoose = require("mongoose");

const attendeeSchema = new mongoose.Schema({
    userId: { type: String, required: true },
    robloxUsername: { type: String, default: "Not provided" },
    registeredAt: { type: Date, default: Date.now },
    confirmed: { type: Boolean, default: false },
    confirmedAt: { type: Date, default: null },
    ticketChannelId: { type: String, default: null }
}, { _id: false });

const tryoutSchema = new mongoose.Schema({
    guildId: { type: String, required: true },

    title: { type: String, default: "PSK Tryout" },
    tryoutNumber: { type: Number, unique: true, sparse: true },
    tryoutType: { type: String, default: "Versus Members" },
    language: { type: String, default: "EN" },
    hostId: { type: String, required: true },

    startTime: { type: Date, required: true },
    maxAttendees: { type: Number, required: true },

    rules: { type: String, default: "Follow all instructions given by the host." },
    details: { type: String, default: "" },
    serverCode: { type: String, default: "" },

    bannerUrl: { type: String, default: "" },
    combatAreaImageUrl: { type: String, default: "" },

    announcementChannelId: { type: String, default: null },
    announcementMessageId: { type: String, default: null },
    tryoutPostMessageId: { type: String, default: null },

    attendees: { type: [attendeeSchema], default: [] },

    completedAttendees: {
        type: [attendeeSchema],
        default: []
    },

    helperRoleIds: { type: [String], default: [] },

    status: {
        type: String,
        enum: ["scheduled", "started", "completed", "cancelled"],
        default: "scheduled"
    },

    confirmationSent: { type: Boolean, default: false },
    confirmationDeadline: { type: Date, default: null },

    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("Tryout", tryoutSchema);
