const mongoose = require("mongoose");
const {
  BusinessApplication,
  APPLICATION_BUSINESS_TYPES,
  APPLICATION_STATUSES,
} = require("../models/BusinessApplication");
const { Farm } = require("../models/Farm");
const { ArtisanBusiness } = require("../models/ArtisanBusiness");
const { Notification } = require("../models/Notification");
const { recordAdminLog } = require("./adminExtendedController");
const { syncAllExistingBusinesses } = require("../services/applicationSyncService");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// GET /api/admin/applications
const getApplicationsAdmin = asyncHandler(async (req, res) => {
  await syncAllExistingBusinesses();

  const {
    status = "all",
    businessType = "all",
    state = "all",
    district = "all",
    dateFrom = "",
    dateTo = "",
    search = "",
    page = 1,
    limit = 15,
  } = req.query;

  const query = {};

  if (status && status !== "all") {
    const normalized = String(status).trim().toLowerCase();
    if (!APPLICATION_STATUSES.includes(normalized)) {
      throw new ApiError(400, "Invalid application status filter.");
    }
    query.verificationStatus = normalized;
  }

  if (businessType && businessType !== "all") {
    query.businessType = String(businessType).trim();
  }

  if (state && state !== "all") {
    query["location.state"] = new RegExp(
      `^${escapeRegex(String(state).trim())}$`,
      "i"
    );
  }

  if (district && district !== "all") {
    query["location.district"] = new RegExp(
      `^${escapeRegex(String(district).trim())}$`,
      "i"
    );
  }

  if (dateFrom || dateTo) {
    query.submittedAt = {};
    if (dateFrom) {
      const from = new Date(dateFrom);
      if (!Number.isNaN(from.getTime())) query.submittedAt.$gte = from;
    }
    if (dateTo) {
      const to = new Date(dateTo);
      if (!Number.isNaN(to.getTime())) {
        to.setHours(23, 59, 59, 999);
        query.submittedAt.$lte = to;
      }
    }
    if (Object.keys(query.submittedAt).length === 0) {
      delete query.submittedAt;
    }
  }

  if (String(search).trim()) {
    const regex = new RegExp(escapeRegex(String(search).trim()), "i");
    query.$or = [
      { businessName: regex },
      { ownerName: regex },
      { "location.district": regex },
      { "location.state": regex },
    ];
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 15));

  const [applications, total, statusAgg, allMeta] = await Promise.all([
    BusinessApplication.find(query)
      .populate("ownerId", "name email phone")
      .populate("reviewedBy", "name email")
      .sort({ submittedAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    BusinessApplication.countDocuments(query),
    BusinessApplication.aggregate([
      { $group: { _id: "$verificationStatus", count: { $sum: 1 } } },
    ]),
    BusinessApplication.find().select("location.state location.district").lean(),
  ]);

  const counts = {
    all: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    changes_requested: 0,
  };
  for (const row of statusAgg) {
    if (row._id in counts) {
      counts[row._id] = row.count;
    }
    counts.all += row.count;
  }

  const states = [
    ...new Set(allMeta.map((m) => m.location?.state).filter(Boolean)),
  ].sort();
  const districts = [
    ...new Set(allMeta.map((m) => m.location?.district).filter(Boolean)),
  ].sort();

  const totalPages = Math.max(1, Math.ceil(total / limitNum));

  res.status(200).json({
    success: true,
    applications,
    counts,
    filters: {
      states,
      districts,
      businessTypes: APPLICATION_BUSINESS_TYPES,
    },
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages,
      hasNextPage: pageNum < totalPages,
      hasPrevPage: pageNum > 1,
    },
  });
});

// GET /api/admin/applications/:id
const getApplicationByIdAdmin = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid application identifier.");
  }

  const application = await BusinessApplication.findById(id)
    .populate("ownerId", "name email phone")
    .populate("reviewedBy", "name email")
    .lean();

  if (!application) {
    throw new ApiError(404, "Application not found.");
  }

  let businessDetails = null;
  if (application.businessModel === "Farm") {
    businessDetails = await Farm.findById(application.businessId)
      .populate("farmerId", "fullName mobileNumber email state district village")
      .lean();
  } else {
    businessDetails = await ArtisanBusiness.findById(application.businessId)
      .populate("ownerId", "name email phone")
      .lean();
  }

  res.status(200).json({
    success: true,
    application,
    businessDetails,
  });
});

// PATCH /api/admin/applications/:id/approve
const approveApplicationAdmin = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid application identifier.");
  }

  const application = await BusinessApplication.findById(id);
  if (!application) {
    throw new ApiError(404, "Application not found.");
  }

  const now = new Date();
  application.verificationStatus = "approved";
  application.rejectionReason = "";
  application.requestedChanges = "";
  application.reviewedBy = req.user._id;
  application.reviewedAt = now;
  await application.save();

  if (application.businessModel === "Farm") {
    await Farm.findByIdAndUpdate(application.businessId, {
      $set: {
        verificationStatus: "Approved",
        rejectionReason: "",
        modificationNote: "",
        reviewedBy: req.user._id,
        reviewedAt: now,
      },
    });
  } else {
    await ArtisanBusiness.findByIdAndUpdate(application.businessId, {
      $set: {
        verificationStatus: "Approved",
        rejectionReason: "",
        reviewedBy: req.user._id,
        reviewedAt: now,
      },
    });
  }

  await Notification.create({
    recipientId: application.ownerId,
    recipientRole: "farmer",
    title: "Application Approved",
    message: `Your ${application.businessType} "${application.businessName}" has been approved and is now live on the RuralRoots marketplace.`,
    type: application.businessModel === "Farm" ? "farm" : "system",
    relatedId: application._id.toString(),
  }).catch(() => {});

  await recordAdminLog({
    adminId: req.user._id,
    actionType: "APPLICATION_APPROVED",
    targetModel: application.businessModel,
    targetId: application.businessId,
    description: `Approved ${application.businessType} "${application.businessName}".`,
  });

  res.status(200).json({
    success: true,
    message: `${application.businessType} "${application.businessName}" approved.`,
    application: application.toJSON(),
  });
});

// PATCH /api/admin/applications/:id/reject
const rejectApplicationAdmin = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid application identifier.");
  }

  const reason = String(req.body?.rejectionReason || "").trim();
  if (reason.length < 5) {
    throw new ApiError(
      400,
      "Rejection reason is required (minimum 5 characters)."
    );
  }

  const application = await BusinessApplication.findById(id);
  if (!application) {
    throw new ApiError(404, "Application not found.");
  }

  const now = new Date();
  application.verificationStatus = "rejected";
  application.rejectionReason = reason;
  application.reviewedBy = req.user._id;
  application.reviewedAt = now;
  await application.save();

  if (application.businessModel === "Farm") {
    await Farm.findByIdAndUpdate(application.businessId, {
      $set: {
        verificationStatus: "Rejected",
        rejectionReason: reason,
        reviewedBy: req.user._id,
        reviewedAt: now,
      },
    });
  } else {
    await ArtisanBusiness.findByIdAndUpdate(application.businessId, {
      $set: {
        verificationStatus: "Rejected",
        rejectionReason: reason,
        reviewedBy: req.user._id,
        reviewedAt: now,
      },
    });
  }

  await Notification.create({
    recipientId: application.ownerId,
    recipientRole: "farmer",
    title: "Application Rejected",
    message: `Your ${application.businessType} "${application.businessName}" was rejected: ${reason}`,
    type: application.businessModel === "Farm" ? "farm" : "system",
    relatedId: application._id.toString(),
  }).catch(() => {});

  await recordAdminLog({
    adminId: req.user._id,
    actionType: "APPLICATION_REJECTED",
    targetModel: application.businessModel,
    targetId: application.businessId,
    description: `Rejected ${application.businessType} "${application.businessName}": ${reason}`,
  });

  res.status(200).json({
    success: true,
    message: `${application.businessType} rejected with feedback.`,
    application: application.toJSON(),
  });
});

// PATCH /api/admin/applications/:id/request-changes
const requestApplicationChangesAdmin = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid application identifier.");
  }

  const requestedChanges = String(
    req.body?.requestedChanges || req.body?.modificationNote || ""
  ).trim();
  if (requestedChanges.length < 5) {
    throw new ApiError(
      400,
      "Please specify requested changes (minimum 5 characters)."
    );
  }

  const application = await BusinessApplication.findById(id);
  if (!application) {
    throw new ApiError(404, "Application not found.");
  }

  const now = new Date();
  application.verificationStatus = "changes_requested";
  application.requestedChanges = requestedChanges;
  application.reviewedBy = req.user._id;
  application.reviewedAt = now;
  await application.save();

  if (application.businessModel === "Farm") {
    await Farm.findByIdAndUpdate(application.businessId, {
      $set: {
        verificationStatus: "Under Review",
        modificationNote: requestedChanges,
        reviewedBy: req.user._id,
        reviewedAt: now,
      },
    });
  } else {
    await ArtisanBusiness.findByIdAndUpdate(application.businessId, {
      $set: {
        verificationStatus: "Rejected",
        rejectionReason: requestedChanges,
        reviewedBy: req.user._id,
        reviewedAt: now,
      },
    });
  }

  await Notification.create({
    recipientId: application.ownerId,
    recipientRole: "farmer",
    title: "Changes Requested on Your Application",
    message: `Admin requested changes for "${application.businessName}": ${requestedChanges}`,
    type: application.businessModel === "Farm" ? "farm" : "system",
    relatedId: application._id.toString(),
  }).catch(() => {});

  await recordAdminLog({
    adminId: req.user._id,
    actionType: "APPLICATION_CHANGES_REQUESTED",
    targetModel: application.businessModel,
    targetId: application.businessId,
    description: `Requested changes for ${application.businessType} "${application.businessName}": ${requestedChanges}`,
  });

  res.status(200).json({
    success: true,
    message: "Requested changes sent to business owner.",
    application: application.toJSON(),
  });
});

// GET /api/applications/my-applications (for authenticated owner)
const getMyApplications = asyncHandler(async (req, res) => {
  await syncAllExistingBusinesses();

  const applications = await BusinessApplication.find({
    ownerId: req.user._id,
  })
    .sort({ submittedAt: -1 })
    .lean();

  res.status(200).json({
    success: true,
    applications,
  });
});

module.exports = {
  getApplicationsAdmin,
  getApplicationByIdAdmin,
  approveApplicationAdmin,
  rejectApplicationAdmin,
  requestApplicationChangesAdmin,
  getMyApplications,
};
