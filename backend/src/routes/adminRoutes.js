const express = require("express");
const adminController = require("../controllers/adminController");
const adminExt = require("../controllers/adminExtendedController");
const lifecycleCtrl = require("../controllers/lifecycleController");
const analyticsCtrl = require("../controllers/adminAnalyticsController");
const artisanCtrl = require("../controllers/artisanBusinessController");
const appAdminCtrl = require("../controllers/applicationAdminController");
const { protect } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");
const { validate } = require("../middleware/validateMiddleware");
const { updateUserStatusSchema } = require("../validators/authValidators");
const { rejectionReasonSchema } = require("../validators/farmerValidators");

const router = express.Router();

router.use(protect, authorizeRoles("admin"));

// Dashboard Overview
router.get("/dashboard/stats", adminExt.getDashboardStats);

// Unified Farm & Business Verification Applications
router.get("/applications", appAdminCtrl.getApplicationsAdmin);
router.get("/applications/:id", appAdminCtrl.getApplicationByIdAdmin);
router.patch("/applications/:id/approve", appAdminCtrl.approveApplicationAdmin);
router.patch("/applications/:id/reject", appAdminCtrl.rejectApplicationAdmin);
router.patch(
  "/applications/:id/request-changes",
  appAdminCtrl.requestApplicationChangesAdmin
);

// User Management
router.get("/users", adminController.getAllUsers);
router.put(
  "/users/:id/status",
  validate(updateUserStatusSchema),
  adminController.updateUserStatus
);
router.patch(
  "/users/:id/status",
  validate(updateUserStatusSchema),
  adminController.updateUserStatus
);

// Farmer Management & Verification
router.get("/farmers", adminController.getRegisteredFarmers);
router.get("/farmers/verifications", adminExt.getFarmerVerifications);
router.patch("/farmers/:id/verify", adminExt.verifyFarmer);
router.patch("/farmers/:id/reject", adminExt.rejectFarmerVerification);
router.patch("/farmers/:id/request-docs", adminExt.requestFarmerDocuments);
router.patch("/farmers/:id/status", adminExt.updateFarmerAccountStatus);
router.get(
  "/farmers/:id/documents/:docId",
  adminExt.getFarmerIdentityDocument
);

// Farm Management & Approval
router.get("/farms", adminExt.getAllFarmsAdmin);
router.get("/farms/pending", adminController.getPendingFarms);
router.patch("/farms/:id/approve", adminController.approveFarm);
router.patch(
  "/farms/:id/reject",
  validate(rejectionReasonSchema),
  adminController.rejectFarm
);
router.patch(
  "/farms/:id/request-modifications",
  adminExt.requestFarmModifications
);
router.patch("/farms/:id/deactivate", adminExt.deactivateFarm);

// Artisan Business Verification
router.get("/artisan-businesses", artisanCtrl.getAllArtisanBusinessesAdmin);
router.get(
  "/artisan-businesses/pending",
  artisanCtrl.getPendingArtisanBusinessesAdmin
);
router.get("/artisan-businesses/:id", artisanCtrl.getArtisanBusinessByIdAdmin);
router.patch(
  "/artisan-businesses/:id/approve",
  artisanCtrl.approveArtisanBusiness
);
router.patch(
  "/artisan-businesses/:id/reject",
  validate(rejectionReasonSchema),
  artisanCtrl.rejectArtisanBusiness
);

// Crop Listings
router.get("/crops/pending", adminController.getPendingCrops);
router.patch("/crops/:id/approve", adminController.approveCrop);
router.patch(
  "/crops/:id/reject",
  validate(rejectionReasonSchema),
  adminController.rejectCrop
);

// Tourist Management
router.get("/tourists", adminExt.getTouristsAdmin);
router.get("/tourists/:id", adminExt.getTouristDetailsAdmin);

// Bookings, Cancellations, Analytics, Reviews & Activity Logs
router.get("/bookings", adminExt.getBookingsAdmin);
router.get("/cancellations", lifecycleCtrl.listAdminCancellationsHandler);
router.patch(
  "/cancellations/:id/decision",
  lifecycleCtrl.decideAdminCancellationHandler
);
router.get("/analytics", adminExt.getAnalyticsAdmin);
router.get("/analytics/overview", analyticsCtrl.getOverviewHandler);
router.get("/analytics/bookings", analyticsCtrl.getBookingsHandler);
router.get("/analytics/revenue", analyticsCtrl.getRevenueHandler);
router.get("/analytics/users", analyticsCtrl.getUsersHandler);
router.get("/analytics/farmers", analyticsCtrl.getFarmersHandler);
router.get("/analytics/destinations", analyticsCtrl.getDestinationsHandler);
router.get("/analytics/top-farms", analyticsCtrl.getTopFarmsHandler);
router.get("/analytics/activities", analyticsCtrl.getActivitiesHandler);
router.get("/reviews", adminExt.getReviewsAdmin);
router.get("/activity-logs", adminExt.getActivityLogsAdmin);

module.exports = router;
