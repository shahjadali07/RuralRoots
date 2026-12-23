const express = require("express");
const {
  getTouristDashboard,
  createTouristReview,
  deleteTouristReview,
  getFarmerDashboard,
} = require("../controllers/dashboardController");
const { protect } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");

const router = express.Router();

router.use(protect);

router.get("/tourist", authorizeRoles("tourist"), getTouristDashboard);
router.post(
  "/tourist/reviews",
  authorizeRoles("tourist"),
  createTouristReview
);
router.delete(
  "/tourist/reviews/:reviewId",
  authorizeRoles("tourist"),
  deleteTouristReview
);

router.get("/farmer", authorizeRoles("farmer"), getFarmerDashboard);

module.exports = router;
