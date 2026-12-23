const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");
const ApiError = require("../utils/ApiError");

const UPLOADS_DIR = path.resolve(__dirname, "../../uploads");
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const PRIVATE_DOCS_DIR = path.resolve(__dirname, "../../private_docs");
if (!fs.existsSync(PRIVATE_DOCS_DIR)) {
  fs.mkdirSync(PRIVATE_DOCS_DIR, { recursive: true });
}

const ALLOWED_DOC_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "application/pdf",
]);

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const storage = multer.diskStorage({
  destination(_req, _file, cb) {
    cb(null, UPLOADS_DIR);
  },
  filename(_req, file, cb) {
    const ext = path.extname(file.originalname || "").toLowerCase() || ".jpg";
    const allowedExts =
      file.fieldname === "businessDocuments"
        ? [".jpg", ".jpeg", ".png", ".webp", ".pdf"]
        : [".jpg", ".jpeg", ".png", ".webp"];
    const safeExt = allowedExts.includes(ext) ? ext : ".jpg";
    const unique = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${safeExt}`;
    cb(null, unique);
  },
});

function fileFilter(_req, file, cb) {
  if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
    return cb(
      new ApiError(
        400,
        "Invalid image type. Only JPEG, PNG, and WebP images are allowed."
      )
    );
  }
  return cb(null, true);
}

const uploader = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 6,
  },
});

function handleMulterUpload(middleware) {
  return (req, res, next) => {
    middleware(req, res, (err) => {
      if (!err) return next();
      if (err instanceof ApiError) return next(err);
      if (err.code === "LIMIT_FILE_SIZE") {
        return next(
          new ApiError(400, "Each uploaded image must be 5 MB or smaller.")
        );
      }
      if (err.code === "LIMIT_FILE_COUNT") {
        return next(
          new ApiError(400, "You can upload a maximum of 6 images at once.")
        );
      }
      return next(new ApiError(400, err.message || "Image upload failed."));
    });
  };
}

const docStorage = multer.diskStorage({
  destination(_req, _file, cb) {
    cb(null, PRIVATE_DOCS_DIR);
  },
  filename(_req, file, cb) {
    const ext = path.extname(file.originalname || "").toLowerCase() || ".pdf";
    const safeExt = [".jpg", ".jpeg", ".png", ".webp", ".pdf"].includes(ext)
      ? ext
      : ".pdf";
    const unique = `doc-${Date.now()}-${crypto.randomBytes(6).toString("hex")}${safeExt}`;
    cb(null, unique);
  },
});

function docFilter(_req, file, cb) {
  if (!ALLOWED_DOC_MIME_TYPES.has(file.mimetype)) {
    return cb(
      new ApiError(
        400,
        "Invalid document type. Only PDF, JPEG, PNG, and WebP files are allowed."
      )
    );
  }
  return cb(null, true);
}

const docUploader = multer({
  storage: docStorage,
  fileFilter: docFilter,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 4,
  },
});

const artisanUploader = multer({
  storage,
  fileFilter(_req, file, cb) {
    if (file.fieldname === "businessDocuments") {
      return docFilter(_req, file, cb);
    }
    return fileFilter(_req, file, cb);
  },
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 23,
  },
});

module.exports = {
  UPLOADS_DIR,
  PRIVATE_DOCS_DIR,
  uploadSingleProfileImage: handleMulterUpload(uploader.single("profileImage")),
  uploadFarmImages: handleMulterUpload(uploader.array("farmImages", 6)),
  uploadCropImages: handleMulterUpload(uploader.array("images", 6)),
  uploadProductImages: handleMulterUpload(uploader.array("images", 6)),
  uploadStayImages: handleMulterUpload(uploader.array("images", 6)),
  uploadArtisanBusinessMedia: handleMulterUpload(
    artisanUploader.fields([
      { name: "businessLogo", maxCount: 1 },
      { name: "workshopImages", maxCount: 6 },
      { name: "productImages", maxCount: 6 },
      { name: "processImages", maxCount: 6 },
      { name: "businessDocuments", maxCount: 4 },
    ])
  ),
  uploadFarmerDocuments: handleMulterUpload(docUploader.array("documents", 4)),
};
