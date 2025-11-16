const mongoose = require("mongoose");
const bcrypt = require("bcrypt");

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  email: { type: String, required: true, unique: true },
  // CHỈNH SỬA: Thêm select: false vào trường password
  password: {
    type: String,
    required: true,
    select: false, // <-- Mongoose sẽ ẩn trường này trừ khi được yêu cầu rõ ràng
  },
  // TRƯỜNG ROLE: Giữ nguyên
  role: { type: String, enum: ["user", "admin"], default: "user" },
});

// Hash password before save
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

// Logic so sánh mật khẩu: Cần phải dùng .select('+password') khi gọi hàm này
userSchema.methods.comparePassword = async function (password) {
  return await bcrypt.compare(password, this.password);
};

module.exports = mongoose.model("User", userSchema);
