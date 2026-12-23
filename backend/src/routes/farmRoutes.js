const express = require("express");
const farmController = require("../controllers/farmController");
const stayController = require("../controllers/stayController");
const { protect, optionalProtect } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");
const { validate } = require("../middleware/validateMiddleware");
const { uploadFarmImages } = require("../middleware/uploadMiddleware");
const {
  createFarmSchema,
  updateFarmSchema,
  farmReviewSchema,
  farmContactSchema,
} = require("../validators/farmerValidators");

const router = express.Router();

// Public buyer exploration & search endpoints
router.get("/", farmController.getPublicFarms);
router.get("/search", farmController.searchFarms);
router.get("/filters", farmController.getFarmFilters);
router.get("/categories", farmController.getFarmCategories);

// Protected farmer routes (must come before /:id)
router.get(
  "/my-farms",
  protect,
  authorizeRoles("farmer"),
  farmController.getMyFarms
);

router.post(
  "/",
  protect,
  authorizeRoles("farmer"),
  uploadFarmImages,
  validate(createFarmSchema),
  farmController.createFarm
);

// Individual Farm Profile endpoints
router.get("/:id", optionalProtect, farmController.getFarmById);
router.get("/:id/products", optionalProtect, farmController.getFarmProducts);
router.get("/:farmId/stays", stayController.getPublicStaysByFarm);
router.get("/:id/reviews", optionalProtect, farmController.getFarmReviews);
router.post(
  "/:id/reviews",
  protect,
  validate(farmReviewSchema),
  farmController.createFarmReview
);
router.post("/:id/favourite", protect, farmController.addFavouriteFarm);
router.delete("/:id/favourite", protect, farmController.removeFavouriteFarm);
router.post(
  "/:id/contact",
  protect,
  validate(farmContactSchema),
  farmController.contactFarmer
);

router.put(
  "/:id",
  protect,
  authorizeRoles("farmer"),
  uploadFarmImages,
  validate(updateFarmSchema),
  farmController.updateFarm
);

router.delete(
  "/:id",
  protect,
  authorizeRoles("farmer"),
  farmController.deleteFarm
);

module.exports = router;
