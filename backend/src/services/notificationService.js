const { Notification } = require("../models/Notification");
const { User } = require("../models/User");

let ioInstance = null;

function setSocketIo(io) {
  ioInstance = io;
}

function getSocketIo() {
  return ioInstance;
}

async function notifyUser({
  recipientId,
  recipientRole,
  title,
  message,
  type = "system",
  relatedId = "",
}) {
  if (!recipientId || !recipientRole) return null;

  const notification = await Notification.create({
    recipientId,
    recipientRole,
    title,
    message,
    type,
    relatedId: relatedId ? String(relatedId) : "",
    isRead: false,
  });

  if (ioInstance) {
    ioInstance
      .to(`user:${recipientId.toString()}`)
      .emit("notification:new", notification.toJSON());
  }

  return notification;
}

async function notifyAdmins({ title, message, type = "system", relatedId = "" }) {
  const admins = await User.find({
    role: "admin",
    accountStatus: "active",
  })
    .select("_id")
    .lean();

  const results = [];
  for (const admin of admins) {
    const n = await notifyUser({
      recipientId: admin._id,
      recipientRole: "admin",
      title,
      message,
      type,
      relatedId,
    });
    if (n) results.push(n);
  }
  return results;
}

module.exports = {
  setSocketIo,
  getSocketIo,
  notifyUser,
  notifyAdmins,
};
