// /controllers/authController.js
const User = require("../models/User");
const jwt = require("jsonwebtoken");

// Hàm tạo token JWT
const generateToken = (user) =>
  jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "7d" });

exports.signup = async (req, res) => {
  try {
    const { username, email, password } = req.body; // Kiểm tra tồn tại email/username

    if (await User.findOne({ $or: [{ username }, { email }] })) {
      return res
        .status(409)
        .json({ error: "Username or Email already exists" });
    } // User mới đăng ký mặc định là 'user'

    const user = new User({ username, email, password });
    await user.save(); // Trả về token và thông tin user (bao gồm role, không có password)

    const userPayload = user.toObject();
    delete userPayload.password;

    res.status(201).json({ token: generateToken(user), user: userPayload });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // THÊM .select('+password') để Mongoose trả về trường password bị ẩn
    const user = await User.findOne({ email }).select("+password");

    if (!user) return res.status(404).json({ error: "User not found" });

    const isMatch = await user.comparePassword(password);
    if (!isMatch) return res.status(400).json({ error: "Invalid credentials" });

    // Trả về token và thông tin user (loại bỏ password trước khi gửi đi)
    const userPayload = user.toObject();
    // Vẫn cần loại bỏ password, vì .toObject() sẽ bao gồm nó sau khi bạn dùng .select('+password')
    delete userPayload.password;

    res.json({ token: generateToken(user), user: userPayload });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
