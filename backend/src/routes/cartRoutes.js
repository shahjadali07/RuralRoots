const express = require("express");
const {
  addToCart,
  getCart,
  updateCartItem,
  removeCartItem,
} = require("../controllers/cartController");
const { protect } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");
const { validate } = require("../middleware/validateMiddleware");
const {
  addToCartSchema,
  updateCartItemSchema,
} = require("../validators/orderValidators");

const router = express.Router();

router.use(protect, authorizeRoles("tourist"));

router.post("/", validate(addToCartSchema), addToCart);
router.get("/", getCart);
router.put("/:itemId", validate(updateCartItemSchema), updateCartItem);
router.delete("/:itemId", removeCartItem);

module.exports = router;
