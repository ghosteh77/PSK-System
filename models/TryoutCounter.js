const mongoose = require("mongoose");

const tryoutCounterSchema = new mongoose.Schema({
    _id: { type: String, required: true },
    sequence: { type: Number, default: 108 }
});

module.exports = mongoose.model("TryoutCounter", tryoutCounterSchema);
