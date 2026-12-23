const express = require("express");
const marketplaceController = require("../controllers/marketplaceController");

const router = express.Router();

router.get("/listings", marketplaceController.getMarketplaceListings);
router.get("/listings/:id", marketplaceController.getMarketplaceListingById);

module.exports = router;
