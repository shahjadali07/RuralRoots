const express = require("express");
const applicationAdminController = require("../controllers/applicationAdminController");
const { protect } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");

const router = express.Router();

router.get(
  "/my-applications",
  protect,
  authorizeRoles("farmer"),
  applicationAdminController.getMyApplications
);

module.exports = router;
