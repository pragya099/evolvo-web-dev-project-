import User from "../models/User.js";
import { formatUser, getPasswordProblem } from "./authController.js";

export const getMe = async (req, res) => {
  res.status(200).json({ success: true, user: formatUser(req.user) });
};

// PATCH /api/auth/me — update own name / phone
export const updateMe = async (req, res, next) => {
  try {
    const { name, phone } = req.body;
    const updates = {};

    if (name !== undefined) {
      if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 80) {
        return res.status(400).json({ success: false, message: "Name must be 2–80 characters" });
      }
      updates.name = name.trim();
    }

    if (phone !== undefined) {
      if (typeof phone !== "string" || (phone && !/^\+?[0-9\s-]{7,15}$/.test(phone.trim()))) {
        return res.status(400).json({ success: false, message: "Please enter a valid phone number" });
      }
      updates.phone = phone.trim();
    }

    if (!Object.keys(updates).length) {
      return res.status(400).json({ success: false, message: "Nothing to update" });
    }

    const user = await User.findByIdAndUpdate(req.user._id, { $set: updates }, { new: true, runValidators: true });

    res.status(200).json({ success: true, message: "Profile updated successfully", user: formatUser(user) });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/auth/change-password
export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (typeof currentPassword !== "string" || typeof newPassword !== "string" || !currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: "Current and new password are required" });
    }

    const problem = getPasswordProblem(newPassword);
    if (problem) {
      return res.status(400).json({ success: false, message: problem });
    }

    const user = await User.findById(req.user._id).select("+password");

    if (!(await user.comparePassword(currentPassword))) {
      return res.status(401).json({ success: false, message: "Current password is incorrect" });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({ success: false, message: "New password must be different" });
    }

    user.password = newPassword; // hashed by the User model's pre-save hook
    await user.save();

    res.status(200).json({ success: true, message: "Password changed successfully" });
  } catch (error) {
    next(error);
  }
};
