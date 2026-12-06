
const mongoose = require("mongoose");

const applicationAppealSchema = new mongoose.Schema({
    guildId: { type: String, required: true },
    userId: { type: String, required: true },
    channelId: { type: String, default: null },
    reason: { type: String, required: true },
    claimedBy: { type: String, default: null },
    status: {
        type: String,
        enum: ["open", "claimed", "closed"],
        default: "open"
    },
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model(
    "ApplicationAppeal",
    applicationAppealSchema
);
