const mongoose = require("mongoose");

const trainingSchema = new mongoose.Schema({
  active: {
    type: Boolean,
    default: false
  },

  host: {
    type: String,
    default: null
  },

  serverCode: {
    type: String,
    default: null
  },

  description: {
    type: String,
    default: null
  },

  rules: {
    type: String,
    default: null
  },

  scheduledDate: {
    type: String,
    default: null
  },

  pingRole: {
    type: String,
    default: null
  },

  maxParticipants: {
    type: Number,
    default: 20
  },

  participants: {
    type: [String],
    default: []
  },

  messageId: {
    type: String,
    default: null
  },
guildId: {
  type: String,
  default: null
},
  channelId: {
    type: String,
    default: null
  }
});

module.exports = mongoose.model("Training", trainingSchema);