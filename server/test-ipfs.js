// test-ipfs.js
const { create } = require("ipfs-http-client");
require("dotenv").config();

// Lấy thông tin từ file .env
const projectId = process.env.IPFS_PROJECT_ID;
const projectSecret = process.env.IPFS_PROJECT_SECRET;

// Tạo chuỗi xác thực
const auth =
  "Basic " + Buffer.from(`${projectId}:${projectSecret}`).toString("base64");

// Tạo client kết nối IPFS thông qua Infura
const client = create({
  host: "ipfs.infura.io",
  port: 5001,
  protocol: "https",
  headers: {
    authorization: auth,
  },
});

// Hàm test upload lên IPFS
async function test() {
  try {
    console.log("⏳ Đang upload dữ liệu lên IPFS...");
    const { path } = await client.add("Hello IPFS from Node.js via Infura!");
    console.log("✅ Upload thành công!");
    console.log("🔗 IPFS CID:", path);
    console.log(`🌍 Truy cập: https://ipfs.io/ipfs/${path}`);
  } catch (error) {
    console.error("❌ Lỗi kết nối IPFS:", error);
  }
}

test();
