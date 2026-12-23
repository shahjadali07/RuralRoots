const express = require("express");

const router = express.Router();

const {
    testGemini
} = require("../controllers/ai.controller");

router.get("/test", testGemini);

module.exports = router;