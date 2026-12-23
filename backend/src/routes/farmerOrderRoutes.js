const express = require("express");
const {
  getFarmerOrders,
  getFarmerOrderById,
  updateFarmerOrderStatus,
} = require("../controllers/farmerOrderController");
const { protect } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");
const { validate } = require("../middleware/validateMiddleware");
const { updateOrderStatusSchema } = require("../validators/orderValidators");

const router = express.Router();

router.use(protect, authorizeRoles("farmer"));

router.get("/", getFarmerOrders);
router.get("/:orderId", getFarmerOrderById);
router.patch(
  "/:orderId/status",
  validate(updateOrderStatusSchema),
  updateFarmerOrderStatus
);

module.exports = router;
