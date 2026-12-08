import { useContext } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { FaBell, FaHome, FaPaperPlane } from "react-icons/fa";
import { UserContext } from "../../../Context/context";

const actions = [
  { path: "/home", label: "Home", Icon: FaHome },
  { path: "/messaging", label: "Messages", Icon: FaPaperPlane },
  { path: "/notifications", label: "Notification", Icon: FaBell },
];

export const Nav_Actions = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { unreadMessagesCount, pendingFollowRequestsCount } = useContext(UserContext);

  return (
    <div className="flex items-center gap-0.5 sm:gap-1">
      {actions.map(({ path, label, Icon }) => {
        const isActive = pathname === path || pathname.startsWith(`${path}/`);
        return (
          <button
            key={path}
            type="button"
            aria-label={label === "Messages" && unreadMessagesCount > 0
              ? `${label}, ${unreadMessagesCount} unread`
              : label === "Notification" && pendingFollowRequestsCount > 0
                ? `${label}, ${pendingFollowRequestsCount} pending follow requests`
                : label}
            aria-current={isActive ? "page" : undefined}
            title={label}
            onClick={() => navigate(path)}
            className={`relative flex h-12 min-w-10 cursor-pointer flex-col items-center justify-center gap-0.5 px-1 text-white transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 md:h-16 md:min-w-[68px] md:px-2 ${isActive ? "after:absolute after:bottom-0 after:left-2 after:right-2 after:h-[3px] after:rounded-t-full after:bg-white after:content-['']" : ""}`}
          >
            <span className="relative">
              <Icon className="text-lg md:text-xl" aria-hidden="true" />
              {label === "Messages" && unreadMessagesCount > 0 && (
                <span className="absolute -right-3 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full border border-[#fbba00] bg-red-600 px-1 text-[9px] font-bold leading-none text-white">
                  {unreadMessagesCount > 99 ? "99+" : unreadMessagesCount}
                </span>
              )}
              {label === "Notification" && pendingFollowRequestsCount > 0 && (
                <span className="absolute -right-3 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full border border-[#fbba00] bg-red-600 px-1 text-[9px] font-bold leading-none text-white">
                  {pendingFollowRequestsCount > 99 ? "99+" : pendingFollowRequestsCount}
                </span>
              )}
            </span>
            <span className="hidden whitespace-nowrap text-[11px] font-medium md:block">{label}</span>
          </button>
        );
      })}
    </div>
  );
};
