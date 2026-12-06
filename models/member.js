const mongoose = require("mongoose");

const memberSchema = new mongoose.Schema({
  discordId: {
    type: String,
    required: true,
    unique: true
  },

  serviceNumber: {
    type: String,
    required: true
  },

  robloxId: {
    type: String,
    required: true
  },

  robloxUsername: {
    type: String,
    required: true
  },

  robloxDisplayName: {
    type: String,
    required: true
  },

  avatarUrl: {
    type: String,
    default: null
  },

  cp: {
    type: Number,
    default: 0
  },

  weeklyCp: {
    type: Number,
    default: 0
  },

  monthlyCp: {
    type: Number,
    default: 0
  },

  allTimeCp: {
    type: Number,
    default: 0
  },

  addedBy: {
    type: String,
    default: "Unknown"
  },

  joinedAt: {
  type: Date,
  default: Date.now
}
});

module.exports = mongoose.model("Member", memberSchema);