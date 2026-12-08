import React, { useContext, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Camera,
  AtSign,
  House,
  Repeat2,
  X,
  Heart,
  Image as ImageIcon,
  LockKeyhole,
  MessageCircle,
  Pencil,
  UserRound,
} from "lucide-react";

import { UserContext } from "../Context/context";
import Follow_button from "../Components/Home/PostCards/user_follow_button";
import Chat_Messaging_Modal from "../Modal/Chat_Box/chat_modal_parent";
import { WhiteScreenLoader } from "../Loader/white_bg_loader";
import { get_reshared_posts_API, get_user_Profile_OR_Posts_API } from "../API layer/user_post_api";
import {
  get_all_message_API,
  mark_read_conversation_patch_API,
  user_get_or_create_conversion_API,
} from "../API layer/user_live_chat_api";
import { FollowListModal } from "../Modal/follow_list_modal";
import Main_Media from "../Components/Home/PostCards/user_main_Media";
import User_comment from "../Components/Home/PostCards/user_comment";
import User_like_Btn from "../Components/Home/PostCards/user_like";
import User_Share_Btn from "../Components/Home/PostCards/user_share_btn";
import User_menu_button from "../Components/Home/PostCards/user_menu_button";
import User_Save_Btn from "../Components/Home/PostCards/user_save_btn";

const ProfileStat = ({ label, value, onClick }) => {
  const content = (
    <>
      <span className="text-xl font-bold tracking-tight text-slate-900">{value ?? 0}</span>
      <span className="mt-0.5 text-xs font-medium text-slate-500">{label}</span>
    </>
  );

  if (!onClick) {
    return (
      <div className="flex min-w-[82px] flex-col items-center rounded-xl border border-slate-100 bg-white px-4 py-3">
        {content}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-w-[82px] flex-col items-center rounded-xl border border-slate-100 bg-white px-4 py-3 transition hover:border-amber-200 hover:bg-amber-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
    >
      {content}
    </button>
  );
};

const User_Profile_Posts = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const TargetUserId = new URLSearchParams(location.search).get("id");
  const RequestedPostId = new URLSearchParams(location.search).get("post");
  const {
    userPostsProfile,
    setUserPostsProfile,
    UserInfo,
    setUnreadMessagesCount,
    setActiveConversationId,
  } = useContext(UserContext);
  const UserLoginId = UserInfo?._id;
  const isOwnProfile = Boolean(
    UserLoginId && TargetUserId && String(UserLoginId) === String(TargetUserId),
  );

  const [profileLoading, setProfileLoading] = useState(true);
  const [profileNotFound, setProfileNotFound] = useState(false);
  const [userChats, setUserChats] = useState([]);
  const [liveChatOpen, setIsLiveChatOpen] = useState(false);
  const [chatLoading, setChatLoading] = useState(false);
  const [messagesLoaded, setMessagesLoaded] = useState(false);
  const [profileConversationId, setProfileConversationId] = useState(null);
  const [isFollowListOpen, setIsFollowListOpen] = useState(false);
  const [followListTab, setFollowListTab] = useState("followers");
  const [selectedPost, setSelectedPost] = useState(null);
  const [galleryTab, setGalleryTab] = useState("home");
  const [resharedPosts, setResharedPosts] = useState([]);
  const [resharedLoading, setResharedLoading] = useState(false);
  const [profileImageOpen, setProfileImageOpen] = useState(false);
  const commentsSectionRef = useRef(null);

  useEffect(() => {
    let isCurrent = true;

    const fetchProfile = async () => {
      if (!TargetUserId) {
        setProfileNotFound(true);
        setProfileLoading(false);
        return;
      }

      setProfileLoading(true);
      setProfileNotFound(false);
      setSelectedPost(null);
      setMessagesLoaded(false);
      setUserChats([]);
      setProfileConversationId(null);
      setActiveConversationId(null);

      try {
        const result = await get_user_Profile_OR_Posts_API(TargetUserId);
        const profile = result?.response?.data?.data?.[0];
        if (!isCurrent) return;

        if (result?.success && profile) {
          setUserPostsProfile(profile);
          if (RequestedPostId) {
            const requestedPost = profile.posts?.find((post) => String(post._id) === String(RequestedPostId));
            setSelectedPost(requestedPost || null);
          }
        } else {
          setProfileNotFound(true);
        }
      } catch (error) {
        if (isCurrent) setProfileNotFound(true);
        console.error("Profile fetch error:", error);
      } finally {
        if (isCurrent) setProfileLoading(false);
      }
    };

    fetchProfile();
    return () => {
      isCurrent = false;
    };
  }, [TargetUserId, RequestedPostId, setActiveConversationId, setUserPostsProfile]);

  useEffect(() => () => setActiveConversationId(null), [setActiveConversationId]);

  useEffect(() => {
    if (galleryTab !== "reshared" || !TargetUserId) return undefined;
    let isCurrent = true;
    setResharedLoading(true);
    get_reshared_posts_API(TargetUserId)
      .then((result) => {
        if (!isCurrent) return;
        if (result?.status === 401) {
          localStorage.removeItem("token");
          navigate("/login");
          return;
        }
        setResharedPosts(result?.success ? result.response?.data?.data || [] : []);
      })
      .catch((error) => console.error("Unable to load reshared posts:", error))
      .finally(() => { if (isCurrent) setResharedLoading(false); });
    return () => { isCurrent = false; };
  }, [galleryTab, TargetUserId, navigate]);

  const handleOpenChat = async () => {
    setIsLiveChatOpen(true);
    if (chatLoading) return;

    setChatLoading(true);
    try {
      const conversationResult = await user_get_or_create_conversion_API(TargetUserId);
      if (conversationResult?.status === 401) {
        localStorage.removeItem("token");
        navigate("/login");
        return;
      }
      const conversationId = conversationResult?.response?.data?.conversationId;
      if (conversationResult?.success && conversationId) {
        setProfileConversationId(conversationId);
        setActiveConversationId(conversationId);
        const unreadCount = Number(conversationResult.response?.data?.unreadCount) || 0;
        if (unreadCount > 0) {
          const readResult = await mark_read_conversation_patch_API(conversationId);
          if (readResult?.success) {
            setUnreadMessagesCount((count) => Math.max(0, count - unreadCount));
          }
        }
      }

      if (messagesLoaded) return;
      const result = await get_all_message_API(TargetUserId);
      if (result?.status === 401) {
        localStorage.removeItem("token");
        navigate("/login");
        return;
      }
      if (result?.success) {
        setUserChats(result.response?.data?.data || []);
        setMessagesLoaded(true);
      }
    } catch (error) {
      console.error("Unable to open profile chat:", error);
    } finally {
      setChatLoading(false);
    }
  };

  const handleCloseChat = () => {
    setIsLiveChatOpen(false);
    setActiveConversationId(null);
  };

  if (profileLoading) {
    return <WhiteScreenLoader message="Loading profile..." />;
  }

  if (profileNotFound || !userPostsProfile) {
    return (
      <main className="mx-auto flex min-h-[60vh] max-w-5xl items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
            <UserRound size={27} aria-hidden="true" />
          </div>
          <h1 className="mt-5 text-xl font-bold text-slate-900">Profile unavailable</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            This profile could not be loaded. It may have been removed or the link may be incorrect.
          </p>
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="mt-6 rounded-xl bg-[#fbba00] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#e0a600]"
          >
            Go back
          </button>
        </div>
      </main>
    );
  }

  const posts = userPostsProfile.posts || [];
  const isVideoMedia = (media) => typeof media === "string" && /\.(mp4|webm|ogg)(\?.*)?$/i.test(media);
  const visiblePosts = galleryTab === "reshared"
    ? resharedPosts
    : galleryTab === "videos"
      ? posts.filter((post) => post.image?.some(isVideoMedia))
      : posts;
  const cannotViewPrivatePosts =
    userPostsProfile.isPrivate && !userPostsProfile.canViewPrivateContent;
  const fullName = `${userPostsProfile.firstname || ""} ${userPostsProfile.lastname || ""}`.trim() || "SocialFirst user";

  return (
    <>
      <main className="min-h-[calc(100vh-4rem)] bg-slate-50 px-3 py-6 sm:px-6 sm:py-10">
        <div className="mx-auto max-w-6xl">
          <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
            <div className="p-5 sm:p-8">
              <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:gap-6">
                <div className="relative shrink-0 rounded-full bg-white p-1.5 shadow-lg ring-1 ring-slate-200">
                  {userPostsProfile.image ? (
                    <button
                      type="button"
                      onClick={() => setProfileImageOpen(true)}
                      aria-label={`View ${fullName}'s profile picture`}
                      className="block cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300"
                    >
                      <img
                        src={userPostsProfile.image}
                        alt={`${fullName}'s profile`}
                        referrerPolicy="no-referrer"
                        className="h-24 w-24 rounded-full object-cover sm:h-28 sm:w-28"
                      />
                    </button>
                  ) : (
                    <div className="flex h-24 w-24 items-center justify-center rounded-full bg-amber-50 text-amber-500 sm:h-28 sm:w-28">
                      <UserRound size={42} aria-hidden="true" />
                    </div>
                  )}
                  <span
                    className={`absolute bottom-2 right-2 h-4 w-4 rounded-full border-[3px] border-white ${
                      userPostsProfile.isOnline ? "bg-emerald-500" : "bg-slate-300"
                    }`}
                    title={userPostsProfile.isOnline ? "Online" : "Offline"}
                  />
                </div>

                <div className="flex-1 pb-1 text-center sm:text-left">
                  <div className="flex flex-col items-center gap-1 sm:flex-row sm:items-center sm:gap-3">
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{fullName}</h1>
                    {userPostsProfile.isOnline && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Online
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-slate-500">
                    {isOwnProfile ? "Your SocialFirst profile" : "SocialFirst community member"}
                  </p>
                </div>

                <div className="flex w-full flex-wrap justify-center gap-2 sm:w-auto sm:justify-end">
                  {isOwnProfile ? (
                    <button
                      type="button"
                      onClick={() => navigate("/edit-profile")}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#fbba00] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#e0a600] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-200 cursor-pointer"
                    >
                      <Pencil size={16} aria-hidden="true" /> Edit profile
                    </button>
                  ) : (
                    <>
                      <Follow_button target_userId={TargetUserId} variant="profile" initialStatus={userPostsProfile.followStatus} />
                      <button
                        type="button"
                        onClick={handleOpenChat}
                        disabled={chatLoading || userPostsProfile.isPrivate}
                        title={userPostsProfile.isPrivate ? "This private account does not accept messages" : undefined}
                        className="inline-flex h-11 min-w-[118px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-amber-300 hover:bg-amber-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-100 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:border-slate-200 disabled:hover:bg-white"
                      >
                        <MessageCircle size={17} aria-hidden="true" /> {chatLoading ? "Opening..." : userPostsProfile.isPrivate ? "Private account" : "Message"}
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="mt-7 grid gap-6 border-t border-slate-100 pt-6 md:grid-cols-[1fr_auto] md:items-end">
                <div className="max-w-2xl text-center md:text-left">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">About</p>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">
                    {userPostsProfile.user_bio || "This user has not added a bio yet."}
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2 sm:gap-3">
                  <ProfileStat label="Posts" value={userPostsProfile.totalPosts} />
                  <ProfileStat
                    label="Followers"
                    value={userPostsProfile.followers}
                    onClick={() => {
                      setFollowListTab("followers");
                      setIsFollowListOpen(true);
                    }}
                  />
                  <ProfileStat
                    label="Following"
                    value={userPostsProfile.following}
                    onClick={() => {
                      setFollowListTab("following");
                      setIsFollowListOpen(true);
                    }}
                  />
                </div>
              </div>
            </div>
          </section>

          <section className="mt-8">
            <div className="mb-4 border-b border-slate-200 pb-3">
              <h2 className="text-xl font-bold text-slate-900">Posts</h2>
            </div>
            <div className="mb-4 flex gap-2 border-b border-slate-200 pb-3" aria-label="Filter profile posts">
              <button type="button" aria-label="Show all posts" aria-pressed={galleryTab === "home"} onClick={() => setGalleryTab("home")} className={`flex h-10 w-12 cursor-pointer items-center justify-center rounded-xl transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${galleryTab === "home" ? "bg-amber-100 text-amber-800" : "bg-white text-slate-500 hover:bg-slate-100"}`}>
                <House size={19} aria-hidden="true" />
              </button>
              <button type="button" aria-label="Show video posts" aria-pressed={galleryTab === "videos"} onClick={() => setGalleryTab("videos")} className={`flex h-10 w-12 cursor-pointer items-center justify-center rounded-xl transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${galleryTab === "videos" ? "bg-amber-100 text-amber-800" : "bg-white text-slate-500 hover:bg-slate-100"}`}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M4 8.5h16v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" />
                  <path d="M4 8.5 5.3 4h13.4L20 8.5M8 4l3 4.5M14 4l3 4.5M4 12h16" />
                  <path d="m10 13.5 4.5 2.5-4.5 2.5z" />
                </svg>
              </button>
              <button type="button" aria-label="Mentions" title="Mentions" className="flex h-10 w-12 cursor-pointer items-center justify-center rounded-xl bg-white text-slate-500 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400">
                <AtSign size={19} aria-hidden="true" />
              </button>
              <button type="button" aria-label="Reshared posts" title="Reshared posts" aria-pressed={galleryTab === "reshared"} onClick={() => setGalleryTab("reshared")} className={`flex h-10 w-12 cursor-pointer items-center justify-center rounded-xl transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${galleryTab === "reshared" ? "bg-amber-100 text-amber-800" : "bg-white text-slate-500 hover:bg-slate-100"}`}>
                <Repeat2 size={19} aria-hidden="true" />
              </button>
            </div>

            {cannotViewPrivatePosts ? (
              <div className="rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center shadow-sm">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
                  <LockKeyhole size={25} aria-hidden="true" />
                </div>
                <h3 className="mt-4 font-semibold text-slate-800">
                  {userPostsProfile.followStatus === "Pending..."
                    ? "Follow request sent"
                    : "This account is private"}
                </h3>
                <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-slate-500">
                  {userPostsProfile.followStatus === "Pending..."
                    ? "Their posts will appear here if they approve your follow request."
                    : "Follow this account to request access to their posts and profile gallery."}
                </p>
              </div>
            ) : galleryTab === "reshared" && resharedLoading ? (
              <div className="flex justify-center rounded-2xl border border-slate-200 bg-white py-12">
                <span className="h-7 w-7 animate-spin rounded-full border-2 border-amber-200 border-t-amber-600" aria-label="Loading reshared posts" />
              </div>
            ) : visiblePosts.length > 0 ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
                {visiblePosts.map((post) => {
                  const media = galleryTab === "videos"
                    ? post.image?.find(isVideoMedia)
                    : post.image?.[0];
                  const isVideo = isVideoMedia(media);
                  return (
                    <article
                      key={post._id}
                      role="button"
                      tabIndex={0}
                      onClick={() => setSelectedPost(post)}
                      onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setSelectedPost(post); } }}
                      className="group relative aspect-square cursor-pointer overflow-hidden rounded-2xl bg-slate-200 shadow-sm ring-1 ring-slate-900/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                    >
                      {media ? (
                        isVideo ? (
                          <video src={media} muted playsInline className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                        ) : (
                          <img src={media} alt={post.title || "User post"} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                        )
                      ) : (
                        <div className="flex h-full items-center justify-center text-slate-400">
                          <ImageIcon size={34} aria-hidden="true" />
                        </div>
                      )}
                      <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-slate-950/75 via-slate-950/5 to-transparent p-3 opacity-100 transition-opacity duration-200 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 sm:p-4">
                        {galleryTab === "reshared" && <span className="mb-1 inline-flex items-center gap-1 text-[11px] font-semibold text-white"><Repeat2 size={13} aria-hidden="true" /> Reshared</span>}
                        <div className="flex items-center gap-3 text-xs font-semibold text-white">
                          <span className="inline-flex items-center gap-1.5"><Heart size={14} fill="currentColor" />{post.likes?.length || 0}</span>
                          {post.image?.length > 1 && <span>{post.image.length} photos</span>}
                        </div>
                      </div>
                      {post.image?.length > 1 && (
                        <span className={`absolute top-2 rounded-full bg-slate-950/55 px-2 py-1 text-[10px] font-semibold text-white backdrop-blur-sm ${isOwnProfile ? "left-2" : "right-2"}`}>
                          {post.image.length} items
                        </span>
                      )}
                      {isOwnProfile && (
                        <div className="pointer-events-auto absolute right-2 top-2 z-20 opacity-100 transition-opacity duration-150 sm:pointer-events-none sm:opacity-0 sm:group-hover:pointer-events-auto sm:group-hover:opacity-100 sm:group-focus-within:pointer-events-auto sm:group-focus-within:opacity-100" onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()}>
                          <User_menu_button
                            post={{ ...post, user_id: post.user_id || TargetUserId }}
                            showSaveOption={false}
                            variant="gallery"
                            onReshareChange={(isReshared, postId) => {
                              if (!isReshared && galleryTab === "reshared") {
                                setResharedPosts((current) => current.filter((item) => String(item._id) !== String(postId)));
                              }
                            }}
                            onDeleted={(deletedPostId) => {
                              setUserPostsProfile((current) => ({
                                ...current,
                                posts: (current.posts || []).filter((item) => String(item._id) !== String(deletedPostId)),
                                totalPosts: Math.max(0, (Number(current.totalPosts) || 0) - 1),
                              }));
                              setSelectedPost((current) => String(current?._id) === String(deletedPostId) ? null : current);
                            }}
                          />
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
                  <Camera size={26} aria-hidden="true" />
                </div>
                <h3 className="mt-4 font-semibold text-slate-800">{galleryTab === "videos" ? "No videos yet" : galleryTab === "reshared" ? "No reshared posts yet" : "No posts yet"}</h3>
                <p className="mt-1 text-sm text-slate-500">
                  {galleryTab === "videos"
                    ? "This profile has not shared any videos yet."
                    : galleryTab === "reshared"
                      ? "Posts this profile reshared will appear here."
                      : isOwnProfile ? "Share your first post to start building your gallery." : "This profile has not shared any posts yet."}
                </p>
              </div>
            )}
          </section>
        </div>
      </main>

      {profileImageOpen && userPostsProfile.image && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
          onMouseDown={(event) => { if (event.target === event.currentTarget) setProfileImageOpen(false); }}
        >
          <section role="dialog" aria-modal="true" aria-label={`${fullName}'s profile picture`} className="relative flex max-h-[94vh] max-w-[94vw] flex-col items-center">
            <button type="button" aria-label="Close profile picture" onClick={() => setProfileImageOpen(false)} className="absolute -right-3 -top-3 z-10 rounded-full bg-white p-2 text-slate-700 shadow-lg transition hover:bg-slate-100">
              <X size={20} aria-hidden="true" />
            </button>
            <img src={userPostsProfile.image} alt={`${fullName}'s profile picture`} referrerPolicy="no-referrer" className="max-h-[86vh] max-w-[94vw] rounded-xl object-contain shadow-2xl" />
            <p className="mt-3 text-sm font-medium text-white">{fullName}</p>
          </section>
        </div>
      )}

      {selectedPost && (() => {
        const postAuthor = selectedPost.userInfo || {
          _id: TargetUserId,
          firstname: userPostsProfile.firstname,
          lastname: userPostsProfile.lastname,
          image: userPostsProfile.image,
        };
        const postAuthorName = `${postAuthor.firstname || ""} ${postAuthor.lastname || ""}`.trim() || "SocialFirst user";
        const post = {
          ...selectedPost,
          user_id: selectedPost.user_id || TargetUserId,
          userInfo: postAuthor,
          likeCount: selectedPost.likeCount ?? selectedPost.likes?.length ?? 0,
          isLiked: selectedPost.isLiked ?? selectedPost.likes?.some((id) => String(id) === String(UserLoginId)),
        };
        return (
          <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/70 p-2 backdrop-blur-sm sm:p-5" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedPost(null); }}>
            <section role="dialog" aria-modal="true" aria-label="Post details" className="relative grid max-h-[94vh] w-full max-w-6xl overflow-hidden rounded-2xl bg-white shadow-2xl lg:grid-cols-[minmax(0,1.2fr)_minmax(360px,0.8fr)]">
              <button type="button" aria-label="Close post" onClick={() => setSelectedPost(null)} className="absolute right-3 top-3 z-20 rounded-full bg-white/95 p-2 text-slate-600 shadow hover:bg-white"><X size={20} /></button>
              <div className="flex min-h-[280px] min-w-0 items-center justify-center overflow-hidden bg-slate-950 lg:min-h-[650px]">
                {post.image?.length ? <Main_Media post={post} showDescription={false} /> : <div className="p-8 text-center text-slate-300">This post has no media.</div>}
              </div>
              <div className="flex max-h-[94vh] min-h-0 flex-col">
                <div className="border-b border-slate-100 p-5 pr-14">
                  <div className="flex items-center gap-3">
                    {postAuthor.image ? <img src={postAuthor.image} alt="" className="h-11 w-11 rounded-full object-cover" /> : <span className="flex h-11 w-11 items-center justify-center rounded-full bg-amber-50 text-amber-600"><UserRound size={20} /></span>}
                    <div><p className="font-semibold text-slate-900">{postAuthorName}</p><p className="text-xs text-slate-500">{selectedPost.createdAt ? new Date(selectedPost.createdAt).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" }) : "Recently"}{galleryTab === "reshared" ? ` · reshared by ${fullName}` : ""}</p></div>
                  </div>
                  {selectedPost.description && <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-slate-700">{selectedPost.description}</p>}
                </div>
                <div className="flex items-center justify-around border-b border-slate-100 px-3 py-3">
                  <User_like_Btn postId={post._id} likeCounts={post.likeCount} postLiked={post.isLiked} />
                  <button type="button" onClick={() => commentsSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })} className="flex min-w-20 flex-col items-center gap-1.5 rounded-lg py-1 text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300">
                    <MessageCircle size={18} aria-hidden="true" />
                    <span className="text-xs">Comments</span>
                  </button>
                  <User_Save_Btn postId={post._id} postOwnerId={post.user_id} isSaved={post.isSaved} hideForOwnPost />
                  <User_Share_Btn post={post} />
                </div>
                <div ref={commentsSectionRef} className="min-h-0 flex-1 overflow-y-auto"><User_comment postId={post._id} /></div>
              </div>
            </section>
          </div>
        );
      })()}

      {liveChatOpen && (
        <Chat_Messaging_Modal
          onclose={handleCloseChat}
          receiverId={TargetUserId}
          conversationId={profileConversationId}
          setUserChats={setUserChats}
          userChats={userChats}
          isLoading={chatLoading}
          receiverProfile={{
            image: userPostsProfile.image,
            firstname: userPostsProfile.firstname,
            lastname: userPostsProfile.lastname,
            online: userPostsProfile.isOnline,
          }}
        />
      )}

      {isFollowListOpen && (
        <FollowListModal
          userId={TargetUserId || UserLoginId}
          initialTab={followListTab}
          onClose={() => setIsFollowListOpen(false)}
        />
      )}
    </>
  );
};

export default User_Profile_Posts;


