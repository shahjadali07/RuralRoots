const mongoose = require("mongoose");

const buyerActivitySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    recentlyViewedProducts: [
      {
        productId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Product",
          required: true,
        },
        viewedAt: { type: Date, default: Date.now },
      },
    ],
    recentlyViewedFarms: [
      {
        farmId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Farm",
          required: true,
        },
        viewedAt: { type: Date, default: Date.now },
      },
    ],
    favouriteProducts: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
      },
    ],
    savedSearches: [
      {
        query: { type: String, trim: true, default: "" },
        category: { type: String, trim: true, default: "" },
        location: { type: String, trim: true, default: "" },
        savedAt: { type: Date, default: Date.now },
      },
    ],
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

const BuyerActivity =
  mongoose.models.BuyerActivity ||
  mongoose.model("BuyerActivity", buyerActivitySchema);

module.exports = { BuyerActivity };
