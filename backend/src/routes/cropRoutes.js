const express = require("express");
const cropController = require("../controllers/cropController");
const { protect } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");
const { validate } = require("../middleware/validateMiddleware");
const { uploadCropImages } = require("../middleware/uploadMiddleware");
const {
  createCropSchema,
  updateCropSchema,
} = require("../validators/farmerValidators");

const router = express.Router();

// Public marketplace endpoint returns only Approved listings
router.get("/marketplace", cropController.getApprovedMarketplaceCrops);

router.use(protect);

router.post(
  "/",
  authorizeRoles("farmer"),
  uploadCropImages,
  validate(createCropSchema),
  cropController.createCropListing
);

router.get(
  "/my-listings",
  authorizeRoles("farmer"),
  cropController.getMyCropListings
);

router.get("/:id", cropController.getCropById);

router.put(
  "/:id",
  authorizeRoles("farmer"),
  uploadCropImages,
  validate(updateCropSchema),
  cropController.updateCropListing
);

router.delete("/:id", authorizeRoles("farmer"), cropController.deleteCropListing);

module.exports = router;
