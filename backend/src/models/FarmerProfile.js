const mongoose = require("mongoose");

const farmerProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User reference is required"],
      unique: true,
      index: true,
    },
    fullName: {
      type: String,
      required: [true, "Full name is required"],
      trim: true,
      minlength: [2, "Full name must be at least 2 characters"],
      maxlength: [100, "Full name cannot exceed 100 characters"],
    },
    mobileNumber: {
      type: String,
      required: [true, "Mobile number is required"],
      trim: true,
      minlength: [7, "Mobile number is too short"],
      maxlength: [20, "Mobile number is too long"],
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
      validate: {
        validator(v) {
          return !v || /^\S+@\S+\.\S+$/.test(v);
        },
        message: "Please provide a valid email address",
      },
    },
    profileImage: {
      type: String,
      trim: true,
      default: "",
    },
    address: {
      type: String,
      required: [true, "Full address is required"],
      trim: true,
      maxlength: [300, "Address cannot exceed 300 characters"],
    },
    state: {
      type: String,
      required: [true, "State is required"],
      trim: true,
      maxlength: [80, "State cannot exceed 80 characters"],
    },
    district: {
      type: String,
      required: [true, "District is required"],
      trim: true,
      maxlength: [80, "District cannot exceed 80 characters"],
    },
    village: {
      type: String,
      required: [true, "Village is required"],
      trim: true,
      maxlength: [100, "Village cannot exceed 100 characters"],
    },
    pincode: {
      type: String,
      required: [true, "PIN code is required"],
      trim: true,
      match: [/^\d{6}$/, "PIN code must be a valid 6-digit number"],
    },
    profileCompleted: {
      type: Boolean,
      default: false,
    },
    verificationStatus: {
      type: String,
      enum: ["Pending", "Under Review", "Verified", "Rejected", "Suspended"],
      default: "Pending",
      index: true,
    },
    identityDocuments: {
      type: [
        {
          docType: { type: String, trim: true, default: "Identity Document" },
          filename: { type: String, required: true },
          originalName: { type: String, default: "" },
          mimeType: { type: String, default: "" },
          uploadedAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: "",
      maxlength: 500,
    },
    requestedDocumentsNote: {
      type: String,
      trim: true,
      default: "",
      maxlength: 500,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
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

farmerProfileSchema.index({ state: 1, district: 1 });

farmerProfileSchema.pre("save", function computeCompletion(next) {
  this.profileCompleted = Boolean(
    this.fullName &&
      this.mobileNumber &&
      this.state &&
      this.district &&
      this.village &&
      this.address &&
      this.pincode
  );
  next();
});

const FarmerProfile =
  mongoose.models.FarmerProfile ||
  mongoose.model("FarmerProfile", farmerProfileSchema);

module.exports = { FarmerProfile };
