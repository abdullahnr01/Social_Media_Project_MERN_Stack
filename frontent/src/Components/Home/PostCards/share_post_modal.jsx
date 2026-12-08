import { useContext, useEffect, useState } from "react";
import { LockKeyhole, Search, Send, UserRound, Video, X } from "lucide-react";
import { UserContext } from "../../../Context/context";
import { getSearchUserProfile } from "../../../API layer/user_search_api";
import { user_get_all_conversion_API, user_live_chat_Post_API } from "../../../API layer/user_live_chat_api";
import { useNavigate } from "react-router-dom";

const isVideo = (url) => typeof url === "string" && (/\.(mp4|webm|ogg)(?:[?#].*)?$/i.test(url) || /\/video\/upload\//i.test(url));

const SharePostModal = ({ post, onClose }) => {
  const { UserInfo } = useContext(UserContext);
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState([]);
  const [recentUsers, setRecentUsers] = useState([]);
  const [recentLoading, setRecentLoading] = useState(true);
  const [loading, setLoading] = useState(false);
  const [sendingId, setSendingId] = useState(null);
  const [sentIds, setSentIds] = useState(() => new Set());
  const [error, setError] = useState("");
  const media = Array.isArray(post?.image) ? post.image[0] : post?.image;
  const authorName = `${post?.userInfo?.firstname || ""} ${post?.userInfo?.lastname || ""}`.trim() || "SocialFirst user";

  useEffect(() => {
    let active = true;
    user_get_all_conversion_API().then((result) => {
      if (!active) return;
      if (result?.status === 401) {
        localStorage.removeItem("token");
        navigate("/login");
        return;
      }
      const uniqueUsers = new Map();
      (result?.response?.data?.data || []).forEach((conversation) => {
        const otherUser = conversation.participants?.find((participant) => String(participant?._id) !== String(UserInfo?._id));
        if (otherUser?._id) uniqueUsers.set(String(otherUser._id), otherUser);
      });
      setRecentUsers([...uniqueUsers.values()].slice(0, 10));
    }).finally(() => { if (active) setRecentLoading(false); });
    return () => { active = false; };
  }, [UserInfo?._id, navigate]);

  useEffect(() => {
    const cleanQuery = query.trim();
    if (cleanQuery.length < 2) {
      setUsers([]);
      setLoading(false);
      return undefined;
    }

    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError("");
      const result = await getSearchUserProfile(cleanQuery);
      if (!active) return;
      if (result?.status === 401) {
        localStorage.removeItem("token");
        navigate("/login");
        return;
      }
      setUsers((result?.response?.data?.Users_Ids || []).filter((user) => String(user._id) !== String(UserInfo?._id)));
      setLoading(false);
    }, 300);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, UserInfo?._id, navigate]);

  const sendPost = async (user) => {
    if (!post?._id || sendingId || user.isPrivate) return;
    setSendingId(user._id);
    setError("");
    const result = await user_live_chat_Post_API(user._id, "Shared a post", post._id);
    if (result?.status === 401) {
      localStorage.removeItem("token");
      navigate("/login");
      return;
    }
    if (result?.success) {
      setSentIds((previous) => new Set(previous).add(String(user._id)));
    } else {
      setError(result?.status === 403
        ? (user.isPrivate ? "This private account does not accept messages." : "This private post can only be shared with followers approved by the account owner.")
        : result?.response?.data?.message || "Couldn't share this post. Please try again.");
    }
    setSendingId(null);
  };

  const cleanQuery = query.trim().toLowerCase();
  const visibleUsers = cleanQuery.length < 2
    ? recentUsers.filter((user) => `${user.firstname || ""} ${user.lastname || ""}`.toLowerCase().includes(cleanQuery))
    : users;

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/55 p-3 backdrop-blur-sm sm:p-5" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="share-post-title" className="w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
        <header className="flex items-start justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
          <div>
            <h2 id="share-post-title" className="text-lg font-bold text-slate-900">Share post</h2>
            <p className="mt-0.5 text-sm text-slate-500">Send this post in a message.</p>
          </div>
          <button type="button" aria-label="Close share dialog" onClick={onClose} className="rounded-full p-2 text-slate-500 transition hover:bg-slate-100"><X size={19} /></button>
        </header>

        <div className="p-5 sm:p-6">
          <div className="mb-4 flex overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
            <div className="flex h-20 w-24 shrink-0 items-center justify-center overflow-hidden bg-slate-200">
              {media ? isVideo(media)
                ? <video src={media} muted playsInline className="h-full w-full object-cover" />
                : <img src={media} alt="" className="h-full w-full object-cover" />
                : <Video size={22} className="text-slate-400" />}
            </div>
            <div className="min-w-0 p-3">
              <p className="truncate text-sm font-semibold text-slate-800">{post?.title || "Post"}</p>
              <p className="mt-1 truncate text-xs text-slate-500">by {authorName}</p>
            </div>
          </div>

          <label className="relative block">
            <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search people..." className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:border-amber-400 focus:ring-2 focus:ring-amber-100" />
          </label>

          {error && <p role="alert" className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</p>}

          <div className="mt-3 max-h-64 overflow-y-auto">
            {loading ? <p className="py-6 text-center text-sm text-slate-500">Searching people...</p>
              : cleanQuery.length < 2 && recentLoading ? <p className="py-6 text-center text-sm text-slate-500">Loading recent chats...</p>
                : visibleUsers.length === 0 ? <p className="py-6 text-center text-sm text-slate-500">{cleanQuery.length >= 2 ? "No people found." : "No recent chats yet. Search for someone to share with."}</p>
                  : <>
                    {cleanQuery.length < 2 && <p className="px-2 pb-1 pt-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">Recent chats</p>}
                    {visibleUsers.map((user) => {
                    const fullName = `${user.firstname || ""} ${user.lastname || ""}`.trim() || "SocialFirst user";
                    const sent = sentIds.has(String(user._id));
                    const privateRecipient = Boolean(user.isPrivate);
                    return (
                      <div key={user._id} className="flex items-center gap-3 rounded-xl px-2 py-2.5 transition hover:bg-slate-50">
                        {user.image ? <img src={user.image} alt="" referrerPolicy="no-referrer" className="h-10 w-10 shrink-0 rounded-full object-cover" /> : <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-700"><UserRound size={18} /></span>}
                        <span className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-800">{fullName}</span>
                        <button type="button" disabled={Boolean(sendingId) || sent || privateRecipient} title={privateRecipient ? "This private account does not accept messages" : undefined} onClick={() => sendPost(user)} className={`inline-flex h-9 min-w-20 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition disabled:cursor-not-allowed ${sent ? "bg-emerald-50 text-emerald-700" : "bg-[#fbba00] text-white hover:bg-[#e0a600] disabled:opacity-60"}`}>
                          {sent ? "Sent" : privateRecipient ? <><LockKeyhole size={13} aria-hidden="true" /> Private</> : sendingId === user._id ? "Sending..." : <><Send size={13} aria-hidden="true" /> Send</>}
                        </button>
                      </div>
                    );
                    })}
                  </>}
          </div>
        </div>
      </section>
    </div>
  );
};

export default SharePostModal;
