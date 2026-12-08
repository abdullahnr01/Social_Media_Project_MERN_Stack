const mongoose = require("mongoose");


const UserFollow = require("../Model/user_follow_model");
const UserNotification = require("../Model/user_notification_model");

module.exports.getNotificationController = async (req, res) => {
  try {
    const loginUserId = req.UserId;

    const [followRequests, postLikes] = await Promise.all([
      UserFollow.find({
        targetuser: loginUserId,
        status: "Pending",
        isDeleted: false,
      })
        .populate("loginUser", "firstname lastname image")
        .sort({ createdAt: -1 }),
      UserNotification.find({ recipient: loginUserId, type: "post_like" })
        .populate("actor", "firstname lastname image")
        .populate("post", "title image")
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    res.status(200).json({
      data: followRequests,
      likes: postLikes,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Internal Server error." });
  }
};

module.exports.getUnreadFollowRequestCountController = async (req, res) => {
  try {
    const count = await UserFollow.countDocuments({
      targetuser: req.UserId,
      status: "Pending",
      isDeleted: false,
      isRead: { $ne: true },
    });
    return res.status(200).json({ success: true, count });
  } catch (err) {
    console.error("Unread follow request count error:", err);
    return res.status(500).json({ success: false, message: "Unable to get unread notifications" });
  }
};

module.exports.markFollowRequestsReadController = async (req, res) => {
  try {
    const result = await UserFollow.updateMany(
      {
        targetuser: req.UserId,
        status: "Pending",
        isDeleted: false,
        isRead: { $ne: true },
      },
      { $set: { isRead: true } },
    );
    return res.status(200).json({ success: true, markedRead: result.modifiedCount });
  } catch (err) {
    console.error("Mark follow requests read error:", err);
    return res.status(500).json({ success: false, message: "Unable to update notifications" });
  }
};
