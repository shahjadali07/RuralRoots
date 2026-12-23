const express = require("express");
const productController = require("../controllers/productController");
const { protect, optionalProtect } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");
const { validate } = require("../middleware/validateMiddleware");
const { uploadProductImages } = require("../middleware/uploadMiddleware");
const {
  createProductSchema,
  updateProductSchema,
  updateAvailabilitySchema,
  productInquirySchema,
} = require("../validators/productValidators");

const router = express.Router();

// Public product listing & search
router.get("/", productController.getProducts);

// Farmer's own product management
router.get(
  "/my-products",
  protect,
  authorizeRoles("farmer"),
  productController.getMyProducts
);

router.post(
  "/",
  protect,
  authorizeRoles("farmer"),
  uploadProductImages,
  validate(createProductSchema),
  productController.createProduct
);

router.get("/:productId", optionalProtect, productController.getProductById);

router.put(
  "/:productId",
  protect,
  authorizeRoles("farmer"),
  uploadProductImages,
  validate(updateProductSchema),
  productController.updateProduct
);

router.patch(
  "/:productId/availability",
  protect,
  authorizeRoles("farmer"),
  validate(updateAvailabilitySchema),
  productController.updateProductAvailability
);

router.delete(
  "/:productId",
  protect,
  authorizeRoles("farmer"),
  productController.deleteProduct
);

router.post(
  "/:productId/inquire",
  protect,
  validate(productInquirySchema),
  productController.inquireProduct
);

module.exports = router;
