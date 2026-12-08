import {
  BrowserRouter as Router,
  Routes,
  Route,
  useLocation,
  Outlet,
  Navigate,
} from "react-router-dom";
//
import CreatePosts from "../Components/Post_CRUD/create_posts";
import Home from "../Pages/home_page";
import Login from "../Pages/login_page";
import SignUp from "../Pages/signup_page";
import ForgotPassword from "../Pages/forgot_password_page";
import Navbar from "../Components/Home/Navbar/navbar_parent";
import EditProfile from "../Pages/user_edit_profile_page";
import EditPost from "../Components/Post_CRUD/edit_posts";
import User_Posts_Profile from "../Pages/user_posts_profile_page";

//
import ProtectedRoute from "./Protected Route/protected";
import PublicRoute from "./Protected Route/public_route";
import UserAllMessaging from "../Pages/user_messaging_page";
import { User_Notification } from "../Pages/user_notification_page";
import { CircleLoader } from "../Loader/circle_loader";
import SettingsPage from "../Pages/settings_page";
import SavedPostsPage from "../Pages/saved_posts_page";
import PostDetailPage from "../Pages/post_detail_page";


//

function AllRouters() {
  const location = useLocation();

  const hidenavbar =
    location.pathname === "/login" || location.pathname === "/signup";

  return (
    <>
      <Routes>
        <Route element={<PublicRoute />}>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<SignUp />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route
            element={
              <>
                <Navbar />
                <Outlet />
              </>
            }
          >
            <Route path="/" element={<Navigate to="/home" replace />} />
            <Route path="/home" element={<Home />} />
            <Route path="/post/:id" element={<PostDetailPage />} />
            <Route path="/edit-profile" element={<EditProfile />} />
            <Route path="/create-post" element={<CreatePosts />} />
            <Route path="/edit-post/:id" element={<EditPost />} />
            <Route
              path="/user_profile_posts"
              element={<User_Posts_Profile />}
            />
            <Route path="/messaging" element={<UserAllMessaging />} />
            <Route path="/notifications" element={<User_Notification />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/saved" element={<SavedPostsPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/home" replace />} />

          <Route path="/test" element={<CircleLoader />} />
        </Route>
      </Routes>
    </>
  );
}

export default AllRouters;
