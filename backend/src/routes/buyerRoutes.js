const express = require("express");
const buyerController = require("../controllers/buyerController");
const { protect } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");
const { validate } = require("../middleware/validateMiddleware");
const { uploadSingleProfileImage } = require("../middleware/uploadMiddleware");
const {
  updateBuyerProfileSchema,
  updateBuyerPreferencesSchema,
} = require("../validators/buyerValidators");

const router = express.Router();

router.use(protect, authorizeRoles("tourist"));

router.get("/profile", buyerController.getBuyerProfile);
router.put(
  "/profile",
  uploadSingleProfileImage,
  validate(updateBuyerProfileSchema),
  buyerController.updateBuyerProfile
);

router.get("/dashboard", buyerController.getBuyerDashboard);
router.get("/activity", buyerController.getBuyerActivity);
router.get("/favourites", buyerController.getBuyerFavourites);
router.put(
  "/preferences",
  validate(updateBuyerPreferencesSchema),
  buyerController.updateBuyerPreferences
);

module.exports = router;
