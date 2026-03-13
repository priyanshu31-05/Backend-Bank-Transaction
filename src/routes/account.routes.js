const express = require("express");
const { authMiddleware } = require("../middleware/auth.middleware");
const { createAccountController, getUserAccountController, getAccountBalanceController } = require("../controllers/account.controllers");

const router = express.Router();

//create a account
router.post('/',authMiddleware,createAccountController)

//get account how many amount in your account
router.get('/',authMiddleware,getUserAccountController)

//get check the balance of account
router.get('/balance/:accountId',authMiddleware,getAccountBalanceController)





module.exports = router;