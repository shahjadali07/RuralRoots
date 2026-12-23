const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/ApiError");
const { User } = require("../models/User");
const { setAuthCookie, clearAuthCookie } = require("../utils/jwt");
const authService = require("../services/authService");

const register = asyncHandler(async (req, res) => {
  const result = await authService.registerUser(req.validatedBody);

  res.status(201).json({
    success: true,
    message:
      "Registration successful. Please verify your email with the 6-digit OTP.",
    user: result.user,
    ...(result.devOtp ? { devOtp: result.devOtp } : {}),
  });
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.loginUser(req.validatedBody);
  setAuthCookie(res, result.token);

  res.status(200).json({
    success: true,
    message: "Signed in successfully.",
    user: result.user,
  });
});

const logout = asyncHandler(async (_req, res) => {
  clearAuthCookie(res);
  res.status(200).json({
    success: true,
    message: "Signed out successfully.",
  });
});

const verifyEmail = asyncHandler(async (req, res) => {
  const result = await authService.verifyEmailOtp(req.validatedBody);
  setAuthCookie(res, result.token);

  res.status(200).json({
    success: true,
    message: result.alreadyVerified
      ? "Email is already verified."
      : "Email verified successfully.",
    user: result.user,
  });
});

const resendOtp = asyncHandler(async (req, res) => {
  const result = await authService.resendVerificationOtp(req.validatedBody);
  res.status(200).json({
    success: true,
    message: "A new 6-digit OTP has been sent to your email.",
    ...(result.devOtp ? { devOtp: result.devOtp } : {}),
  });
});

const forgotPassword = asyncHandler(async (req, res) => {
  const result = await authService.requestPasswordReset(req.validatedBody);
  res.status(200).json({
    success: true,
    message:
      "If an account exists with that email, a password reset link has been sent.",
    ...(result.devResetToken ? { devResetToken: result.devResetToken } : {}),
  });
});

const resetPassword = asyncHandler(async (req, res) => {
  const result = await authService.resetUserPassword(req.validatedBody);
  setAuthCookie(res, result.token);

  res.status(200).json({
    success: true,
    message: "Password has been reset successfully.",
    user: result.user,
  });
});

const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user.toJSON(),
  });
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.validatedBody;
  const user = await User.findById(req.user._id).select("+password");
  if (!user) {
    throw new ApiError(404, "User account not found.");
  }

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new ApiError(400, "Current password is incorrect.");
  }

  user.password = newPassword;
  await user.save();

  res.status(200).json({
    success: true,
    message: "Password updated successfully.",
  });
});

module.exports = {
  register,
  login,
  logout,
  verifyEmail,
  resendOtp,
  forgotPassword,
  resetPassword,
  getMe,
  changePassword,
};

