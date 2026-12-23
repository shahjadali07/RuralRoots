const { Cart } = require("../models/Cart");
const { Product } = require("../models/Product");
const asyncHandler = require("../utils/asyncHandler");

const FREE_DELIVERY_THRESHOLD = 1000;
const STANDARD_DELIVERY_FEE = 60;

function computeDeliveryFee(subtotal) {
  if (subtotal <= 0) return 0;
  return subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : STANDARD_DELIVERY_FEE;
}

async function buildFormattedCart(buyerId) {
  let cart = await Cart.findOne({ buyerId }).populate({
    path: "items.productId",
    select:
      "productName category price unit quantity minimumOrderQuantity images availabilityStatus organicStatus farmerId farmId",
    populate: [
      { path: "farmId", select: "farmName location verificationStatus" },
      { path: "farmerId", select: "fullName village district state" },
    ],
  });

  if (!cart) {
    cart = await Cart.create({ buyerId, items: [] });
  }

  let subtotal = 0;
  let hasUnavailableItems = false;

  const formattedItems = cart.items
    .filter((entry) => Boolean(entry.productId))
    .map((entry) => {
      const p = entry.productId;
      const isAvailable =
        p.availabilityStatus !== "Out of Stock" &&
        p.quantity >= entry.quantity &&
        p.quantity > 0;

      if (!isAvailable) {
        hasUnavailableItems = true;
      }

      const itemSubtotal = Number((p.price * entry.quantity).toFixed(2));
      if (isAvailable) {
        subtotal += itemSubtotal;
      }

      return {
        _id: entry._id,
        productId: p._id,
        quantity: entry.quantity,
        unitPrice: p.price,
        subtotal: itemSubtotal,
        isAvailable,
        unavailableReason: !isAvailable
          ? p.quantity <= 0 || p.availabilityStatus === "Out of Stock"
            ? "Out of stock"
            : `Only ${p.quantity} ${p.unit} available`
          : null,
        product: {
          _id: p._id,
          productName: p.productName,
          category: p.category,
          price: p.price,
          unit: p.unit,
          availableQuantity: p.quantity,
          minimumOrderQuantity: p.minimumOrderQuantity,
          images: p.images || [],
          availabilityStatus: p.availabilityStatus,
          organicStatus: p.organicStatus,
          farm: p.farmId || null,
          farmer: p.farmerId || null,
        },
      };
    });

  subtotal = Number(subtotal.toFixed(2));
  const deliveryFee = computeDeliveryFee(subtotal);
  const totalAmount = Number((subtotal + deliveryFee).toFixed(2));

  return {
    _id: cart._id,
    buyerId: cart.buyerId,
    items: formattedItems,
    itemCount: formattedItems.reduce((sum, i) => sum + i.quantity, 0),
    hasUnavailableItems,
    subtotal,
    deliveryFee,
    totalAmount,
  };
}

// POST /api/cart
const addToCart = asyncHandler(async (req, res) => {
  const { productId, quantity } = req.validatedBody;

  const product = await Product.findById(productId);
  if (!product) {
    return res.status(404).json({
      success: false,
      message: "Product not found.",
    });
  }

  if (product.availabilityStatus === "Out of Stock" || product.quantity <= 0) {
    return res.status(400).json({
      success: false,
      message: "This product is currently out of stock.",
    });
  }

  let cart = await Cart.findOne({ buyerId: req.user._id });
  if (!cart) {
    cart = new Cart({ buyerId: req.user._id, items: [] });
  }

  const existingIndex = cart.items.findIndex(
    (item) => item.productId.toString() === productId
  );

  const nextQty =
    existingIndex >= 0
      ? cart.items[existingIndex].quantity + quantity
      : quantity;

  if (nextQty < (product.minimumOrderQuantity || 1)) {
    return res.status(400).json({
      success: false,
      message: `Minimum order quantity is ${product.minimumOrderQuantity} ${product.unit}.`,
    });
  }

  if (nextQty > product.quantity) {
    return res.status(400).json({
      success: false,
      message: `Requested quantity (${nextQty}) exceeds available stock (${product.quantity} ${product.unit}).`,
    });
  }

  if (existingIndex >= 0) {
    cart.items[existingIndex].quantity = nextQty;
  } else {
    cart.items.push({ productId, quantity: nextQty });
  }

  await cart.save();
  const formatted = await buildFormattedCart(req.user._id);

  res.status(201).json({
    success: true,
    message: "Product added to cart.",
    cart: formatted,
  });
});

// GET /api/cart
const getCart = asyncHandler(async (req, res) => {
  const cart = await buildFormattedCart(req.user._id);
  res.status(200).json({
    success: true,
    cart,
  });
});

// PUT /api/cart/:itemId
const updateCartItem = asyncHandler(async (req, res) => {
  const { itemId } = req.params;
  const { quantity } = req.validatedBody;

  const cart = await Cart.findOne({ buyerId: req.user._id });
  if (!cart) {
    return res.status(404).json({
      success: false,
      message: "Cart not found.",
    });
  }

  const item = cart.items.find(
    (entry) =>
      entry._id.toString() === itemId || entry.productId.toString() === itemId
  );

  if (!item) {
    return res.status(404).json({
      success: false,
      message: "Cart item not found.",
    });
  }

  const product = await Product.findById(item.productId);
  if (!product) {
    return res.status(404).json({
      success: false,
      message: "Associated product no longer exists.",
    });
  }

  if (product.availabilityStatus === "Out of Stock" || product.quantity <= 0) {
    return res.status(400).json({
      success: false,
      message: "Product is currently out of stock.",
    });
  }

  if (quantity < (product.minimumOrderQuantity || 1)) {
    return res.status(400).json({
      success: false,
      message: `Minimum order quantity is ${product.minimumOrderQuantity} ${product.unit}.`,
    });
  }

  if (quantity > product.quantity) {
    return res.status(400).json({
      success: false,
      message: `Only ${product.quantity} ${product.unit} available in stock.`,
    });
  }

  item.quantity = quantity;
  await cart.save();
  const formatted = await buildFormattedCart(req.user._id);

  res.status(200).json({
    success: true,
    message: "Cart item updated.",
    cart: formatted,
  });
});

// DELETE /api/cart/:itemId
const removeCartItem = asyncHandler(async (req, res) => {
  const { itemId } = req.params;

  const cart = await Cart.findOne({ buyerId: req.user._id });
  if (!cart) {
    return res.status(404).json({
      success: false,
      message: "Cart not found.",
    });
  }

  const originalLength = cart.items.length;
  cart.items = cart.items.filter(
    (entry) =>
      entry._id.toString() !== itemId && entry.productId.toString() !== itemId
  );

  if (cart.items.length === originalLength) {
    return res.status(404).json({
      success: false,
      message: "Cart item not found.",
    });
  }

  await cart.save();
  const formatted = await buildFormattedCart(req.user._id);

  res.status(200).json({
    success: true,
    message: "Item removed from cart.",
    cart: formatted,
  });
});

module.exports = {
  computeDeliveryFee,
  addToCart,
  getCart,
  updateCartItem,
  removeCartItem,
};
