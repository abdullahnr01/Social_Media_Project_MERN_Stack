import { useContext, useEffect, useState } from "react";
import { ArrowLeft, ImageOff } from "lucide-react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { get_post_detail_API } from "../API layer/user_post_api";
import PostCards from "../Components/Home/PostCards/PostCards_parent";
import User_comment from "../Components/Home/PostCards/user_comment";
import { WhiteScreenLoader } from "../Loader/white_bg_loader";
import { UserContext } from "../Context/context";

const PostDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { UserInfo } = useContext(UserContext);
  const cachedPost = String(location.state?.post?._id) === String(id) ? location.state.post : null;
  const cachedPostWithStats = cachedPost ? {
    ...cachedPost,
    likeCount: cachedPost.likeCount ?? cachedPost.likes?.length ?? 0,
    isLiked: cachedPost.isLiked ?? cachedPost.likes?.some((userId) => String(userId) === String(UserInfo?._id)) ?? false,
  } : null;
  const [post, setPost] = useState(cachedPostWithStats);
  const [loading, setLoading] = useState(!cachedPost);
  const [commentsOpen, setCommentsOpen] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const cached = String(location.state?.post?._id) === String(id) ? location.state.post : null;
    setPost(cached ? {
      ...cached,
      likeCount: cached.likeCount ?? cached.likes?.length ?? 0,
      isLiked: cached.isLiked ?? cached.likes?.some((userId) => String(userId) === String(UserInfo?._id)) ?? false,
    } : null);
    setLoading(!cached);
    setError("");
    get_post_detail_API(id).then((result) => {
      if (!active) return;
      if (result?.status === 401) {
        localStorage.removeItem("token");
        navigate("/login");
        return;
      }
      if (result?.success) setPost(result.response?.data?.data || null);
      else if (!cached || [403, 404].includes(result?.status)) {
        setPost(null);
        setError(result?.message || "This post is unavailable.");
      }
    }).catch((fetchError) => {
      if (active && !cached) setError("This post could not be loaded.");
      console.error("Post detail load error:", fetchError);
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id, navigate, location.state?.post, UserInfo?._id]);

  if (loading) return <WhiteScreenLoader message="Loading post..." />;

  if (error || !post) {
    return (
      <main className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-slate-50 px-4 py-10">
        <section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500"><ImageOff size={24} /></span>
          <h1 className="mt-4 text-xl font-bold text-slate-900">Post unavailable</h1>
          <p className="mt-2 text-sm text-slate-500">{error || "This post may have been removed or is no longer visible to you."}</p>
          <button type="button" onClick={() => navigate(-1)} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#fbba00] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#e0a600]"><ArrowLeft size={16} /> Go back</button>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-slate-50 px-3 py-6 sm:px-6 sm:py-10">
      <div className="mx-auto w-full max-w-2xl">
        <button type="button" onClick={() => navigate(-1)} className="mb-4 inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-white hover:text-slate-900"><ArrowLeft size={17} /> Back</button>
        <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <PostCards
            post={post}
            showFollowButton={false}
            hideOwnPostActions
            commentsOpen={commentsOpen}
            onCommentClick={() => setCommentsOpen((open) => !open)}
          />
          <User_comment postId={post._id} isOpen={commentsOpen} />
        </article>
      </div>
    </main>
  );
};

export default PostDetailPage;
