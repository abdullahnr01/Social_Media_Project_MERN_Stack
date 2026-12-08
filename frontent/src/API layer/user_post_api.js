import axios from "axios";
import { toast } from "react-toastify";

let API_Url = "http://localhost:9090";

export const get_saved_posts_API = async () => {
  try {
    const token = localStorage.getItem("token");
    const response = await axios.get(`${API_Url}/user_post/saved`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return { success: true, response, status: response.status };
  } catch (err) {
    return {
      success: false,
      response: err.response,
      status: err.response?.status,
      message: err.response?.data?.message || "Unable to load saved posts.",
    };
  }
};

export const save_post_API = async (postId) => {
  try {
    const token = localStorage.getItem("token");
    const response = await axios.put(
      `${API_Url}/user_post/${postId}/save`,
      {},
      { headers: { Authorization: `Bearer ${token}` } },
    );
    return { success: true, response, status: response.status };
  } catch (err) {
    return {
      success: false,
      response: err.response,
      status: err.response?.status,
      message: err.response?.data?.message || "Unable to save this post.",
    };
  }
};

export const unsave_post_API = async (postId) => {
  try {
    const token = localStorage.getItem("token");
    const response = await axios.delete(`${API_Url}/user_post/${postId}/save`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return { success: true, response, status: response.status };
  } catch (err) {
    return {
      success: false,
      response: err.response,
      status: err.response?.status,
      message: err.response?.data?.message || "Unable to remove this saved post.",
    };
  }
};

export const reshare_post_API = async (postId) => {
  try {
    const token = localStorage.getItem("token");
    const response = await axios.post(`${API_Url}/user_post/${postId}/reshare`, {}, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return { success: true, response, status: response.status };
  } catch (err) {
    return {
      success: false,
      response: err.response,
      status: err.response?.status,
      message: err.response?.data?.message || "Unable to reshare this post.",
    };
  }
};

export const unreshare_post_API = async (postId) => {
  try {
    const token = localStorage.getItem("token");
    const response = await axios.delete(`${API_Url}/user_post/${postId}/reshare`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return { success: true, response, status: response.status };
  } catch (err) {
    return {
      success: false,
      response: err.response,
      status: err.response?.status,
      message: err.response?.data?.message || "Unable to remove this reshare.",
    };
  }
};

export const get_reshared_posts_API = async (userId) => {
  try {
    const token = localStorage.getItem("token");
    const response = await axios.get(`${API_Url}/user_post/reshared/${userId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return { success: true, response, status: response.status };
  } catch (err) {
    return {
      success: false,
      response: err.response,
      status: err.response?.status,
      message: err.response?.data?.message || "Unable to load reshared posts.",
    };
  }
};


export const all_data = async () => {
  try {
    const Usertoken = localStorage.getItem("token");
    if (!Usertoken) {
      toast.error("You are not logged in.");
      navigate("/login");
      return { success: false, status: 401, response: null };
    }
    const response = await axios.get(
      "http://localhost:9090/user_post/getpostdata",

      {
        headers: {
          Authorization: `Bearer ${Usertoken}`,
        },
      },
    );

    console.log(response?.data)
    toast.success(response.data?.message);
    return { success: true, response: response, status: response.status };
  } catch (err) {
    console.error(`Get All Post data error ${err}`);
    if (err.response) {
      toast.error(err.response.data?.message);
      return {
        success: false,
        status: err.response.status,
        response: err.response,
      };
    }

    toast.error("Network error: Please check your internet connection.");
  }
};


export const get_single_post_API = async (id) => {
  try {
    const Usertoken = localStorage.getItem("token");
    const response = await axios.get(
      `${API_Url}/user_post/getsinglepost_data/${id}`,
      {
        headers: {
          Authorization: `Bearer ${Usertoken}`,
        },
      },
    );
    toast.success(response.data?.message);
    return { success: true, response: response, status: response.status };
  } catch (err) {
    console.error(`Post data error ${err}`);
    if (err.response) {
      toast.error(err.response.data?.message);
      return {
        success: false,
        status: err.response.status,
        response: err.response,
      };
    }

    toast.error("Network error: Please check your internet connection.");
  }
};

export const get_post_detail_API = async (id) => {
  try {
    const token = localStorage.getItem("token");
    const response = await axios.get(`${API_Url}/user_post/detail/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return { success: true, response, status: response.status };
  } catch (err) {
    return {
      success: false,
      response: err.response,
      status: err.response?.status,
      message: err.response?.data?.message || "Unable to load this post.",
    };
  }
}

export const get_user_Profile_OR_Posts_API = async (id) => {
  try {
    const Usertoken = localStorage.getItem("token");
    const response = await axios.get(
      `${API_Url}/user_post/userprofilewithposts/${id}`,
      {
        headers: {
          Authorization: `Bearer ${Usertoken}`,
        },
      },
    );
    toast.success(response.data?.message);
    // console.log(response?.data?.data)
    return { success: true, response: response, status: response.status };
  } catch (err) {
    console.error(`User Profile with Posts data error ${err}`);
    if (err.response) {
      toast.error(err.response.data?.message);
      return {
        success: false,
        status: err.response.status,
        response: err.response,
      };
    }

    toast.error("Network error: Please check your internet connection.");
  }
};

export const user_post_API = async (data) => {
  try {
    const Usertoken = localStorage.getItem("token");
    const response = await axios.post(`${API_Url}/user_post/postdata`, data, {
      headers: {
        "Content-Type": "multipart/form-data",
        Authorization: `Bearer ${Usertoken}`,
      },
    });
    toast.success(response.data?.message);
    return { success: true, response: response, status: response.status };
  } catch (err) {
    console.error(`Post data error ${err}`);
    if (err.response) {
      toast.error(err.response.data?.message);
      return {
        success: false,
        status: err.response.status,
        response: err.response,
      };
    }

    toast.error("Network error: Please check your internet connection.");
  }
};

export const user_edit_post_API = async (postId, data) => {
  try {
    const Usertoken = localStorage.getItem("token");
    const response = await axios.patch(
      `${API_Url}/user_post/${postId}/edit_post`,
      data,
      {
        headers: {
          "Content-Type": "multipart/form-data",
          Authorization: `Bearer ${Usertoken}`,
        },
      },
    );
    toast.success(response.data?.message);
    return { success: true, response: response, status: response.status };
  } catch (err) {
    console.error(`Post Edit error ${err}`);
    if (err.response) {
      toast.error(err.response.data?.message);
      return {
        success: false,
        status: err.response.status,
        response: err.response,
      };
    }

    toast.error("Network error: Please check your internet connection.");
  }
};
