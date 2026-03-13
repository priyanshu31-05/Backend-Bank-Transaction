const userModel = require('../models/user.model');
const jwt = require('jsonwebtoken');

async function authMiddleware(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    const token =
      req.cookies.token ||
      (authHeader && authHeader.startsWith("Bearer ")
        ? authHeader.split(" ")[1]
        : null);

    if (!token) {
      return res.status(401).json({
        message: "Unauthorized access, token is missing"
      });
    }

    const blacklisted = await tokenBlackListModel.findOne({ token });

      if (blacklisted) {
     return res.status(401).json({
    message: "Token has been logged out"
     });
      }

    const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);

    const user = await userModel.findById(decoded.userId);

    if (!user) {
      return res.status(401).json({
        message: "User not found"
      });
    }

    req.user = user;
    return next();

  } catch (error) {
    return res.status(401).json({
      message: "Invalid or expired token"
    });
  }
}

async function authSystemMiddleware(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    const token =
      req.cookies.token ||
      (authHeader && authHeader.startsWith("Bearer ")
        ? authHeader.split(" ")[1]
        : null);

    if (!token) {
      return res.status(401).json({
        message: "Unauthorized token or token is missing"
      });
    }

    const blacklisted = await tokenBlackListModel.findOne({ token });

if (blacklisted) {
  return res.status(401).json({
    message: "Token has been logged out"
  });
}

    const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);

    const user = await userModel.findById(decoded.userId).select("+systemUser");

    if (!user) {
      return res.status(401).json({
        message: "User not found"
      });
    }

    if (!user.systemUser) {
      return res.status(403).json({
        message: "Forbidden access, not a system user"
      });
    }

    req.user = user;
    return next();

  } catch (error) {
    return res.status(401).json({
      message: "Invalid or expired token"
    });
  }
}

module.exports = { authMiddleware, authSystemMiddleware };