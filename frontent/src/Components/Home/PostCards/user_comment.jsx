import { useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Formik, Form, Field, ErrorMessage } from "formik";
import * as Yup from "yup";
import { format } from "timeago.js";
import { UserRound } from "lucide-react";
import { UserContext } from "../../../Context/context";
import {
  All_CommentGets,
  All_Comment_Reply_Gets,
  user_comment_post,
  user_comment_reply_post,
} from "../../../API layer/api";
import socket from "../../../Socket/socket_io";

const Avatar = ({ image, name, size = "h-9 w-9" }) => (
  <span className={`flex ${size} shrink-0 items-center justify-center overflow-hidden rounded-full bg-amber-50 text-amber-600 ring-1 ring-slate-200`}>
    {image ? <img src={image} alt={name || ""} referrerPolicy="no-referrer" className="h-full w-full object-cover" /> : <UserRound size={18} />}
  </span>
);

const CommentForm = ({ name, placeholder, buttonText, onSubmit }) => (
  <Formik initialValues={{ [name]: "" }} validationSchema={Yup.object({ [name]: Yup.string().required(`${buttonText} cannot be empty`) })} onSubmit={onSubmit}>
    {({ isSubmitting, handleSubmit, setFieldValue }) => (
      <Form onSubmit={handleSubmit} className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <Field name={name} placeholder={placeholder} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:border-amber-400 focus:ring-2 focus:ring-amber-100" onChange={(event) => { let value = event.target.value; if (value === " ") return; value = value.replace(/\s{2,}/g, " "); setFieldValue(name, value); }} />
          <ErrorMessage name={name} component="p" className="ml-2 mt-1 text-xs text-red-600" />
        </div>
        <button type="submit" disabled={isSubmitting} className="rounded-xl bg-[#fbba00] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#e0a600] disabled:opacity-60">{isSubmitting ? "Sending..." : buttonText}</button>
      </Form>
    )}
  </Formik>
);

function User_comment({ postId, isOpen = true }) {
  const { UserInfo } = useContext(UserContext);
  const navigate = useNavigate();
  const [comments, setComments] = useState([]);
  const [replies, setReplies] = useState({});
  const [replyInput, setReplyInput] = useState(null);
  const [repliesOpen, setRepliesOpen] = useState(null);

  useEffect(() => {
    if (!isOpen || !postId) return;
    let active = true;
    All_CommentGets(postId).then(({ success, response, status } = {}) => {
      if (status === 401) { localStorage.removeItem("token"); navigate("/login"); return; }
      if (active && success) setComments(response?.data || []);
    }).catch((error) => console.error("Get comments error:", error));
    return () => { active = false; };
  }, [isOpen, postId, navigate]);

  useEffect(() => {
    const onComment = (data) => {
      const comment = data?.comment;
      if (String(comment?.postId) !== String(postId) || !comment?._id) return;
      setComments((current) => current.some((item) => item._id === comment._id) ? current : [comment, ...current]);
    };
    const onReply = (data) => {
      const reply = data?.data;
      const id = reply?.commentId;
      if (!id || !reply?._id) return;
      setReplies((current) => ({ ...current, [id]: current[id]?.some((item) => item._id === reply._id) ? current[id] : [reply, ...(current[id] || [])] }));
    };
    socket.on("newCommentAdded", onComment);
    socket.on("commentReplyAdded", onReply);
    return () => { socket.off("newCommentAdded", onComment); socket.off("commentReplyAdded", onReply); };
  }, [postId]);

  const handleSubmit = async (values, { resetForm }) => {
    const { success, response, status } = await user_comment_post({ ...values, PostId: postId }) || {};
    if (status === 401) { localStorage.removeItem("token"); navigate("/login"); return; }
    const comment = response?.data?.comment;
    if (success) { resetForm(); if (comment?._id) setComments((current) => current.some((item) => item._id === comment._id) ? current : [comment, ...current]); }
  };

  const handleReply = async (values, { resetForm }, commentId) => {
    const { success, response, status } = await user_comment_reply_post({ ...values, commentId }) || {};
    if (status === 401) { localStorage.removeItem("token"); navigate("/login"); return; }
    if (!success) return;
    const reply = response?.data?.data;
    resetForm(); setReplyInput(null); setRepliesOpen(commentId);
    if (reply?._id) setReplies((current) => ({ ...current, [commentId]: current[commentId]?.some((item) => item._id === reply._id) ? current[commentId] : [reply, ...(current[commentId] || [])] }));
  };

  const loadReplies = async (commentId) => {
    const result = await All_Comment_Reply_Gets(commentId);
    if (result?.status === 401) { localStorage.removeItem("token"); navigate("/login"); return; }
    if (result?.success) setReplies((current) => ({ ...current, [commentId]: result.response?.data || [] }));
  };

  if (!isOpen) return null;
  const fullName = `${UserInfo?.firstname || ""} ${UserInfo?.lastname || ""}`.trim() || "Your profile";
  return (
    <section className="border-t border-slate-100 bg-slate-50/60 px-4 py-4 sm:px-5" aria-label="Comments">
      <CommentForm name="comment" placeholder="Write a comment..." buttonText="Send" onSubmit={handleSubmit} />
      <div className="mt-4 max-h-[min(42vh,440px)] space-y-3 overflow-y-auto">
        {comments.length ? comments.map((comment) => (
          <article key={comment._id} className="flex items-start gap-3">
            <Avatar image={comment.userId?.image} name={comment.userId?.firstname} />
            <div className="min-w-0 flex-1">
              <div className="rounded-2xl border border-slate-200/80 bg-white px-3.5 py-3">
                <div className="flex items-center justify-between gap-3"><p className="truncate text-sm font-semibold text-slate-800">{comment.userId?.firstname || "SocialFirst user"}</p><time className="shrink-0 text-[11px] text-slate-400">{format(comment.createdAt)}</time></div>
                <p className="mt-1 whitespace-pre-wrap text-sm leading-5 text-slate-700">{comment.comment}</p>
                <div className="mt-2 flex gap-4 text-xs font-medium text-slate-500">
                  <button type="button" className="hover:text-amber-700" onClick={() => { if (repliesOpen === comment._id) setRepliesOpen(null); else { setRepliesOpen(comment._id); loadReplies(comment._id); } }}>{repliesOpen === comment._id ? "Hide replies" : "View replies"}</button>
                  <button type="button" className="hover:text-amber-700" onClick={() => setReplyInput(replyInput === comment._id ? null : comment._id)}>Reply</button>
                </div>
              </div>
              {replyInput === comment._id && <div className="mt-2"><CommentForm name="reply" placeholder={`Reply to ${comment.userId?.firstname || "user"}...`} buttonText="Reply" onSubmit={(values, actions) => handleReply(values, actions, comment._id)} /></div>}
              {repliesOpen === comment._id && <div className="mt-3 space-y-2 border-l-2 border-amber-200 pl-3">{replies[comment._id]?.length ? replies[comment._id].map((reply) => <div key={reply._id} className="flex items-start gap-2.5"><Avatar image={reply.userId?.image} name={reply.userId?.firstname} size="h-7 w-7" /><div className="min-w-0 flex-1 rounded-xl bg-white px-3 py-2 ring-1 ring-slate-200/80"><div className="flex items-center justify-between gap-2"><p className="text-xs font-semibold text-slate-800">{reply.userId?.firstname || "Unknown user"}</p><time className="text-[10px] text-slate-400">{format(reply.createdAt)}</time></div><p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{reply.commentReply}</p></div></div>) : <p className="text-xs text-slate-500">No replies yet.</p>}</div>}
            </div>
          </article>
        )) : <p className="rounded-xl border border-dashed border-slate-200 bg-white px-4 py-5 text-center text-sm text-slate-500">No comments yet. Start the conversation.</p>}
      </div>
    </section>
  );
}

export default User_comment;
