const express = require("express");
const {
  createOrder,
  getMyOrders,
  getOrderById,
  cancelOrder,
  getOrderTracking,
} = require("../controllers/orderController");
const { protect } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");
const { validate } = require("../middleware/validateMiddleware");
const { createOrderSchema } = require("../validators/orderValidators");

const router = express.Router();

router.use(protect);

router.post(
  "/",
  authorizeRoles("tourist"),
  validate(createOrderSchema),
  createOrder
);
router.get("/", authorizeRoles("tourist"), getMyOrders);
router.get("/:orderId/tracking", getOrderTracking);
router.get("/:orderId", authorizeRoles("tourist", "admin"), getOrderById);
router.patch("/:orderId/cancel", authorizeRoles("tourist"), cancelOrder);

module.exports = router;
