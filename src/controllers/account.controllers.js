const accountModel = require("../models/account.model");


async function createAccountController(req,res){
    const user = req.user._id;

    const account = await accountModel.create({
        user
    })

    res.status(201).json({
        message:"Account created succesfully",
        account
    })
}


async function getUserAccountController(req, res){
  const accounts = await accountModel.find({user : req.user._id})

  res.status(200).json({
    message:"got your account deatail",
    accounts
  })
}

async function getAccountBalanceController(req, res) {
  try {
    const { accountId } = req.params;

    console.log("Requested accountId:", accountId);
    console.log("Logged in user:", req.user);

    const account = await accountModel.findOne({
      _id: accountId,
      user: req.user._id
    });

    console.log("Found account:", account);

    if (!account) {
      return res.status(404).json({
        message: "Account not found"
      });
    }

    const balance = await account.getBalance();
    console.log("Calculated balance:", balance);

    return res.status(200).json({
      message: "this is your balance",
      accountId: account._id,
      balance: balance
    });
  } catch (error) {
    console.log("Balance error:", error);
    return res.status(500).json({
      message: error.message
    });
  }
}

module.exports = { createAccountController, getUserAccountController, getAccountBalanceController}