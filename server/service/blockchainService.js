// /backend/src/service/blockchainService.js

const { ethers } = require("ethers");
const {
  PRIVATE_KEY,
  RPC_URL,
  COMIC_CONTRACT_ADDRESS,
  COMIC_CONTRACT_ABI,
} = require("../config/blockchain");

// Khởi tạo Provider và Signer
const provider = new ethers.JsonRpcProvider(RPC_URL);
const wallet = new ethers.Wallet(PRIVATE_KEY, provider);
const comicContract = new ethers.Contract(
  COMIC_CONTRACT_ADDRESS,
  COMIC_CONTRACT_ABI,
  wallet // Sử dụng wallet để ký giao dịch
);

/**
 * Ghi metadata truyện và CID bìa lên Smart Contract.
 * @returns {Promise<uint256>} - Trả về ID của truyện trên Contract
 */
async function createComicOnChain(title, coverCID, uploadedByUserId) {
  // Trong thực tế, bạn sẽ cần một mapping từ MongoDB ID/User sang địa chỉ ví ETH.
  // Ví dụ đơn giản: Sử dụng địa chỉ ví mặc định của Server
  const ownerAddress = wallet.address;
  const price = ethers.parseEther("0.01"); // Ví dụ giá là 0.01 ETH

  const tx = await comicContract.createComic(
    title,
    ownerAddress,
    coverCID,
    price
  );
  await tx.wait();

  // Lấy ID truyện mới được tạo (cần event hoặc hàm view trong Contract)
  // Giả sử Contract có hàm comicCounter
  const newComicId = await comicContract.comicCounter();
  return newComicId.toString();
}

/**
 * Ghi CID của các trang chương lên Smart Contract.
 */
async function addChapterOnChain(comicChainId, order, title, pageCIDs) {
  const tx = await comicContract.addChapter(
    comicChainId,
    order,
    title,
    pageCIDs
  );
  await tx.wait();
}

module.exports = { createComicOnChain, addChapterOnChain };
