const express = require("express");
const {userRegisterController, userLoginController, userLogoutController} = require("../controllers/auth.controller")

const router = express.Router();

//register api
router.post("/register",userRegisterController)

//login api
router.post('/login',userLoginController)

//loggout api
router.post('/logout',userLogoutController)

module.exports = router