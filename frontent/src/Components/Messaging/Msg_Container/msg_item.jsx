import React from "react";
import { useNavigate } from "react-router-dom";

const formatMessageTime = (dateString) => {
  if (!dateString) return "";
  try {
    return new Date(dateString).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
};

export const MessageItem = ({ msg, UserLoginId }) => {
  const navigate = useNavigate();
  if (!msg) return null;
  const time = formatMessageTime(msg.createdAt);
  const isMe = String(msg.senderId) === String(UserLoginId);
  const sharedPost = msg.messageType === "post_share" ? msg.sharedPost : null;
  const postOwner = sharedPost?.user_id;
  const media = Array.isArray(sharedPost?.image) ? sharedPost.image[0] : null;
  const video = typeof media === "string" && (/\.(mp4|webm|ogg)(?:[?#].*)?$/i.test(media) || /\/video\/upload\//i.test(media));
  const openSharedPost = () => {
    if (!sharedPost?._id) return;
    navigate(`/post/${encodeURIComponent(sharedPost._id)}`, { state: { post: sharedPost } });
  };

  return (
    <div className={`flex flex-col ${isMe ? "items-end" : "items-start"} w-full my-1 px-1`}>
      <div className={`flex flex-col ${isMe ? "items-end" : "items-start"} max-w-[70%]`}>
        {/* Chat Bubble */}
        {sharedPost ? (
          <button type="button" onClick={openSharedPost} className="w-full max-w-[280px] cursor-pointer overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-sm transition hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400">
            {media && (video
              ? <video src={media} muted playsInline preload="metadata" className="h-36 w-full bg-slate-100 object-cover" />
              : <img src={media} alt="" className="h-36 w-full bg-slate-100 object-cover" />)}
            <span className="block p-3">
              <span className="block truncate text-sm font-semibold text-slate-800">{sharedPost.title || "Shared post"}</span>
              <span className="mt-1 block truncate text-xs text-slate-500">by {[postOwner?.firstname, postOwner?.lastname].filter(Boolean).join(" ") || "SocialFirst user"}</span>
              <span className="mt-2 block text-xs font-semibold text-amber-700">View post</span>
            </span>
          </button>
        ) : <div
          className={`px-4 py-2 rounded-2xl text-sm font-medium leading-relaxed whitespace-pre-wrap shadow-sm inline-block ${
            isMe
              ? "bg-[#fbba00] text-white rounded-br-none" 
              : "bg-white text-slate-600 rounded-bl-none border border-slate-200"
          }`}
          style={{
            wordBreak: "break-all",
            overflowWrap: "anywhere"
          }}
        >
          {msg.text}
        </div>}

        {/* Time Stamp */}
        {time && (
          <span className="text-[10px] text-gray-400 mt-0.5 px-1 select-none">
            {time}
          </span>
        )}
      </div>
    </div>
  );
};
