const express = require("express");
const router = express.Router();

const UserPostsLike = require("../Controller/user_like_controller");
const UserNotification = require("../Controller/user_notification_controller");

//
const { auth_middleware } = require("../Middleware/user_middleware");

// Get --------------------------------------

router.get(
  "/getAllNotification",
  auth_middleware,
  UserNotification.getNotificationController,
);
router.get(
  "/unreadFollowRequestCount",
  auth_middleware,
  UserNotification.getUnreadFollowRequestCountController,
);
router.patch(
  "/markFollowRequestsRead",
  auth_middleware,
  UserNotification.markFollowRequestsReadController,
);

// Post ----------------------------------

// Delete -----------------------------

// Patch --------------------------------

router.patch("/like", auth_middleware, UserPostsLike.UserPatchLikeController);

module.exports = router;
