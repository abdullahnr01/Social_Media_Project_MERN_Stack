const express = require("express");
const router = express.Router();

const UserPost_Controller = require("../Controller/user_post_controller");
const SavedPosts_Controller = require("../Controller/user_saved_posts_controller");
const Reshare_Controller = require("../Controller/user_reshare_controller");

const { auth_middleware } = require("../Middleware/user_middleware");

const PostMulter = require("../Multer/post_multer_middleware");

// router.get("/getAllMyPosts", auth_middleware, GetMyPostController);

router.get("/getpostdata", auth_middleware, UserPost_Controller.UsersAllPosts);
router.get("/detail/:id", auth_middleware, UserPost_Controller.getPostDetailController);
router.get("/saved", auth_middleware, SavedPosts_Controller.getSavedPostsController);
router.put("/:postId/save", auth_middleware, SavedPosts_Controller.savePostController);
router.delete("/:postId/save", auth_middleware, SavedPosts_Controller.unsavePostController);
router.get("/reshared/:userId", auth_middleware, Reshare_Controller.getUserResharesController);
router.post("/:postId/reshare", auth_middleware, Reshare_Controller.resharePostController);
router.delete("/:postId/reshare", auth_middleware, Reshare_Controller.unresharePostController);

router.get(
  "/getsinglepost_data/:id",
  auth_middleware,
  UserPost_Controller.getSinglePostController,
);

router.get("/userprofilewithposts/:id" , auth_middleware , UserPost_Controller.UserProfileWithPosts)

router.post(
  "/postdata",
  auth_middleware,
  PostMulter.array("image"),
  UserPost_Controller.UserPostController,
);

router.delete(
  "/deletepostdata",
  auth_middleware,
  UserPost_Controller.UserDeletePostController,
);

router.patch(
  "/:postId/edit_post",
  auth_middleware,
  PostMulter.array("image"),
  UserPost_Controller.UserEditPostController,
);

module.exports = router;
