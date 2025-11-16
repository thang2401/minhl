const mongoose = require("mongoose");

const ChapterSchema = new mongoose.Schema({
  comic: { type: mongoose.Schema.Types.ObjectId, ref: "Comic", required: true },
  title: String,
  order: Number,
  pages: [
    {
      cid: String,
      fileName: String,
    },
  ],
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("Chapter", ChapterSchema);
