const path = require("path");
const fs = require("fs");
const { FarmerProfile } = require("../models/FarmerProfile");
const { PRIVATE_DOCS_DIR } = require("../middleware/uploadMiddleware");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

const createFarmerProfile = asyncHandler(async (req, res) => {
  const existing = await FarmerProfile.findOne({ userId: req.user._id });
  if (existing) {
    throw new ApiError(
      400,
      "Farmer profile already exists for this account. Use PUT /api/farmers/profile to update."
    );
  }

  const data = req.validatedBody;
  const profileImage = req.file ? `/uploads/${req.file.filename}` : "";

  const profile = await FarmerProfile.create({
    userId: req.user._id,
    fullName: data.fullName,
    mobileNumber: req.user.phone,
    email: data.email || "",
    profileImage,
    state: data.state,
    district: data.district,
    village: data.village,
    address: data.address,
    pincode: data.pincode,
  });

  const payload = profile.toJSON();

  res.status(201).json({
    success: true,
    message: "Farmer profile created successfully",
    data: payload,
    profile: payload,
  });
});

const getFarmerProfile = asyncHandler(async (req, res) => {
  const profile = await FarmerProfile.findOne({
    userId: req.user._id,
  }).populate("userId", "name email phone isVerified role");

  if (!profile) {
    return res.status(404).json({
      success: false,
      message: "Farmer profile not found.",
      profile: null,
      accountDefaults: {
        fullName: req.user.name,
        mobileNumber: req.user.phone,
        email: req.user.email,
        isVerified: req.user.isVerified,
      },
    });
  }

  const payload = profile.toJSON();

  return res.status(200).json({
    success: true,
    message: "Farmer profile fetched successfully",
    data: payload,
    profile: payload,
    accountDefaults: {
      fullName: req.user.name,
      mobileNumber: req.user.phone,
      email: req.user.email,
      isVerified: req.user.isVerified,
    },
  });
});

const updateFarmerProfile = asyncHandler(async (req, res) => {
  const profile = await FarmerProfile.findOne({ userId: req.user._id });
  if (!profile) {
    throw new ApiError(
      404,
      "Farmer profile not found. Please create your profile first."
    );
  }

  const data = req.validatedBody;
  // Never allow modification of userId or verified mobileNumber
  Object.assign(profile, {
    fullName: data.fullName,
    email: data.email ?? profile.email,
    state: data.state,
    district: data.district,
    village: data.village,
    address: data.address,
    pincode: data.pincode,
  });

  if (req.file) {
    profile.profileImage = `/uploads/${req.file.filename}`;
  }

  await profile.save();
  const payload = profile.toJSON();

  res.status(200).json({
    success: true,
    message: "Farmer profile updated successfully",
    data: payload,
    profile: payload,
  });
});

const uploadIdentityDocuments = asyncHandler(async (req, res) => {
  const profile = await FarmerProfile.findOne({ userId: req.user._id });
  if (!profile) {
    throw new ApiError(
      404,
      "Farmer profile not found. Please create your profile first."
    );
  }

  const files = req.files || [];
  if (files.length === 0) {
    throw new ApiError(400, "Please upload at least one identity document.");
  }

  const docType = String(req.body?.docType || "Identity Document").trim();
  const newDocs = files.map((file) => ({
    docType,
    filename: file.filename,
    originalName: file.originalname || file.filename,
    mimeType: file.mimetype || "",
    uploadedAt: new Date(),
  }));

  profile.identityDocuments.push(...newDocs);
  if (
    profile.verificationStatus === "Pending" ||
    profile.verificationStatus === "Rejected"
  ) {
    profile.verificationStatus = "Under Review";
    profile.rejectionReason = "";
  }
  await profile.save();

  res.status(200).json({
    success: true,
    message: "Identity document(s) uploaded and submitted for verification.",
    profile: profile.toJSON(),
  });
});

const getOwnIdentityDocument = asyncHandler(async (req, res) => {
  const profile = await FarmerProfile.findOne({ userId: req.user._id });
  if (!profile) {
    throw new ApiError(404, "Farmer profile not found.");
  }

  const doc = profile.identityDocuments.id(req.params.docId);
  if (!doc) {
    throw new ApiError(404, "Document not found.");
  }

  const filePath = path.join(PRIVATE_DOCS_DIR, path.basename(doc.filename));
  if (!fs.existsSync(filePath)) {
    throw new ApiError(404, "Document file not found on server.");
  }

  if (doc.mimeType) res.type(doc.mimeType);
  res.sendFile(filePath);
});

module.exports = {
  createFarmerProfile,
  getFarmerProfile,
  updateFarmerProfile,
  uploadIdentityDocuments,
  getOwnIdentityDocument,
};
