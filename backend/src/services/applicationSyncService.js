const { BusinessApplication } = require("../models/BusinessApplication");
const { Farm } = require("../models/Farm");
const { FarmerProfile } = require("../models/FarmerProfile");
const { ArtisanBusiness } = require("../models/ArtisanBusiness");
const { User } = require("../models/User");

function mapFarmStatusToUnified(status) {
  switch (status) {
    case "Approved":
      return "approved";
    case "Rejected":
    case "Inactive":
      return "rejected";
    case "Under Review":
      return "changes_requested";
    case "Pending":
    default:
      return "pending";
  }
}

function mapArtisanStatusToUnified(status) {
  switch (status) {
    case "Approved":
      return "approved";
    case "Rejected":
      return "rejected";
    case "Pending":
    default:
      return "pending";
  }
}

async function syncFarmApplication(farmDoc, ownerUser = null) {
  if (!farmDoc || !farmDoc._id) return null;

  let resolvedOwnerId = ownerUser?._id || null;
  let resolvedOwnerName = ownerUser?.name || "";

  if (!resolvedOwnerId) {
    const profile = await FarmerProfile.findById(farmDoc.farmerId)
      .select("userId fullName")
      .lean();
    if (profile) {
      resolvedOwnerId = profile.userId;
      resolvedOwnerName = profile.fullName || "";
    }
  }

  if (!resolvedOwnerId) return null;

  const unifiedStatus = mapFarmStatusToUnified(farmDoc.verificationStatus);

  return BusinessApplication.findOneAndUpdate(
    { businessModel: "Farm", businessId: farmDoc._id },
    {
      $set: {
        ownerId: resolvedOwnerId,
        ownerName: resolvedOwnerName,
        businessType: farmDoc.businessCategory || "Agricultural Farm",
        businessName: farmDoc.farmName,
        location: {
          state: farmDoc.location?.state || "",
          district: farmDoc.location?.district || "",
          villageOrCity: farmDoc.location?.village || "",
        },
        verificationStatus: unifiedStatus,
        reviewedAt: farmDoc.reviewedAt || null,
        reviewedBy: farmDoc.reviewedBy || null,
        rejectionReason: farmDoc.rejectionReason || "",
        requestedChanges: farmDoc.modificationNote || "",
      },
      $setOnInsert: {
        submittedAt: farmDoc.createdAt || new Date(),
      },
    },
    { upsert: true, new: true }
  );
}

async function syncArtisanApplication(businessDoc, ownerUser = null) {
  if (!businessDoc || !businessDoc._id) return null;

  const ownerId =
    ownerUser?._id || businessDoc.ownerId?._id || businessDoc.ownerId;
  if (!ownerId) return null;

  let ownerName = ownerUser?.name || businessDoc.ownerName || "";
  if (!ownerName) {
    const u = await User.findById(ownerId).select("name").lean();
    ownerName = u?.name || "";
  }

  const unifiedStatus = mapArtisanStatusToUnified(
    businessDoc.verificationStatus
  );

  return BusinessApplication.findOneAndUpdate(
    { businessModel: "ArtisanBusiness", businessId: businessDoc._id },
    {
      $set: {
        ownerId,
        ownerName,
        businessType:
          businessDoc.businessCategory || "Artisan & Handicraft Business",
        businessName: businessDoc.businessName,
        location: {
          state: businessDoc.location?.state || "",
          district: businessDoc.location?.district || "",
          villageOrCity: businessDoc.location?.villageOrCity || "",
        },
        verificationStatus: unifiedStatus,
        reviewedAt: businessDoc.reviewedAt || null,
        reviewedBy: businessDoc.reviewedBy || null,
        rejectionReason: businessDoc.rejectionReason || "",
      },
      $setOnInsert: {
        submittedAt: businessDoc.createdAt || new Date(),
      },
    },
    { upsert: true, new: true }
  );
}

async function removeApplicationForBusiness(businessModel, businessId) {
  await BusinessApplication.deleteOne({ businessModel, businessId });
}

async function syncAllExistingBusinesses() {
  const [farms, artisans, existingApps] = await Promise.all([
    Farm.find().lean(),
    ArtisanBusiness.find().lean(),
    BusinessApplication.find().select("businessModel businessId").lean(),
  ]);

  const existingSet = new Set(
    existingApps.map((a) => `${a.businessModel}:${a.businessId.toString()}`)
  );

  const missingFarms = farms.filter(
    (f) => !existingSet.has(`Farm:${f._id.toString()}`)
  );
  const missingArtisans = artisans.filter(
    (a) => !existingSet.has(`ArtisanBusiness:${a._id.toString()}`)
  );

  await Promise.all([
    ...missingFarms.map((f) => syncFarmApplication(f)),
    ...missingArtisans.map((a) => syncArtisanApplication(a)),
  ]);
}

module.exports = {
  syncFarmApplication,
  syncArtisanApplication,
  removeApplicationForBusiness,
  syncAllExistingBusinesses,
  mapFarmStatusToUnified,
  mapArtisanStatusToUnified,
};
