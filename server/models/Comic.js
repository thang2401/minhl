const mongoose = require("mongoose");

const comicSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: String,
  // Đã đổi từ ipfsHash sang coverCID để khớp với logic controller
  coverCID: { type: String, required: true },
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  author: String, // Thêm trường tác giả
  tags: [String], // Thêm trường tags
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("Comic", comicSchema);
