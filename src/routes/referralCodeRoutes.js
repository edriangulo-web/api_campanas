const { Router } = require("express");
const referralCodeController = require("../controllers/referralCodesController");
const authenticationToken = require("../middlewares/auth");
const authorize = require("../middlewares/authorize");
const validate = require("../middlewares/validate");
// const { referralCodeSchema } = require("../schemas/referralCodeSchema");

const authenticationToken = require("../middlewares/auth");
const authorize = require("../middlewares/authorize");


const router = Router();


router.post("/", referralCodeController.createReferralCode);