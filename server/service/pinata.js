// /service/pinata.js
const axios = require("axios");
const FormData = require("form-data");
const fs = require("fs");
const path = require("path"); // <--- THÊM DÒNG NÀY

const PINATA_API_KEY = process.env.PINATA_API_KEY;
const PINATA_SECRET_API_KEY = process.env.PINATA_SECRET_API_KEY;

/**
 * Upload file từ đường dẫn local lên Pinata.
 * @param {string} filePath - Đường dẫn tuyệt đối hoặc tương đối của file multer đã lưu.
 * @returns {Promise<{IpfsHash: string, PinSize: number, Timestamp: string}>} - Trả về CID (IpfsHash)
 */
async function uploadFileToPinata(filePath) {
  const url = "https://api.pinata.cloud/pinning/pinFileToIPFS";
  const data = new FormData();

  // Tạo luồng đọc từ file local
  data.append("file", fs.createReadStream(filePath));

  try {
    const res = await axios.post(url, data, {
      maxBodyLength: Infinity,
      headers: {
        ...data.getHeaders(),
        pinata_api_key: PINATA_API_KEY,
        pinata_secret_api_key: PINATA_SECRET_API_KEY,
      },
      timeout: 120000, // 2 phút timeout cho file lớn
    });

    // Ghi log để theo dõi
    // path.basename(filePath) giờ đây sẽ hoạt động
    console.log(
      `✅ File ${path.basename(filePath)} pinned. CID: ${res.data.IpfsHash}`
    );

    return res.data; // { IpfsHash, PinSize, Timestamp }
  } catch (err) {
    console.error("❌ Pinata upload error:", err.response?.data || err.message);
    // Ném lỗi để controller xử lý xóa file tạm thời
    throw new Error("Pinata upload failed.");
  }
}

module.exports = { uploadFileToPinata };
