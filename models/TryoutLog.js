
const mongoose = require("mongoose");

const tryoutLogSchema = new mongoose.Schema({
    guildId: {
        type: String,
        required: true
    },
    tryoutId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Tryout",
        required: true
    },
    action: {
        type: String,
        required: true
    },
    details: {
        type: String,
        default: ""
    },
    performedBy: {
        type: String,
        required: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model("TryoutLog", tryoutLogSchema);
