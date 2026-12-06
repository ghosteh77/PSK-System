
const mongoose = require("mongoose");

const tryoutBanSchema = new mongoose.Schema({
    guildId: {
        type: String,
        required: true
    },
    userId: {
        type: String,
        required: true
    },
    reason: {
        type: String,
        required: true
    },
    bannedBy: {
        type: String,
        required: true
    },
    bannedAt: {
        type: Date,
        default: Date.now
    }
});

tryoutBanSchema.index(
    { guildId: 1, userId: 1 },
    { unique: true }
);

module.exports = mongoose.model("TryoutBan", tryoutBanSchema);
