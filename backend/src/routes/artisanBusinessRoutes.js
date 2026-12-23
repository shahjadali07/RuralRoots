const express = require("express");
const artisanBusinessController = require("../controllers/artisanBusinessController");
const { protect, optionalProtect } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");
const { validate } = require("../middleware/validateMiddleware");
const { uploadArtisanBusinessMedia } = require("../middleware/uploadMiddleware");
const {
  createArtisanBusinessSchema,
  updateArtisanBusinessSchema,
  contactArtisanSchema,
} = require("../validators/artisanBusinessValidators");

const router = express.Router();

// Public marketplace listing of approved artisan businesses
router.get("/public", artisanBusinessController.getPublicArtisanBusinesses);

// Farmer / Business Owner routes
router.get(
  "/my-businesses",
  protect,
  authorizeRoles("farmer"),
  artisanBusinessController.getMyArtisanBusinesses
);

router.post(
  "/",
  protect,
  authorizeRoles("farmer"),
  uploadArtisanBusinessMedia,
  validate(createArtisanBusinessSchema),
  artisanBusinessController.createArtisanBusiness
);

router.get("/:id", optionalProtect, artisanBusinessController.getArtisanBusinessById);

router.put(
  "/:id",
  protect,
  authorizeRoles("farmer"),
  uploadArtisanBusinessMedia,
  validate(updateArtisanBusinessSchema),
  artisanBusinessController.updateArtisanBusiness
);

router.delete(
  "/:id",
  protect,
  authorizeRoles("farmer"),
  artisanBusinessController.deleteArtisanBusiness
);

router.post(
  "/:id/contact",
  protect,
  validate(contactArtisanSchema),
  artisanBusinessController.contactArtisanBusiness
);

module.exports = router;
