const mongoose = require("mongoose");

const warnSchema = new mongoose.Schema({
    userId: {
        type: String,
        required: true,
        unique: true
    },

    warns: {
        type: Number,
        default: 0
    },

    history: [{
        moderator: String,
        reason: String,
        date: {
            type: Date,
            default: Date.now
        }
    }]
});

module.exports = mongoose.model("Warn", warnSchema);