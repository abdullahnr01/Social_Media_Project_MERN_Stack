const mongoose = require("mongoose");
const UserInfo = require("../Model/user_signup_model");
const UserPost = require("../Model/user_post_model");
const UserReshare = require("../Model/user_reshare_model");
const { canViewUserPosts } = require("../Middleware/private_account_access");

module.exports.resharePostController = async (req, res) => {
  try {
    const { postId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(postId)) {
      return res.status(400).json({ success: false, message: "Invalid post ID" });
    }

    const post = await UserPost.findById(postId).select("_id user_id");
    if (!post) return res.status(404).json({ success: false, message: "Post not found" });
    if (String(post.user_id) === String(req.UserId)) {
      return res.status(400).json({ success: false, message: "You cannot reshare your own post" });
    }
    if (!(await canViewUserPosts(req.UserId, post.user_id))) {
      return res.status(403).json({ success: false, message: "This account is private" });
    }

    const reshare = await UserReshare.findOneAndUpdate(
      { user: req.UserId, post: post._id },
      { $setOnInsert: { user: req.UserId, post: post._id } },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );

    return res.status(200).json({ success: true, isReshared: true, reshare, message: "Post reshared" });
  } catch (error) {
    console.error("Reshare post error:", error);
    return res.status(500).json({ success: false, message: "Unable to reshare this post" });
  }
};

module.exports.unresharePostController = async (req, res) => {
  try {
    const { postId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(postId)) {
      return res.status(400).json({ success: false, message: "Invalid post ID" });
    }

    await UserReshare.findOneAndDelete({ user: req.UserId, post: postId });
    return res.status(200).json({ success: true, isReshared: false, message: "Reshare removed" });
  } catch (error) {
    console.error("Remove reshare error:", error);
    return res.status(500).json({ success: false, message: "Unable to remove this reshare" });
  }
};

module.exports.getUserResharesController = async (req, res) => {
  try {
    const { userId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ success: false, message: "Invalid user ID" });
    }

    if (!(await canViewUserPosts(req.UserId, userId))) {
      return res.status(403).json({ success: false, message: "This profile is private" });
    }

    const [entries, viewer] = await Promise.all([
      UserReshare.find({ user: userId })
        .sort({ createdAt: -1 })
        .populate({
          path: "post",
          select: "title description image hashtags user_id likes createdAt",
          populate: { path: "user_id", select: "firstname lastname image isPrivate" },
        })
        .lean(),
      UserInfo.findById(req.UserId).select("savedPosts").lean(),
    ]);

    const savedIds = new Set((viewer?.savedPosts || []).map((id) => String(id)));
    const reshares = await UserReshare.find({ user: req.UserId }).select("post").lean();
    const resharedIds = new Set(reshares.map((entry) => String(entry.post)));
    const posts = [];

    for (const entry of entries) {
      const post = entry.post;
      const owner = post?.user_id;
      if (!post || !owner || !(await canViewUserPosts(req.UserId, owner._id))) continue;

      posts.push({
        ...post,
        user_id: String(owner._id),
        userInfo: { _id: owner._id, firstname: owner.firstname, lastname: owner.lastname, image: owner.image },
        likeCount: post.likes?.length || 0,
        isLiked: post.likes?.some((id) => String(id) === String(req.UserId)) || false,
        isSaved: savedIds.has(String(post._id)),
        isReshared: resharedIds.has(String(post._id)),
        resharedAt: entry.createdAt,
      });
    }

    return res.status(200).json({ success: true, data: posts });
  } catch (error) {
    console.error("Get reshared posts error:", error);
    return res.status(500).json({ success: false, message: "Unable to load reshared posts" });
  }
};
