import { useState } from "react";
import { FaShare } from "react-icons/fa";
import SharePostModal from "./share_post_modal";

const User_Share_Btn = ({ post }) => {
  const [shareOpen, setShareOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        aria-label="Share post in a message"
        onClick={() => setShareOpen(true)}
        disabled={!post?._id}
        className="flex min-w-20 cursor-pointer flex-col items-center gap-1.5 rounded-lg py-1 text-slate-500 transition hover:text-amber-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <FaShare className="text-lg" aria-hidden="true" />
        <span className="text-xs">Share</span>
      </button>
      {shareOpen && <SharePostModal post={post} onClose={() => setShareOpen(false)} />}
    </>
  );
};

export default User_Share_Btn;
