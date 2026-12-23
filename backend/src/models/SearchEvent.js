const mongoose = require("mongoose");

const searchEventSchema = new mongoose.Schema(
  {
    query: { type: String, trim: true, default: "" },
    destination: { type: String, trim: true, default: "", index: true },
    farmingType: { type: String, trim: true, default: "" },
    category: { type: String, trim: true, default: "" },
    resultsCount: { type: Number, default: 0, min: 0 },
    source: {
      type: String,
      enum: ["explore", "ai", "nearby"],
      default: "explore",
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

searchEventSchema.index({ createdAt: -1 });
searchEventSchema.index({ destination: 1, createdAt: -1 });

const SearchEvent =
  mongoose.models.SearchEvent ||
  mongoose.model("SearchEvent", searchEventSchema);

module.exports = { SearchEvent };
