const mongoose = require("mongoose");

const favouriteFarmSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    farmId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Farm",
      required: true,
      index: true,
    },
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

// Prevent duplicate favourites for the same user and farm
favouriteFarmSchema.index({ userId: 1, farmId: 1 }, { unique: true });

const FavouriteFarm =
  mongoose.models.FavouriteFarm ||
  mongoose.model("FavouriteFarm", favouriteFarmSchema);

module.exports = { FavouriteFarm };
