import React from "react";
import { useNavigate } from "react-router-dom";

export const Name = () => {
  const navigate = useNavigate();

  return (
    <div className="flex shrink-0 items-center pr-0 md:pr-2">
      {/* Brand Logo */}
      <h1
        onClick={() => navigate("/home")}
        className="cursor-pointer select-none text-lg font-bold text-white transition-opacity hover:opacity-90 sm:text-xl md:text-2xl"
      >
        SocialFirst
      </h1>
    </div>
  );
};
