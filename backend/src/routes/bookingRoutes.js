const express = require("express");
const {
  createBooking,
  getMyBookings,
  getFarmerBookings,
  getBookingById,
  updateBookingStatus,
  cancelCustomerBooking,
} = require("../controllers/bookingController");
const {
  getCancellationQuoteHandler,
  requestTouristCancellationHandler,
  requestFarmerCancellationHandler,
  quoteBookingModificationHandler,
  requestBookingModificationHandler,
  decideBookingModificationHandler,
  getCancellationHistoryHandler,
} = require("../controllers/lifecycleController");
const { protect } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");
const { validate } = require("../middleware/validateMiddleware");
const {
  createBookingSchema,
  updateBookingStatusSchema,
  cancelBookingSchema,
} = require("../validators/bookingValidators");

const router = express.Router();

router.use(protect);

router.post(
  "/",
  authorizeRoles("tourist"),
  validate(createBookingSchema),
  createBooking
);

router.get("/my-bookings", authorizeRoles("tourist"), getMyBookings);
router.get("/farmer", authorizeRoles("farmer"), getFarmerBookings);
router.get(
  "/cancellations/history",
  authorizeRoles("tourist", "farmer", "admin"),
  getCancellationHistoryHandler
);
router.get("/:id", getBookingById);
router.get(
  "/:id/cancellation-quote",
  authorizeRoles("tourist", "farmer"),
  getCancellationQuoteHandler
);
router.post(
  "/:id/request-cancellation",
  authorizeRoles("tourist"),
  requestTouristCancellationHandler
);
router.post(
  "/:id/farmer-cancellation",
  authorizeRoles("farmer"),
  requestFarmerCancellationHandler
);
router.post(
  "/:id/modification-quote",
  authorizeRoles("tourist"),
  quoteBookingModificationHandler
);
router.post(
  "/:id/request-modification",
  authorizeRoles("tourist"),
  requestBookingModificationHandler
);
router.patch(
  "/:id/modification-decision",
  authorizeRoles("farmer", "admin"),
  decideBookingModificationHandler
);

router.patch(
  "/:id/status",
  authorizeRoles("farmer"),
  validate(updateBookingStatusSchema),
  updateBookingStatus
);

router.patch(
  "/:id/cancel",
  authorizeRoles("tourist"),
  validate(cancelBookingSchema),
  cancelCustomerBooking
);

module.exports = router;
