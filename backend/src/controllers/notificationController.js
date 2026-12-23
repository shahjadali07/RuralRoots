const mongoose = require("mongoose");
const { Notification } = require("../models/Notification");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

// GET /api/notifications?filter=all|read|unread
const getMyNotifications = asyncHandler(async (req, res) => {
  const { filter = "all", limit = 40 } = req.query;
  const query = { recipientId: req.user._id };

  if (filter === "read") query.isRead = true;
  else if (filter === "unread") query.isRead = false;

  const limitNum = Math.min(100, Math.max(1, Number(limit) || 40));

  const [notifications, unreadCount] = await Promise.all([
    Notification.find(query)
      .sort({ createdAt: -1 })
      .limit(limitNum)
      .lean(),
    Notification.countDocuments({ recipientId: req.user._id, isRead: false }),
  ]);

  res.status(200).json({
    success: true,
    notifications,
    unreadCount,
  });
});

// PATCH /api/notifications/:id/read
const markNotificationRead = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid notification ID.");
  }

  const notification = await Notification.findById(id);
  if (!notification) throw new ApiError(404, "Notification not found.");

  if (notification.recipientId.toString() !== req.user._id.toString()) {
    throw new ApiError(
      403,
      "You cannot access or modify another user's notification."
    );
  }

  notification.isRead = true;
  await notification.save();

  const unreadCount = await Notification.countDocuments({
    recipientId: req.user._id,
    isRead: false,
  });

  res.status(200).json({
    success: true,
    notification,
    unreadCount,
  });
});

// PATCH /api/notifications/read-all
const markAllNotificationsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    { recipientId: req.user._id, isRead: false },
    { $set: { isRead: true } }
  );

  res.status(200).json({
    success: true,
    message: "All notifications marked as read.",
    unreadCount: 0,
  });
});

// DELETE /api/notifications/:id
const deleteNotification = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid notification ID.");
  }

  const notification = await Notification.findById(id);
  if (!notification) throw new ApiError(404, "Notification not found.");

  if (notification.recipientId.toString() !== req.user._id.toString()) {
    throw new ApiError(
      403,
      "You cannot delete another user's notification."
    );
  }

  await Notification.deleteOne({ _id: notification._id });

  const unreadCount = await Notification.countDocuments({
    recipientId: req.user._id,
    isRead: false,
  });

  res.status(200).json({
    success: true,
    message: "Notification deleted.",
    unreadCount,
  });
});

module.exports = {
  getMyNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
};
