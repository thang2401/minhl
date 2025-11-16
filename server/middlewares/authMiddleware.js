// /middlewares/authMiddleware.js
const jwt = require("jsonwebtoken");
const User = require("../models/User");

/**
 * Middleware 1: Xác thực người dùng (Kiểm tra JWT Token)
 * Gắn req.user vào request nếu hợp lệ.
 */
exports.protect = async (req, res, next) => {
  // Lấy token từ header Authorization: Bearer <token>
  let token = req.headers.authorization?.split(" ")[1];

  if (!token)
    return res.status(401).json({ error: "Not authorized, no token" });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET); // SỬA LỖI MONGODB/MONGOOSE: // 1. Bỏ '-password' vì đã có 'select: false' trong User.js. // 2. Chỉ cần dùng select() để lấy các trường cần thiết (id, username, email, role).

    req.user = await User.findById(decoded.id).select("username email role");

    if (!req.user)
      return res.status(401).json({ error: "User not found/invalid token" });

    next(); // Chuyển sang controller tiếp theo
  } catch (err) {
    console.error("JWT Error:", err.message);
    res.status(401).json({ error: "Invalid token" });
  }
};

/**
 * Middleware 2: Phân quyền (Kiểm tra Role sau khi đã chạy protect)
 * @param {string} role - Vai trò cần thiết để truy cập (ví dụ: 'admin').
 */
exports.authorize = (role) => (req, res, next) => {
  // Giả định middleware 'protect' đã chạy và req.user đã tồn tại
  if (!req.user) {
    // Lẽ ra lỗi này đã bị bắt bởi protect
    return res.status(401).json({ error: "Authentication required" });
  } // Kiểm tra nếu vai trò của người dùng không khớp với vai trò yêu cầu

  if (req.user.role !== role) {
    // Trả về lỗi 403 Forbidden nếu không đủ quyền
    return res
      .status(403)
      .json({ error: `Access denied. ${role} privileges required.` });
  } // Nếu đủ quyền, cho phép request đi tiếp

  next();
};
