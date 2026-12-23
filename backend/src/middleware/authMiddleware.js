const env = require("../config/env");
const { User } = require("../models/User");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { verifyAuthToken, clearAuthCookie } = require("../utils/jwt");

const protect = asyncHandler(async (req, res, next) => {
  let token = req.cookies?.[env.cookieName];

  if (
    !token &&
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer ")
  ) {
    token = req.headers.authorization.split(" ")[1];
  }

  if (!token) {
    throw new ApiError(401, "Authentication required. Please sign in.");
  }

  let decoded;
  try {
    decoded = verifyAuthToken(token);
  } catch {
    clearAuthCookie(res);
    throw new ApiError(401, "Session expired or invalid. Please sign in again.");
  }

  const user = await User.findById(decoded.sub);
  if (!user) {
    clearAuthCookie(res);
    throw new ApiError(401, "User account no longer exists.");
  }

  if (user.accountStatus === "suspended") {
    clearAuthCookie(res);
    throw new ApiError(
      403,
      "Your account has been suspended. Please contact RuralRoots support."
    );
  }

  if (user.accountStatus === "inactive") {
    clearAuthCookie(res);
    throw new ApiError(
      403,
      "Your account is currently inactive. Please contact RuralRoots support."
    );
  }

  if (!user.isVerified) {
    throw new ApiError(
      403,
      "Please verify your email address with the OTP before accessing this resource."
    );
  }

  req.user = user;
  next();
});

const optionalProtect = async (req, _res, next) => {
  try {
    let token = req.cookies?.[env.cookieName];
    if (
      !token &&
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer ")
    ) {
      token = req.headers.authorization.split(" ")[1];
    }
    if (!token) return next();

    const decoded = verifyAuthToken(token);
    const user = await User.findById(decoded.sub);
    if (user && user.accountStatus === "active" && user.isVerified) {
      req.user = user;
    }
  } catch {
    // Ignore invalid/expired token for optional auth routes
  }
  return next();
};

module.exports = { protect, optionalProtect };

