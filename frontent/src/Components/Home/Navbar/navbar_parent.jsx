import { useContext, useEffect } from "react";
import { UserContext } from "../../../Context/context";
import SearchBar from "../../Search_bar/nav_seach_bar";
import { Name } from "./name";
import { Nav_Actions } from "./nav_action_btn";
import { Nav_User_Profile_Btn } from "./user_profile_btn";

const Navbar = () => {
  const { UserInfo, UserInfofetch } = useContext(UserContext);

  useEffect(() => {
    UserInfofetch();
  }, [UserInfofetch]);

  return (
    <nav className="sticky top-0 z-50 w-full bg-[#fbba00] shadow-md">
      <div className="mx-auto max-w-7xl px-3 sm:px-4 lg:px-8">
        <div className="flex min-h-16 flex-wrap items-center justify-between gap-x-2 gap-y-2 py-2 md:flex-nowrap md:py-0">
          <Name />
          <div className="order-3 w-full md:order-none md:w-auto md:flex-1 md:px-5">
            <SearchBar />
          </div>
          <div className="order-2 flex shrink-0 items-center gap-1 sm:gap-3 md:order-none md:gap-5">
            <Nav_Actions />
            <Nav_User_Profile_Btn UserInfo={UserInfo} />
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
