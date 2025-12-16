const express = require("express");
const router = express.Router();
const auth = require("../Middleware/auth.middleware");
const controller = require("../Controllers/user.controller");

router.post("/create-user", controller.createUser);
router.put("/change-status", auth, controller.changeStatus);
router.post("/get-distance", auth, controller.getDistance);
router.post("/user-list", controller.getUsersByWeek);

module.exports = router;