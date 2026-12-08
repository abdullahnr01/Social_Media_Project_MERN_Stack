import { useContext, useEffect, useState } from "react";
import { FaBellSlash, FaHeart } from "react-icons/fa";
import { get_user_notification, mark_follow_requests_read } from "../API layer/api";
import { respond_user_follow_click } from "../API layer/user_follow_api";
import { WhiteScreenLoader } from "../Loader/white_bg_loader";
import socket from "../Socket/socket_io";
import { Image as ImageIcon, Video } from "lucide-react";
import { UserContext } from "../Context/context";

const NotificationPostPreview = ({ src, title }) => {
  const [failed, setFailed] = useState(false);
  const isVideo = typeof src === "string" && (/\.(mp4|webm|ogg)(?:[?#].*)?$/i.test(src) || /\/video\/upload\//i.test(src));

  if (!src || failed) {
    return (
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-400" aria-label="Post preview unavailable">
        {isVideo ? <Video size={19} aria-hidden="true" /> : <ImageIcon size={19} aria-hidden="true" />}
      </span>
    );
  }

  return isVideo ? (
    <video
      src={src}
      title={title || "Liked video"}
      muted
      playsInline
      preload="metadata"
      onError={() => setFailed(true)}
      className="h-12 w-12 shrink-0 rounded-lg bg-slate-100 object-cover"
    />
  ) : (
    <img
      src={src}
      alt={title || "Liked post"}
      onError={() => setFailed(true)}
      className="h-12 w-12 shrink-0 rounded-lg bg-slate-100 object-cover"
    />
  );
};

export const User_Notification = () => {
  const [request, setRequest] = useState([]);
  const [likes, setLikes] = useState([]);
  const [removingId, setRemovingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("all");
  const [dateRange, setDateRange] = useState("all");
  const { setPendingFollowRequestsCount } = useContext(UserContext);

  const handleGetAllNotification = async () => {
    try {
      setLoading(true);
      const { success, response } = await get_user_notification();
      if (success) {
        setRequest(response?.data?.data || []);
        const readResult = await mark_follow_requests_read();
        if (readResult?.success) setPendingFollowRequestsCount(0);
        setLikes((previous) => {
          const combined = new Map();
          [...(response?.data?.likes || []), ...previous].forEach((item) => {
            combined.set(item._id, item);
          });
          return [...combined.values()].sort(
            (first, second) => new Date(second.createdAt) - new Date(first.createdAt),
          );
        });
      }
    } catch (err) {
      console.error("Notification fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    handleGetAllNotification();
  }, [setPendingFollowRequestsCount]);

  useEffect(() => {
    const handleNewLikeNotification = (notification) => {
      setLikes((previous) => [
        notification,
        ...previous.filter((item) => item._id !== notification._id),
      ]);
    };

    socket.on("newPostLikeNotification", handleNewLikeNotification);
    return () => socket.off("newPostLikeNotification", handleNewLikeNotification);
  }, []);

  const respondFollowReq = async (targetId, action) => {
    const { success } = await respond_user_follow_click(targetId, action);
    if (success) {
      setPendingFollowRequestsCount((count) => Math.max(0, count - 1));
      setRemovingId(targetId);
      setTimeout(() => {
        setRequest((previous) =>
          previous.filter((item) => item.loginUser._id !== targetId),
        );
        setRemovingId(null);
      }, 300);
    }
  };

  const isInSelectedRange = (createdAt) => {
    if (dateRange === "all") return true;
    const days = dateRange === "24h" ? 1 : Number(dateRange);
    const timestamp = new Date(createdAt).getTime();
    return Number.isFinite(timestamp) && timestamp >= Date.now() - days * 24 * 60 * 60 * 1000;
  };

  const visibleNotifications = [
    ...(activeTab === "all" || activeTab === "requests"
      ? request.filter((item) => isInSelectedRange(item.createdAt)).map((item) => ({ type: "request", item }))
      : []),
    ...(activeTab === "all"
      ? likes.filter((item) => isInSelectedRange(item.createdAt)).map((item) => ({ type: "like", item }))
      : []),
  ].sort((first, second) => new Date(second.item.createdAt) - new Date(first.item.createdAt));

  if (loading) {
    return <WhiteScreenLoader message="Loading your notifications..." />;
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Notifications</h1>
        <p className="mt-1 text-sm text-gray-500">Follow requests and post likes</p>
      </div>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div role="tablist" aria-label="Notification type" className="inline-flex w-fit rounded-xl border border-slate-200 bg-slate-50 p-1">
          {[{ id: "all", label: "All" }, { id: "requests", label: "Requests" }].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${activeTab === tab.id ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}
            >
              {tab.label}
              {tab.id === "requests" && request.length > 0 && (
                <span className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold leading-none ${activeTab === "requests" ? "bg-amber-100 text-amber-800" : "bg-slate-200 text-slate-600"}`}>
                  {request.length > 99 ? "99+" : request.length}
                </span>
              )}
            </button>
          ))}
        </div>

        <label className="flex items-center gap-2 text-sm font-medium text-slate-500">
          <span>Filter:</span>
          <select
            value={dateRange}
            onChange={(event) => setDateRange(event.target.value)}
            aria-label="Filter notifications by date"
            className="cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-100"
          >
            <option value="all">Any time</option>
            <option value="24h">Last 24 hours</option>
            <option value="3">Last 3 days</option>
            <option value="7">Last 7 days</option>
          </select>
        </label>
      </div>

      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        {visibleNotifications.length > 0 ? (
          <>
            {visibleNotifications.map(({ type, item }) => type === "request" ? (
              <div
                key={`follow-${item._id}`}
                className={`border-b border-gray-100 p-5 transition-all duration-300 ${
                  removingId === item.loginUser._id
                    ? "translate-x-[150%] opacity-0"
                    : "translate-x-0 opacity-100"
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={item.loginUser?.image || "https://via.placeholder.com/120"}
                      alt=""
                      className="h-12 w-12 rounded-full border border-gray-300 object-cover"
                    />
                    <div>
                      <p className="text-sm font-semibold text-gray-800">
                        {item.loginUser?.firstname} {item.loginUser?.lastname}
                      </p>
                      <p className="text-xs text-gray-500">sent you a follow request</p>
                    </div>
                  </div>
                  <span className="whitespace-nowrap text-[11px] text-gray-400">
                    {new Date(item.createdAt).toLocaleString([], {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </span>
                </div>
                <div className="ml-[60px] mt-3 flex gap-2">
                  <button
                    className="rounded-full bg-green-500 px-5 py-1.5 text-xs text-white shadow-sm transition-all hover:bg-green-600"
                    onClick={() => respondFollowReq(item?.loginUser?._id, "accepted")}
                  >
                    Accept
                  </button>
                  <button
                    className="rounded-full bg-red-500 px-5 py-1.5 text-xs text-white shadow-sm transition-all hover:bg-red-600"
                    onClick={() => respondFollowReq(item?.loginUser?._id, "rejected")}
                  >
                    Reject
                  </button>
                </div>
              </div>
            ) : (() => {
              const actorName = [item.actor?.firstname, item.actor?.lastname]
                .filter(Boolean)
                .join(" ");
              const postImage = Array.isArray(item.post?.image)
                ? item.post.image[0]
                : item.post?.image;

              return (
                <div
                  key={`like-${item._id}`}
                  className="flex items-center justify-between gap-3 border-b border-gray-100 p-5 last:border-none"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <img
                      src={item.actor?.image || "https://via.placeholder.com/120"}
                      alt=""
                      className="h-12 w-12 shrink-0 rounded-full border border-gray-200 object-cover"
                    />
                    <div className="min-w-0">
                      <p className="text-sm text-gray-800">
                        <span className="font-semibold">{actorName || "Someone"}</span>{" "}
                        liked your post.
                      </p>
                      {item.post?.title && (
                        <p className="mt-1 truncate text-xs text-gray-500">{item.post.title}</p>
                      )}
                      <p className="mt-1 text-[11px] text-gray-400">
                        {new Date(item.createdAt).toLocaleString([], {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {postImage && <NotificationPostPreview src={postImage} title={item.post?.title} />}
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-red-50 text-red-500">
                      <FaHeart aria-hidden="true" />
                    </span>
                  </div>
                </div>
              );
            })())}
          </>
        ) : (
          <div className="flex flex-col items-center justify-center py-16 text-gray-400">
            <FaBellSlash className="mb-3 text-4xl" />
            <p className="text-sm">
              {dateRange !== "all"
                ? "No notifications in this time range."
                : activeTab === "requests"
                  ? "No follow requests."
                  : "No notifications yet."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
