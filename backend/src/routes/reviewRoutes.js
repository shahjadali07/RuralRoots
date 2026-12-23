const express = require("express");
const {
  createReview,
  getFarmReviews,
  getMyReviews,
  getFarmerReviews,
  updateReview,
  deleteReview,
  replyToReview,
} = require("../controllers/reviewController");
const { protect } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");

const router = express.Router();

router.get("/farm/:farmId", getFarmReviews);

router.use(protect);

router.post("/", authorizeRoles("tourist"), createReview);
router.get("/my-reviews", authorizeRoles("tourist"), getMyReviews);
router.get("/farmer", authorizeRoles("farmer"), getFarmerReviews);
router.put("/:id", authorizeRoles("tourist"), updateReview);
router.delete("/:id", authorizeRoles("tourist"), deleteReview);
router.patch("/:id/reply", authorizeRoles("farmer"), replyToReview);

module.exports = router;
