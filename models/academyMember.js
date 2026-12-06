const mongoose = require("mongoose");

const academyMemberSchema = new mongoose.Schema({
    discordId: { type: String, required: true, unique: true },
    robloxId: { type: String, required: true },
    robloxUsername: { type: String, required: true },
    addedBy: { type: String, default: "Unknown" },
    joinedAt: { type: Date, default: Date.now }
});

module.exports =
    mongoose.models.AcademyMember ||
    mongoose.model("AcademyMember", academyMemberSchema);