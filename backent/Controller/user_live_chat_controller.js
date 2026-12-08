const mongoose = require("mongoose");
const UserConversion = require("../Model/User_Live_Chat/user_conversion_model");
const UserMessages = require("../Model/User_Live_Chat/user_messages_model");
const UserPost = require("../Model/user_post_model");
const UserSignUp = require("../Model/user_signup_model");
const { canViewUserPosts } = require("../Middleware/private_account_access");

const getUnreadMap = (unreadCount) => {
  if (unreadCount && typeof unreadCount === "object" && !Array.isArray(unreadCount)) {
    return { ...unreadCount };
  }
  return {};
};

const getUserUnread = (unreadCount, userId) => {
  const unreadMap = getUnreadMap(unreadCount);
  const key = userId?.toString();
  return unreadMap[key] || 0;
};

// ye wo converstion bann rahi hai ja profile k ander msg pr click kiya jaee ga
module.exports.user_get_OR_create_conversion = async (req, res) => {
  const senderId = req.UserId; // Logged-in user
  const receiverId = req.params.targetUserId;

  try {
    const receiver = await UserSignUp.findById(receiverId).select("isPrivate");
    if (!receiver) return res.status(404).json({ message: "Recipient not found" });
    if (receiver.isPrivate) {
      return res.status(403).json({ message: "This private account does not accept messages" });
    }

    let conversation = await UserConversion.findOne({
      participants: { $all: [senderId, receiverId] },
    });

    if (!conversation) {
      conversation = await UserConversion.create({
        participants: [senderId, receiverId],
        lastMessage: null,
        unreadCount: {},
      });
    } else if (
      conversation.hiddenFor?.some((userId) => userId.toString() === senderId.toString())
    ) {
      conversation.hiddenFor = conversation.hiddenFor.filter(
        (userId) => userId.toString() !== senderId.toString(),
      );
      await conversation.save();
    }

    return res.status(200).json({
      conversationId: conversation._id,
      unreadCount: getUserUnread(conversation.unreadCount, senderId),
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Internal server error" });
  }
};

// ye wo function hai , jaab message route pr jane pr left side pr sari chats a jati hai wo isi function se ati hain
module.exports.get_user_all_conversations = async (req, res) => {
  try {
    const loggedInUserId = req.UserId;
    const conversations = await UserConversion.find({
      participants: loggedInUserId,
      hiddenFor: { $ne: loggedInUserId },
    })
      .populate({
        path: "participants",
        select: "firstname lastname image isOnline lastSeen isPrivate",
      })
      .sort({ updatedAt: -1 }); // Latest chat sabse upar aayegi

    const data = conversations.map((chat) => {
      const obj = chat.toObject();
      obj.unreadCount = getUserUnread(obj.unreadCount, loggedInUserId);
      return obj;
    });

    return res.status(200).json({
      message: "Conversations fetched successfully",
      data,
    });
  } catch (err) {
    console.error("Get user conversations error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
};

module.exports.hide_conversation_for_user = async (req, res) => {
  try {
    const userId = req.UserId;
    const { conversationId } = req.params;

    if (!conversationId || !mongoose.Types.ObjectId.isValid(conversationId)) {
      return res.status(400).json({ message: "Valid conversationId is required" });
    }

    const conversation = await UserConversion.findOne({
      _id: conversationId,
      participants: userId,
    });

    if (!conversation) {
      return res.status(404).json({ message: "Conversation not found" });
    }

    const alreadyHidden = conversation.hiddenFor?.some(
      (hiddenUserId) => hiddenUserId.toString() === userId.toString(),
    );
    if (!alreadyHidden) conversation.hiddenFor.push(userId);

    const unreadMap = getUnreadMap(conversation.unreadCount);
    unreadMap[userId.toString()] = 0;
    conversation.unreadCount = unreadMap;
    conversation.markModified("unreadCount");
    await conversation.save();

    return res.status(200).json({
      success: true,
      message: "Conversation removed from your inbox. Messages were kept.",
    });
  } catch (err) {
    console.error("Hide conversation error:", err);
    return res.status(500).json({ message: "Unable to remove conversation right now" });
  }
};

// is se apki chat k msg ate hain , all msg --------------------------


module.exports.user_get_all_message = async (req, res) => {
  try {
    const UserLoginId = req.UserId;
    const { targetUserId } = req.query;

    if (!targetUserId) {
      return res.status(400).json({ message: "targetUserId is required" });
    }

    // Direct Database Fetch - Populate completely removed
    const messages = await UserMessages.find({
      $or: [
        { senderId: UserLoginId, receiverId: targetUserId },
        { senderId: targetUserId, receiverId: UserLoginId },
      ],
    })
      .select("senderId receiverId text messageType sharedPost createdAt")
      .populate({
        path: "sharedPost",
        select: "title description image user_id likes createdAt",
        populate: { path: "user_id", select: "firstname lastname image" },
      })
      .sort({ createdAt: 1 })
      .lean();

    return res.status(200).json({
      message: "Messages fetched successfully",
      data: messages,
    });
  } catch (err) {
    console.error("User get all message error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
};

module.exports.mark_as_read = async (req, res) => {
  try {
    const loggedInUserId = req.UserId;
    const { conversationId } = req.params;

    if (!conversationId || conversationId === "undefined") {
      return res
        .status(400)
        .json({ message: "Valid conversationId is required" });
    }

    const conversation = await UserConversion.findById(conversationId);
    if (!conversation) {
      return res.status(404).json({ message: "Conversation not found" });
    }

    const unreadMap = getUnreadMap(conversation.unreadCount);
    unreadMap[loggedInUserId.toString()] = 0;
    conversation.unreadCount = unreadMap;
    conversation.markModified("unreadCount");
    await conversation.save();

    return res.status(200).json({ success: true, message: "Marked as read" });
  } catch (err) {
    console.error("Mark as read error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
};

// isse apka msg send krte hain

module.exports.user_live_chat_post = async (req, res) => {
  try {
    const senderId = req.UserId;
    const { receiverId, text, messageType = "text", sharedPostId } = req.body;

    if (!text || !receiverId || !mongoose.Types.ObjectId.isValid(receiverId)) {
      return res
        .status(400)
        .json({ message: "Receiver and text are required" });
    }
    if (String(senderId) === String(receiverId)) {
      return res.status(400).json({ message: "You cannot message yourself" });
    }
    const receiver = await UserSignUp.findById(receiverId).select("isPrivate");
    if (!receiver) return res.status(404).json({ message: "Recipient not found" });
    if (receiver.isPrivate) {
      return res.status(403).json({ message: "This private account does not accept messages" });
    }

    let sharedPost = null;
    if (messageType === "post_share") {
      if (!sharedPostId || !mongoose.Types.ObjectId.isValid(sharedPostId)) {
        return res.status(400).json({ message: "A valid shared post is required" });
      }
      sharedPost = await UserPost.findById(sharedPostId).select("_id user_id");
      if (!sharedPost) return res.status(404).json({ message: "Post not found" });
      const senderCanView = await canViewUserPosts(senderId, sharedPost.user_id);
      const recipientCanView = await canViewUserPosts(receiverId, sharedPost.user_id);
      if (!senderCanView || !recipientCanView) {
        return res.status(403).json({ message: "The recipient cannot access this post" });
      }
    } else if (messageType !== "text") {
      return res.status(400).json({ message: "Unsupported message type" });
    }

    let conversation = await UserConversion.findOne({
      participants: { $all: [senderId, receiverId] },
    });

    const receiverKey = receiverId.toString();

    if (!conversation) {
      conversation = await UserConversion.create({
        participants: [senderId, receiverId],
        lastMessage: {
          text,
          senderId: senderId,
          createdAt: new Date(),
        },
        unreadCount: { [receiverKey]: 1 },
      });
    } else {
      conversation.lastMessage = {
        text,
        senderId: senderId,
        createdAt: new Date(),
      };
      const participantIds = new Set([senderId, receiverId].map((id) => id.toString()));
      conversation.hiddenFor = (conversation.hiddenFor || []).filter(
        (hiddenUserId) => !participantIds.has(hiddenUserId.toString()),
      );
      const unreadMap = getUnreadMap(conversation.unreadCount);
      unreadMap[receiverKey] = (unreadMap[receiverKey] || 0) + 1;
      conversation.unreadCount = unreadMap;
      conversation.markModified("unreadCount");
      await conversation.save();
    }
    const message = await UserMessages.create({
      conversationId: conversation._id,
      senderId,
      receiverId,
      text: messageType === "post_share" ? "Shared a post" : text,
      messageType,
      sharedPost: sharedPost?._id || null,
    });

    const populatedMessage = await UserMessages.findById(message._id)
      .populate({
        path: "sharedPost",
        select: "title description image user_id likes createdAt",
        populate: { path: "user_id", select: "firstname lastname image" },
      })
      .lean();

    const io = req.app.get("io");
    if (io) {
      io.to(receiverKey).emit("receiveMessage", populatedMessage);
    }

    return res.status(200).json({
      success: true,
      // message: "Message sent successfully",
      data: populatedMessage,
    });
  } catch (err) {
    console.error("Live chat post error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
};
