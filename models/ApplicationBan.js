const mongoose = require("mongoose");

const applicationBanSchema = new mongoose.Schema({
  discordId: {
    type: String,
    required: true
  },

  robloxUsername: {
    type: String,
    required: true
  },

  reason: {
    type: String,
    required: true
  },

  evidence: {
    type: String,
    default: "No evidence provided"
  },

  duration: {
    type: String,
    required: true
  },

  expiresAt: {
    type: Date,
    default: null
  },

  issuedBy: {
    type: String,
    required: true
  },

  issuedAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model("ApplicationBan", applicationBanSchema);