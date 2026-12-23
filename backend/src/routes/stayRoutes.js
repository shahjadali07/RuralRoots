const express = require("express");
const stayController = require("../controllers/stayController");
const { protect, optionalProtect } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");
const { validate } = require("../middleware/validateMiddleware");
const { uploadStayImages } = require("../middleware/uploadMiddleware");
const {
  createStaySchema,
  updateStaySchema,
  toggleStayAvailabilitySchema,
} = require("../validators/stayValidators");

const router = express.Router();

router.get(
  "/my-stays",
  protect,
  authorizeRoles("farmer"),
  stayController.getMyStays
);

router.post(
  "/",
  protect,
  authorizeRoles("farmer"),
  uploadStayImages,
  validate(createStaySchema),
  stayController.createStay
);

router.get("/:id", optionalProtect, stayController.getStayById);

router.put(
  "/:id",
  protect,
  authorizeRoles("farmer"),
  uploadStayImages,
  validate(updateStaySchema),
  stayController.updateStay
);

router.patch(
  "/:id/availability",
  protect,
  authorizeRoles("farmer"),
  validate(toggleStayAvailabilitySchema),
  stayController.toggleStayAvailability
);

router.delete(
  "/:id",
  protect,
  authorizeRoles("farmer"),
  stayController.deleteStay
);

module.exports = router;
