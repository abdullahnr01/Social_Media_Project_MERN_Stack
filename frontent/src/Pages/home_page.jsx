import { useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ImagePlus, MessagesSquare } from "lucide-react";
import { all_data } from "../API layer/user_post_api";
import { UserContext } from "../Context/context";
import { WhiteScreenLoader } from "../Loader/white_bg_loader";
import PostCards from "../Components/Home/PostCards/PostCards_parent";
import User_comment from "../Components/Home/PostCards/user_comment";
import FeedSidebar from "../Components/Home/feed_sidebar";
import SuggestedUsersPanel from "../Components/Home/suggested_users_panel";

function Home() {
  const { AllPosts, setAllPosts } = useContext(UserContext);
  const [pageLoading, setPageLoading] = useState(true);
  const [commentbox, setCommentbox] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    const fetchHomeData = async () => {
      try {
        const { success, response, status } = await all_data();
        if (status === 401) { localStorage.removeItem("token"); navigate("/login"); return; }
        if (active && success) setAllPosts(response?.data?.data || []);
      } catch (error) { console.error(error); }
      finally { if (active) setPageLoading(false); }
    };
    fetchHomeData();
    return () => { active = false; };
  }, [navigate, setAllPosts]);

  if (pageLoading) return <WhiteScreenLoader />;

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50">
      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_250px] xl:grid-cols-[220px_minmax(0,660px)_280px] xl:gap-7">
          <FeedSidebar />
          <main className="mx-auto w-full min-w-0 max-w-2xl lg:max-w-none">
            <div className="space-y-5">
              {AllPosts.length === 0 ? (
                <section className="rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center shadow-sm sm:py-16">
                  <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-700"><MessagesSquare size={25} aria-hidden="true" /></span>
                  <h2 className="mt-4 text-lg font-bold text-slate-900">Your feed is quiet</h2>
                  <p className="mx-auto mt-1 max-w-sm text-sm leading-6 text-slate-500">Share a moment with your community or check back later for new posts.</p>
                  <button type="button" onClick={() => navigate("/create-post")} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#fbba00] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#e0a600]"><ImagePlus size={17} aria-hidden="true" /> Create a post</button>
                </section>
              ) : AllPosts.map((post, index) => (
                <article key={post._id || index} className="overflow-visible rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow duration-200 hover:shadow-md">
                  <PostCards post={post} index={index} hideOwnPostActions commentsOpen={commentbox === post._id} onCommentClick={() => setCommentbox((current) => current === post._id ? null : post._id)} />
                  <User_comment postId={post._id} isOpen={commentbox === post._id} />
                </article>
              ))}
            </div>
          </main>
          <SuggestedUsersPanel />
        </div>
      </div>
    </div>
  );
}

export default Home;
