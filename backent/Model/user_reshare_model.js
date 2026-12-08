const { Schema, model } = require("mongoose");

const userReshareSchema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "UserSignUp",
      required: true,
    },
    post: {
      type: Schema.Types.ObjectId,
      ref: "UserPost",
      required: true,
    },
  },
  { timestamps: true },
);

userReshareSchema.index({ user: 1, post: 1 }, { unique: true });
userReshareSchema.index({ user: 1, createdAt: -1 });

module.exports = model("UserReshare", userReshareSchema);
