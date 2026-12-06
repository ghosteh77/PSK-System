
const mongoose = require("mongoose");

const bountySchema = new mongoose.Schema({
  robloxId: String,
  username: String,
  displayName: String,
  reward: Number,

  addedBy: String,

  trackingMessageId: {
    type: String,
    default: null
  },

  trackingChannelId: {
    type: String,
    default: null
  },

  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model("Bounty", bountySchema);
