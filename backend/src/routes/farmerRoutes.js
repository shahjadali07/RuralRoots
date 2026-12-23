const express = require("express");
const farmerProfileController = require("../controllers/farmerProfileController");
const { protect } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");
const { validate } = require("../middleware/validateMiddleware");
const {
  uploadSingleProfileImage,
  uploadFarmerDocuments,
} = require("../middleware/uploadMiddleware");
const { farmerProfileSchema } = require("../validators/farmerValidators");

const router = express.Router();

router.use(protect, authorizeRoles("farmer"));

router.post(
  "/profile",
  uploadSingleProfileImage,
  validate(farmerProfileSchema),
  farmerProfileController.createFarmerProfile
);
router.get("/profile", farmerProfileController.getFarmerProfile);
router.put(
  "/profile",
  uploadSingleProfileImage,
  validate(farmerProfileSchema),
  farmerProfileController.updateFarmerProfile
);
router.post(
  "/documents",
  uploadFarmerDocuments,
  farmerProfileController.uploadIdentityDocuments
);
router.get("/documents/:docId", farmerProfileController.getOwnIdentityDocument);

module.exports = router;
