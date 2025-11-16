const express = require("express");
const router = express.Router();
const comicsController = require("../controllers/comicsController");
const { protect, authorize } = require("../middlewares/authMiddleware"); // <-- THÊM
const multer = require("multer");
const upload = multer({ dest: "uploads/" });

// Create comic with cover upload (field 'cover') - CHỈ ADMIN
router.post(
  "/",
  protect,
  authorize("admin"), // <-- BẢO VỆ: CHỈ ADMIN
  upload.fields([{ name: "cover", maxCount: 1 }]),
  comicsController.createComic
);

// Add chapter with multiple pages (field 'pages') - CHỈ ADMIN
router.post(
  "/chapter",
  protect,
  authorize("admin"), // <-- BẢO VỆ: CHỈ ADMIN
  upload.fields([{ name: "pages", maxCount: 50 }]),
  comicsController.addChapter
);

// List & get - BẢO VỆ: CHỈ NGƯỜI DÙNG ĐĂNG NHẬP
router.get("/", protect, comicsController.listComics); // <-- THÊM protect
router.get("/:id", comicsController.getComic); // <-- THÊM protect
router.put("/:id", protect, authorize("admin"), comicsController.updateComic);
router.delete(
  "/:id",
  protect,
  authorize("admin"),
  comicsController.deleteComic
);

module.exports = router;
