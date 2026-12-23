const express = require("express");
const {
  createOrUpsertAvailability,
  getFarmAvailability,
  updateAvailability,
  deleteAvailability,
} = require("../controllers/availabilityController");
const { protect } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");
const { validate } = require("../middleware/validateMiddleware");
const {
  upsertAvailabilitySchema,
  updateAvailabilitySchema,
} = require("../validators/bookingValidators");

const router = express.Router();

router.get("/:farmId", getFarmAvailability);

router.post(
  "/",
  protect,
  authorizeRoles("farmer"),
  validate(upsertAvailabilitySchema),
  createOrUpsertAvailability
);

router.put(
  "/:id",
  protect,
  authorizeRoles("farmer"),
  validate(updateAvailabilitySchema),
  updateAvailability
);

router.delete("/:id", protect, authorizeRoles("farmer"), deleteAvailability);

module.exports = router;
