// /backend/src/config/blockchain.js

// Lấy từ file .env
const PRIVATE_KEY = process.env.WALLET_PRIVATE_KEY;
const RPC_URL = process.env.ETHEREUM_RPC_URL; // RPC endpoint của mạng (ví dụ: Sepolia)

// Địa chỉ của Contract sau khi triển khai
const COMIC_CONTRACT_ADDRESS = "0x13381CD31047efA20D9d4B6ef9DB1a7F5eb97300";

// ABI (Application Binary Interface) - Chỉ cần các hàm mà Backend gọi (createComic, addChapter)
const COMIC_CONTRACT_ABI = [
  "function createComic(string memory title, address realOwner, string memory coverCID, uint256 price) returns (uint256)",
  "function addChapter(uint256 comicId, uint256 chapterOrder, string memory chapterTitle, string[] memory pageCIDs)",
  // FIX: THÊM HÀM VIEW (Được tạo tự động từ 'uint256 public comicCounter')
  "function comicCounter() view returns (uint256)", // Khuyến nghị: Thêm hàm view để lấy địa chỉ admin (để kiểm tra)
  "function admin() view returns (address)",
];

module.exports = {
  PRIVATE_KEY,
  RPC_URL,
  COMIC_CONTRACT_ADDRESS,
  COMIC_CONTRACT_ABI,
};
