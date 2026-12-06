const mongoose = require("mongoose");

const applicationSettingsSchema = new mongoose.Schema({
  status: {
    type: String,
    enum: ["open", "closed"],
    default: "closed"
  },
  announcementChannelId: {
    type: String,
    default: null
  },
  announcementMessageId: {
    type: String,
    default: null
  }
});

module.exports = mongoose.model(
  "ApplicationSettings",
  applicationSettingsSchema
);