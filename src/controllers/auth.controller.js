const userModel = require('../models/user.model');
const jwt = require('jsonwebtoken');
const emailService = require('../services/email.service');
const tokenBlackListModel = require('../models/tokenBlackList.model');

// register
async function userRegisterController(req, res) {
  try {
    const { email, password, name } = req.body;

    if (!email || !password || !name) {
      return res.status(400).json({
        message: "Name, email and password are required"
      });
    }

    const isExists = await userModel.findOne({ email });

    if (isExists) {
      return res.status(422).json({
        message: "User already exists with email.",
        status: "failed"
      });
    }

    const user = await userModel.create({
      email,
      password,
      name
    });

    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET_KEY,
      { expiresIn: process.env.JWT_EXPIRES_IN }
    );

    res.cookie("token", token, {
      httpOnly: true,
      secure: false,
      maxAge: 7 * 24 * 60 * 60 * 1000
    });

    await emailService.sendRegistrationEmail(user.email, user.name);

    return res.status(201).json({
      message: "Registration completed successfully",
      user: {
        _id: user._id,
        email: user.email,
        name: user.name
      },
      token
    });

  } catch (error) {
    console.log("Register error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Registration failed"
    });
  }
}

// login
async function userLoginController(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required"
      });
    }

    const user = await userModel.findOne({ email }).select("+password");

    if (!user) {
      return res.status(401).json({
        message: "Email is invalid"
      });
    }

    const isValidPassword = await user.comparePassword(password);

    if (!isValidPassword) {
      return res.status(401).json({
        message: "Email or password is invalid"
      });
    }

    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET_KEY,
      { expiresIn: process.env.JWT_EXPIRES_IN }
    );

    res.cookie("token", token, {
      httpOnly: true,
      secure: false,
      maxAge: 7 * 24 * 60 * 60 * 1000
    });

    return res.status(200).json({
      message: "Login completed successfully",
      user: {
        _id: user._id,
        name: user.name,
        email: user.email
      },
      token
    });

  } catch (error) {
    console.log("Login error:", error);
    return res.status(400).json({
      success: false,
      message: error.message || "Login failed"
    });
  }
}



async function userLogoutController(req, res) {
  try {

    const token =
      req.cookies.token ||
      req.headers.authorization?.split(" ")[1];

    if (!token) {
      return res.status(200).json({
        message: "User logged out successfully"
      });
    }

    await tokenBlackListModel.create({
      token: token
    });

    res.clearCookie("token");

    return res.status(200).json({
      message: "User logged out successfully"
    });

  } catch (error) {
    console.log("Logout error:", error);

    return res.status(500).json({
      message: error.message || "Logout failed"
    });
  }
}


module.exports = { userRegisterController, userLoginController , userLogoutController };