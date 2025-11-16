// server.js
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
require("dotenv").config();

// IMPORT ROUTES
const comicsRoutes = require("./routes/comicsRoutes");
const authRoutes = require("./routes/authRoutes"); // Thêm Auth Routes

const app = express();
app.use(
  cors({
    origin: "http://localhost:3000",
    credentials: true,
  })
);

app.use(express.json());

// Routes
app.use("/api/comics", comicsRoutes);
app.use("/api/auth", authRoutes); // Thêm đường dẫn cho Auth (vd: /api/auth/signup, /api/auth/login)

// Connect MongoDB
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB connected"))
  .catch((err) => console.error("MongoDB error:", err));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log("Server running on port", PORT));

// LƯU Ý QUAN TRỌNG:
// 1. Đảm bảo thư mục 'uploads/' tồn tại ở cùng cấp độ với server.js.
// 2. File '/service/pinata.js' phải nằm trong thư mục 'service' (vd: /src/service/pinata.js)
// 3. Bạn cần cung cấp MONGO_URI, JWT_SECRET và PINATA Keys trong file .env.
