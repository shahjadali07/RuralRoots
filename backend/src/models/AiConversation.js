const mongoose = require("mongoose");

const chatMessageSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ["user", "assistant"],
      required: true,
    },
    text: {
      type: String,
      required: true,
      trim: true,
      maxlength: 3000,
    },
    suggestedQuestions: {
      type: [String],
      default: [],
    },
    source: {
      type: String,
      enum: ["ai", "rule-based"],
      default: "rule-based",
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const aiConversationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      trim: true,
      default: "New RuralRoots Chat",
      maxlength: 120,
    },
    context: {
      destination: { type: String, trim: true, default: "" },
      preferredLanguage: {
        type: String,
        enum: ["auto", "en", "hi", "hinglish"],
        default: "auto",
      },
      userLat: { type: Number, default: null },
      userLng: { type: Number, default: null },
      budget: { type: Number, default: null },
      days: { type: Number, default: null },
      activities: { type: [String], default: [] },
      referencedFarmIds: {
        type: [mongoose.Schema.Types.ObjectId],
        ref: "Farm",
        default: [],
      },
      focusedFarmId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Farm",
        default: null,
      },
      bookingDraft: {
        farmId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Farm",
          default: null,
        },
        checkInDate: { type: String, default: "" },
        checkOutDate: { type: String, default: "" },
        timeSlot: { type: String, default: "" },
        adults: { type: Number, default: 2 },
        children: { type: Number, default: 0 },
        rooms: { type: Number, default: 1 },
        selectedActivities: { type: [String], default: [] },
        specialRequests: { type: String, default: "" },
      },
    },
    messages: {
      type: [chatMessageSchema],
      default: [],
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

aiConversationSchema.index({ userId: 1, updatedAt: -1 });

const AiConversation =
  mongoose.models.AiConversation ||
  mongoose.model("AiConversation", aiConversationSchema);

module.exports = { AiConversation };
