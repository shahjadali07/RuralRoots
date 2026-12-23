const env = require("../config/env");
const { User } = require("../models/User");
const ApiError = require("../utils/ApiError");
const { signAuthToken } = require("../utils/jwt");
const {
  generateNumericOtp,
  generateResetToken,
  hashToken,
} = require("../utils/otp");
const { PUBLIC_ROLES } = require("../validators/authValidators");
const {
  sendVerificationOtpEmail,
  sendPasswordResetEmail,
} = require("./emailService");

const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes
const OTP_MAX_ATTEMPTS = 5;
const OTP_LOCK_MS = 15 * 60 * 1000; // 15 minutes
const OTP_RESEND_COOLDOWN_MS = 30 * 1000; // 30 seconds
const RESET_TTL_MS = 15 * 60 * 1000; // 15 minutes

async function registerUser({ name, email, phone, password, role, location }) {
  // Never allow public registration with the admin role
  if (role === "admin") {
    throw new ApiError(
      403,
      "Public registration with the admin role is not permitted."
    );
  }

  const assignedRole = PUBLIC_ROLES.includes(role) ? role : "tourist";

  const existing = await User.findOne({ email });
  if (existing) {
    throw new ApiError(400, "An account with this email already exists.");
  }

  const otp = generateNumericOtp(6);
  const otpHash = hashToken(otp);

  const user = await User.create({
    name,
    email,
    phone,
    password,
    role: assignedRole,
    location: location || "",
    isVerified: false,
    accountStatus: "active",
    emailOtpHash: otpHash,
    emailOtpExpiresAt: new Date(Date.now() + OTP_TTL_MS),
    emailOtpAttempts: 0,
    emailOtpLastSentAt: new Date(),
  });

  await sendVerificationOtpEmail({ to: user.email, name: user.name, otp });

  return {
    user: user.toJSON(),
    ...(env.nodeEnv !== "production" ? { devOtp: otp } : {}),
  };
}

async function loginUser({ email, password }) {
  const user = await User.findOne({ email }).select("+password");
  if (!user) {
    throw new ApiError(401, "Invalid email or password.");
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, "Invalid email or password.");
  }

  if (user.accountStatus === "suspended") {
    throw new ApiError(
      403,
      "Your account has been suspended. Please contact support."
    );
  }

  if (user.accountStatus === "inactive") {
    throw new ApiError(
      403,
      "Your account is currently inactive. Please contact support."
    );
  }

  if (!user.isVerified) {
    throw new ApiError(
      403,
      "Please verify your email address with the OTP before signing in.",
      {
        code: "EMAIL_NOT_VERIFIED",
        email: user.email,
      }
    );
  }

  const token = signAuthToken(user);

  return {
    user: user.toJSON(),
    token,
  };
}

async function verifyEmailOtp({ email, otp }) {
  const user = await User.findOne({ email }).select(
    "+emailOtpHash +emailOtpExpiresAt +emailOtpAttempts +emailOtpLockedUntil"
  );
  if (!user) {
    throw new ApiError(404, "No account found for this email address.");
  }

  if (user.isVerified) {
    throw new ApiError(
      400,
      "This email address is already verified. Please sign in."
    );
  }

  if (
    user.emailOtpLockedUntil &&
    user.emailOtpLockedUntil.getTime() > Date.now()
  ) {
    throw new ApiError(
      429,
      "Too many incorrect OTP attempts. Please request a new OTP or try again later."
    );
  }

  if (!user.emailOtpHash || !user.emailOtpExpiresAt) {
    throw new ApiError(
      400,
      "No active OTP found. Please request a new verification code."
    );
  }

  if (user.emailOtpExpiresAt.getTime() < Date.now()) {
    throw new ApiError(
      400,
      "Verification OTP has expired. Please request a new code."
    );
  }

  if (hashToken(otp) !== user.emailOtpHash) {
    const nextAttempts = (user.emailOtpAttempts || 0) + 1;
    user.emailOtpAttempts = nextAttempts;
    if (nextAttempts >= OTP_MAX_ATTEMPTS) {
      user.emailOtpLockedUntil = new Date(Date.now() + OTP_LOCK_MS);
      await user.save();
      throw new ApiError(
        429,
        "Too many incorrect OTP attempts. Please request a new verification code."
      );
    }
    await user.save();
    throw new ApiError(400, "Invalid verification OTP code.");
  }

  user.isVerified = true;
  user.emailOtpHash = undefined;
  user.emailOtpExpiresAt = undefined;
  user.emailOtpAttempts = 0;
  user.emailOtpLockedUntil = undefined;
  user.emailOtpLastSentAt = undefined;
  await user.save();

  const token = signAuthToken(user);
  return { user: user.toJSON(), token, alreadyVerified: false };
}

async function resendVerificationOtp({ email }) {
  const user = await User.findOne({ email }).select(
    "+emailOtpHash +emailOtpExpiresAt +emailOtpAttempts +emailOtpLockedUntil +emailOtpLastSentAt"
  );
  if (!user) {
    throw new ApiError(404, "No account found for this email address.");
  }

  if (user.isVerified) {
    throw new ApiError(400, "This email address is already verified.");
  }

  if (
    env.nodeEnv !== "test" &&
    user.emailOtpLastSentAt &&
    Date.now() - user.emailOtpLastSentAt.getTime() < OTP_RESEND_COOLDOWN_MS
  ) {
    throw new ApiError(
      429,
      "Please wait a moment before requesting another verification OTP."
    );
  }

  const otp = generateNumericOtp(6);
  user.emailOtpHash = hashToken(otp);
  user.emailOtpExpiresAt = new Date(Date.now() + OTP_TTL_MS);
  user.emailOtpAttempts = 0;
  user.emailOtpLockedUntil = undefined;
  user.emailOtpLastSentAt = new Date();
  await user.save();

  await sendVerificationOtpEmail({ to: user.email, name: user.name, otp });

  return {
    ...(env.nodeEnv !== "production" ? { devOtp: otp } : {}),
  };
}

async function requestPasswordReset({ email }) {
  const user = await User.findOne({ email }).select(
    "+resetPasswordTokenHash +resetPasswordExpiresAt"
  );

  // Return generic success even if email doesn't exist to prevent user enumeration
  if (!user) {
    return { sent: true };
  }

  const rawToken = generateResetToken();
  user.resetPasswordTokenHash = hashToken(rawToken);
  user.resetPasswordExpiresAt = new Date(Date.now() + RESET_TTL_MS);
  await user.save();

  const resetUrl = `${env.clientUrl}/reset-password?token=${rawToken}`;
  await sendPasswordResetEmail({
    to: user.email,
    name: user.name,
    resetUrl,
    token: rawToken,
  });

  return {
    sent: true,
    ...(env.nodeEnv !== "production" ? { devResetToken: rawToken } : {}),
  };
}

async function resetUserPassword({ token, password }) {
  const tokenHash = hashToken(token);
  const user = await User.findOne({
    resetPasswordTokenHash: tokenHash,
    resetPasswordExpiresAt: { $gt: new Date() },
  }).select("+password +resetPasswordTokenHash +resetPasswordExpiresAt");

  if (!user) {
    throw new ApiError(
      400,
      "Password reset token is invalid or has expired."
    );
  }

  user.password = password;
  user.resetPasswordTokenHash = undefined;
  user.resetPasswordExpiresAt = undefined;
  await user.save();

  const authToken = signAuthToken(user);
  return { user: user.toJSON(), token: authToken };
}

module.exports = {
  registerUser,
  loginUser,
  verifyEmailOtp,
  resendVerificationOtp,
  requestPasswordReset,
  resetUserPassword,
};

