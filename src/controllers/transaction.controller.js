const mongoose = require("mongoose");
const transactionModel = require("../models/transaction.model");
const ledgerModel = require("../models/ledger.model");
const accountModel = require("../models/account.model");
const emailService = require("../services/email.service");

async function createTransaction(req, res) {
  let session;

  try {
    const { fromAccount, toAccount, amount, idempotencyKey } = req.body;
    const numericAmount = Number(amount);

    if (!fromAccount || !toAccount || !amount || !idempotencyKey) {
      return res.status(400).json({
        message: "fromAccount, toAccount, amount and idempotencyKey are required"
      });
    }

    if (Number.isNaN(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({
        message: "Amount must be a valid number greater than 0"
      });
    }

    if (fromAccount === toAccount) {
      return res.status(400).json({
        message: "fromAccount and toAccount cannot be the same"
      });
    }

    const existingTransaction = await transactionModel.findOne({ idempotencyKey });

    if (existingTransaction) {
      if (existingTransaction.status === "COMPLETED") {
        return res.status(200).json({
          message: "Transaction already processed",
          transaction: existingTransaction
        });
      }

      if (existingTransaction.status === "PENDING") {
        return res.status(200).json({
          message: "Transaction is still processing",
          transaction: existingTransaction
        });
      }

      return res.status(400).json({
        message: `Previous transaction status is ${existingTransaction.status}. Please retry with a new idempotencyKey`
      });
    }

    const fromUserAccount = await accountModel.findOne({
      _id: fromAccount,
      user: req.user._id
    });

    const toUserAccount = await accountModel.findById(toAccount);

    if (!fromUserAccount || !toUserAccount) {
      return res.status(400).json({
        message: "Invalid fromAccount or toAccount"
      });
    }

    if (fromUserAccount.status !== "ACTIVE" || toUserAccount.status !== "ACTIVE") {
      return res.status(400).json({
        message: "Both fromAccount and toAccount must be ACTIVE"
      });
    }

    const balance = await fromUserAccount.getBalance();

    if (balance < numericAmount) {
      return res.status(400).json({
        message: `Insufficient balance. Current balance is ${balance}. Requested amount is ${numericAmount}`
      });
    }

    session = await mongoose.startSession();
    session.startTransaction();

    const transactionDocs = await transactionModel.create(
      [
        {
          fromAccount,
          toAccount,
          amount: numericAmount,
          idempotencyKey,
          status: "PENDING"
        }
      ],
      { session }
    );

    const transaction = transactionDocs[0];

    await ledgerModel.insertMany(
      [
        {
          account: fromAccount,
          amount: numericAmount,
          transaction: transaction._id,
          type: "DEBIT"
        },
        {
          account: toAccount,
          amount: numericAmount,
          transaction: transaction._id,
          type: "CREDIT"
        }
      ],
      { session, ordered: true }
    );

    transaction.status = "COMPLETED";
    await transaction.save({ session });

    await session.commitTransaction();
    await session.endSession();

    try {
      await emailService.sendTransactionEmail(
        req.user.email,
        req.user.name,
        numericAmount,
        toAccount
      );
    } catch (emailError) {
      console.log("Transaction email error:", emailError.message);
    }

    return res.status(201).json({
      message: "Transaction completed successfully",
      transaction
    });
  } catch (error) {
    if (session) {
      await session.abortTransaction();
      await session.endSession();
    }

    console.log("Create transaction error:", error);

    return res.status(500).json({
      message: error.message || "Transaction failed"
    });
  }
}

async function createInitialFundsTransaction(req, res) {
  let session;

  try {
    const { toAccount, amount, idempotencyKey } = req.body;
    const numericAmount = Number(amount);

    if (!toAccount || !amount || !idempotencyKey) {
      return res.status(400).json({
        message: "toAccount, amount and idempotencyKey are required"
      });
    }

    if (Number.isNaN(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({
        message: "Amount must be a valid number greater than 0"
      });
    }

    const existingTransaction = await transactionModel.findOne({ idempotencyKey });

    if (existingTransaction) {
      return res.status(200).json({
        message: "Initial funds transaction already processed",
        transaction: existingTransaction
      });
    }

    const toUserAccount = await accountModel.findById(toAccount);

    if (!toUserAccount) {
      return res.status(400).json({
        message: "Invalid toAccount"
      });
    }

    if (toUserAccount.status !== "ACTIVE") {
      return res.status(400).json({
        message: "toAccount must be ACTIVE"
      });
    }

    const systemAccount = await accountModel.findOne({
      user: req.user._id
    });

    if (!systemAccount) {
      return res.status(400).json({
        message: "System user account not found"
      });
    }

    session = await mongoose.startSession();
    session.startTransaction();

    const transactionDocs = await transactionModel.create(
      [
        {
          fromAccount: systemAccount._id,
          toAccount,
          amount: numericAmount,
          idempotencyKey,
          status: "PENDING"
        }
      ],
      { session }
    );

    const transaction = transactionDocs[0];

    await ledgerModel.insertMany(
      [
        {
          account: toAccount,
          amount: numericAmount,
          transaction: transaction._id,
          type: "CREDIT"
        }
      ],
      { session, ordered: true }
    );

    transaction.status = "COMPLETED";
    await transaction.save({ session });

    await session.commitTransaction();
    await session.endSession();

    return res.status(201).json({
      message: "Initial funds added successfully",
      transaction
    });
  } catch (error) {
    if (session) {
      await session.abortTransaction();
      await session.endSession();
    }

    console.log("Initial funds transaction error:", error);

    return res.status(500).json({
      message: error.message || "Initial funds transaction failed"
    });
  }
}

module.exports = {
  createTransaction,
  createInitialFundsTransaction
};