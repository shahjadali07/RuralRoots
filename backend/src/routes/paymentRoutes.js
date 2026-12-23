const express = require("express");
const {
  createPaymentHandler,
  processPaymentHandler,
  getMyPaymentsHandler,
  getFarmerEarningsHandler,
  getPaymentByIdHandler,
  refundPaymentHandler,
  requestRefundHandler,
  decideRefundHandler,
  getAdminAllPaymentsHandler,
  downloadReceiptHandler,
} = require("../controllers/paymentController");
const { protect } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");

const router = express.Router();

router.use(protect);

router.post("/create", authorizeRoles("tourist"), createPaymentHandler);
router.post(
  "/:paymentId/process",
  authorizeRoles("tourist"),
  processPaymentHandler
);
router.get("/my-payments", authorizeRoles("tourist"), getMyPaymentsHandler);
router.get(
  "/farmer-earnings",
  authorizeRoles("farmer"),
  getFarmerEarningsHandler
);
router.get(
  "/admin/all",
  authorizeRoles("admin"),
  getAdminAllPaymentsHandler
);
router.get("/:paymentId", getPaymentByIdHandler);
router.get(
  "/:paymentId/receipt",
  authorizeRoles("tourist"),
  downloadReceiptHandler
);
router.post(
  "/:paymentId/refund",
  authorizeRoles("tourist"),
  refundPaymentHandler
);
router.post(
  "/:paymentId/request-refund",
  authorizeRoles("tourist"),
  requestRefundHandler
);
router.patch(
  "/:paymentId/refund-decision",
  authorizeRoles("admin"),
  decideRefundHandler
);

module.exports = router;
