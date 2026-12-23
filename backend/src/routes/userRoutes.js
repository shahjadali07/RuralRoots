const express = require("express");
const userController = require("../controllers/userController");
const { protect } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");
const { validate } = require("../middleware/validateMiddleware");
const { updateProfileSchema } = require("../validators/authValidators");

const router = express.Router();

router.use(protect);

router.get("/profile", userController.getProfile);
router.put("/profile", validate(updateProfileSchema), userController.updateProfile);

// Role-specific dashboard APIs (RBAC enforced)
router.get(
  "/dashboard/tourist",
  authorizeRoles("tourist"),
  userController.getRoleDashboardData
);
router.get(
  "/dashboard/farmer",
  authorizeRoles("farmer"),
  userController.getRoleDashboardData
);
router.get(
  "/dashboard/service-provider",
  authorizeRoles("service_provider"),
  userController.getRoleDashboardData
);

module.exports = router;

