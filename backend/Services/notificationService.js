
import Notification from "../models/Notification.js";

// Reusable helper for other backend modules.
export const createNotification = async ({
  userId,
  type = "system",
  title,
  message,
  link = "",
}) => {
  if (!userId || !title || !message) {
    throw new Error("userId, title and message are required");
  }

  return Notification.create({
    user: userId,
    type,
    title,
    message,
    link,
  });
};

// Create notifications for multiple users.
export const createNotifications = async (notifications = []) => {
  if (!Array.isArray(notifications) || notifications.length === 0) {
    return [];
  }

  return Notification.insertMany(
    notifications.map((item) => ({
      user: item.userId,
      type: item.type || "system",
      title: item.title,
      message: item.message,
      link: item.link || "",
    }))
  );
};
