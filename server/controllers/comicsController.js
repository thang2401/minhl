const path = require("path");
const fs = require("fs");
// ⭐ THÊM: Import ethers để xác thực chữ ký
const { ethers } = require("ethers");

// ⭐ GIẢ ĐỊNH: Các modules này tồn tại
const Comic = require("../models/Comic");
const Chapter = require("../models/Chapter");
const { uploadFileToPinata } = require("../service/pinata");
const { createComicOnChain } = require("../service/blockchainService");

// Hàm tiện ích tích hợp: upload lên Pinata & xóa file local (Giữ nguyên)
async function uploadLocalFileToPinata(localPath) {
  let cid = null;
  try {
    const res = await uploadFileToPinata(localPath);
    cid = res.IpfsHash;
  } catch (err) {
    throw err;
  } finally {
    try {
      if (fs.existsSync(localPath)) {
        fs.unlinkSync(localPath); // Luôn xóa file tạm
      }
    } catch (e) {
      console.warn("Could not remove local file:", localPath, e.message);
    }
  }
  return cid;
}

exports.createComic = async (req, res) => {
  let coverCID = null; // Khai báo ngoài try/catch để dọn dẹp

  try {
    // ⭐ THÊM: Nhận signature và messageToSign từ client
    const {
      title,
      description,
      author,
      tags,
      walletAddress,
      signature,
      messageToSign,
    } = req.body;
    const uploadedBy = req.user._id;
    const coverFile = req.files?.cover?.[0];

    if (!coverFile) {
      return res.status(400).json({ message: "Cover image is required." });
    }

    // ------------------------------------------------------------------
    // ⭐ BƯỚC 1: XÁC THỰC CHỮ KÝ METAMASK
    // ------------------------------------------------------------------
    if (!walletAddress || !signature || !messageToSign) {
      return res.status(400).json({
        message:
          "Missing wallet address, signature, or message to sign for verification.",
      });
    }

    let recoveredAddress;
    try {
      // Khôi phục địa chỉ từ chữ ký
      recoveredAddress = ethers.verifyMessage(messageToSign, signature);
    } catch (e) {
      // Xảy ra lỗi nếu chữ ký không hợp lệ (ví dụ: bị thay đổi, hoặc định dạng sai)
      console.error("Lỗi khôi phục địa chỉ từ chữ ký:", e);
      return res.status(401).json({
        message:
          "Invalid signature provided. Failed to recover wallet address.",
      });
    }

    // So sánh địa chỉ khôi phục được với địa chỉ ví đã gửi lên
    if (recoveredAddress.toLowerCase() !== walletAddress.toLowerCase()) {
      console.warn(
        `Địa chỉ ví không khớp! Gửi lên: ${walletAddress}, Khôi phục: ${recoveredAddress}`
      );
      return res.status(401).json({
        message:
          "Signature verification failed: Wallet address mismatch. You must sign with the provided wallet.",
      });
    }

    console.log(
      `✅ Chữ ký được xác thực thành công. Địa chỉ ví: ${walletAddress}`
    );
    // ------------------------------------------------------------------

    // BƯỚC 2: Upload lên Pinata
    coverCID = await uploadLocalFileToPinata(coverFile.path);

    // BƯỚC 3: GHI CID VÀ METADATA LÊN SMART CONTRACT
    const priceInEther = "0.05";
    const comicChainId = await createComicOnChain(
      title,
      coverCID,
      walletAddress,
      priceInEther
    );

    // BƯỚC 4: Lưu vào MongoDB
    const comic = new Comic({
      title,
      description,
      author: author || req.user.username,
      tags: tags ? tags.split(",") : [],
      coverCID,
      uploadedBy,
      comicChainId: comicChainId,
    });
    await comic.save();
    res.status(201).json(comic);
  } catch (err) {
    console.error("Lỗi tạo truyện/Blockchain:", err);

    // ⭐ DỌN DẸP: Nếu bìa đã upload thành công lên Pinata nhưng bị lỗi Blockchain,
    // bạn nên hủy pin (unpin) file IPFS (cần triển khai logic unpin trong service Pinata)
    /*
    if (coverCID) {
        // Ví dụ: unpinFileFromPinata(coverCID);
    }
    */

    res.status(500).json({
      message: "Cannot create comic (Blockchain/Pinata error)",
      error: err.message,
    });
  }
};
exports.addChapter = async (req, res) => {
  // LƯU Ý: Vì route này đã được bảo vệ bằng authorize('admin'), chỉ admin mới chạy được.
  try {
    const { comicId, title, order } = req.body;
    const comic = await Comic.findById(comicId); // Kiểm tra tồn tại truyện

    if (!comic) {
      return res.status(404).json({ message: "Comic not found." });
    }

    const pages = [];
    const pageFiles = req.files?.pages;

    if (!pageFiles || pageFiles.length === 0) {
      return res
        .status(400)
        .json({ message: "At least one page is required for a chapter." });
    }

    const pageCIDs = []; // BƯỚC 1: Upload từng trang lên Pinata và thu thập CIDs

    for (const f of pageFiles) {
      const cid = await uploadLocalFileToPinata(f.path);
      pages.push({ cid, fileName: f.originalname });
      pageCIDs.push(cid); // Thu thập mảng CID để gửi lên Contract
    }

    // BƯỚC 2: GHI CIDs của các trang lên Smart Contract
    if (comic.comicChainId) {
      await addChapterOnChain(comic.comicChainId, order, title, pageCIDs);
    } // BƯỚC 3: Lưu Chapter vào MongoDB
    // ----------------------------------------------------

    const chapter = new Chapter({ comic: comicId, title, order, pages });
    await chapter.save();
    res.status(201).json(chapter);
  } catch (err) {
    console.error("Lỗi thêm chương/Blockchain:", err);
    req.files?.pages?.forEach((f) => {
      if (fs.existsSync(f.path)) fs.unlinkSync(f.path);
    });
    res.status(500).json({
      message: "Cannot add chapter (Blockchain/Pinata error)",
      error: err.message,
    });
  }
};

// =========================================================
//           CHỨC NĂNG SỬA VÀ XÓA (ADMIN-ONLY)
// =========================================================

exports.updateComic = async (req, res) => {
  const { id } = req.params;
  const { title, description, author, tags } = req.body; // tags có thể là string hoặc array

  try {
    // 1. Kiểm tra tồn tại truyện
    const comic = await Comic.findById(id);
    if (!comic) {
      return res.status(404).json({ message: "Comic not found." });
    }

    // 2. Xử lý Tags an toàn
    let processedTags = undefined;

    if (tags !== undefined && tags !== null) {
      if (typeof tags === "string") {
        // Nếu là chuỗi (như mong đợi từ form input)
        processedTags = tags.split(",").map((tag) => tag.trim());
      } else if (Array.isArray(tags)) {
        // Nếu đã là mảng (ít xảy ra, nhưng an toàn hơn)
        processedTags = tags;
      } else {
        // Nếu là một kiểu dữ liệu không mong muốn khác
        processedTags = undefined;
      }
    }

    // TẠO ĐỐI TƯỢNG CẬP NHẬT
    const updateFields = {
      title,
      description,
      author,
      // Dùng processedTags
      tags: processedTags,
    };

    // Lọc bỏ các trường undefined
    Object.keys(updateFields).forEach((key) => {
      if (updateFields[key] === undefined) {
        delete updateFields[key];
      }
    }); // 3. Cập nhật thông tin

    const updatedComic = await Comic.findByIdAndUpdate(id, updateFields, {
      new: true,
      runValidators: true,
    });

    if (!updatedComic) {
      return res
        .status(404)
        .json({ message: "Update failed or comic not found." });
    }

    res.json(updatedComic);
  } catch (err) {
    console.error("Mongoose Validation/Update Error:", err);
    const status = err.status || 500;
    res.status(status).json({ message: err.message || "Cannot update comic." });
  }
};

exports.deleteComic = async (req, res) => {
  const { id } = req.params;

  try {
    // 1. Kiểm tra tồn tại (vì đã là Admin, không cần checkOwnership)
    const comic = await Comic.findById(id);
    if (!comic) {
      return res.status(404).json({ message: "Comic not found." });
    } // 3. Xóa Chapter và Comic khỏi DB

    // BƯỚC XÓA BLOCKCHAIN: Cần triển khai hàm xóa/unpublish trên Smart Contract nếu có.
    /*
    if (comic.comicChainId) {
        await unpublishComicOnChain(comic.comicChainId);
    }
    */

    // BƯỚC XÓA IPFS: Cần triển khai hàm unpin/delete trên service Pinata
    // ...

    await Chapter.deleteMany({ comic: id });
    await Comic.findByIdAndDelete(id);

    res.status(200).json({
      message: `Truyện "${comic.title}" đã được Admin xóa thành công.`,
    });
  } catch (err) {
    const status = err.status || 500;
    res.status(status).json({ message: err.message || "Cannot delete comic." });
  }
};

// --- Logic GET/LIST (Đã có sẵn, không cần chỉnh sửa nhiều) ---

exports.listComics = async (req, res) => {
  try {
    const comics = await Comic.find()
      .sort({ createdAt: -1 })
      .limit(50)
      .select("-description");
    res.json(comics);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getComic = async (req, res) => {
  try {
    const comic = await Comic.findById(req.params.id).populate(
      "uploadedBy",
      "username"
    );
    if (!comic) return res.status(404).json({ message: "Comic not found." });

    const chapters = await Chapter.find({ comic: comic._id }).sort({
      order: 1,
    });

    res.json({ comic, chapters });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
