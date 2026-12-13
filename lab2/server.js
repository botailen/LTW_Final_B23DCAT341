"use strict";

const express = require("express");
const cors = require("cors");
const session = require("express-session");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const { connectDB, getIsConnected, MONGO_URL } = require("./db/dbConnect");
const User = require("./db/userModel");
const Photo = require("./db/photoModel");
const SchemaInfo = require("./db/schemaInfo");
const models = require("./modelData/models");

const app = express();
const PORT = process.env.PORT || 3001;

const imagesDir = path.join(__dirname, "images");
if (!fs.existsSync(imagesDir)) {
  fs.mkdirSync(imagesDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, imagesDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || "") || ".jpg";
    const uniqueName = `U${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, uniqueName);
  },
});
const upload = multer({ storage });

// Middleware
app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.use(express.json());
app.use(
  session({
    secret: process.env.SESSION_SECRET || "photo-sharing-secret-key",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
    },
  })
);

// Serve static photo images
app.use("/images", express.static(imagesDir));

/**
 * URL /admin/login - Authenticate user and create session.
 */
app.post("/admin/login", async (req, res) => {
  const { login_name, password } = req.body || {};

  if (typeof login_name !== "string" || login_name.trim().length === 0) {
    return res.status(400).send("login_name is required");
  }
  if (typeof password !== "string" || password.length === 0) {
    return res.status(400).send("password is required");
  }

  const trimmedLogin = login_name.trim();

  if (getIsConnected()) {
    try {
      const user = await User.findOne({ login_name: trimmedLogin }).lean();
      if (!user || user.password !== password) {
        return res.status(400).send("Invalid login_name or password");
      }

      const sessionUser = {
        _id: user._id.toString(),
        first_name: user.first_name,
        last_name: user.last_name,
        login_name: user.login_name,
      };
      req.session.user = sessionUser;
      return res.status(200).json(sessionUser);
    } catch (err) {
      return res.status(500).send("Server error: " + err.message);
    }
  } else {
    const user = models.findUserByLoginName(trimmedLogin);
    if (!user || user.password !== password) {
      return res.status(400).send("Invalid login_name or password");
    }

    const sessionUser = {
      _id: user._id,
      first_name: user.first_name,
      last_name: user.last_name,
      login_name: user.login_name,
    };
    req.session.user = sessionUser;
    return res.status(200).json(sessionUser);
  }
});

/**
 * URL /admin/logout - Destroy the current user session.
 */
app.post("/admin/logout", (req, res) => {
  if (!req.session || !req.session.user) {
    return res.status(400).send("No user is currently logged in");
  }

  req.session.destroy((err) => {
    if (err) {
      return res.status(500).send("Failed to log out: " + err.message);
    }
    res.clearCookie("connect.sid");
    return res.status(200).send("Logged out successfully");
  });
});

/**
 * URL /user - Register a new user.
 */
app.post("/user", async (req, res) => {
  const {
    login_name,
    password,
    first_name,
    last_name,
    location = "",
    description = "",
    occupation = "",
  } = req.body || {};

  if (typeof login_name !== "string" || login_name.trim().length === 0) {
    return res.status(400).send("login_name is required and cannot be empty");
  }
  if (typeof password !== "string" || password.length === 0) {
    return res.status(400).send("password is required and cannot be empty");
  }
  if (typeof first_name !== "string" || first_name.trim().length === 0) {
    return res.status(400).send("first_name is required and cannot be empty");
  }
  if (typeof last_name !== "string" || last_name.trim().length === 0) {
    return res.status(400).send("last_name is required and cannot be empty");
  }

  const trimmedLogin = login_name.trim();
  const trimmedFirst = first_name.trim();
  const trimmedLast = last_name.trim();

  if (getIsConnected()) {
    try {
      const existingUser = await User.findOne({ login_name: trimmedLogin }).lean();
      if (existingUser) {
        return res
          .status(400)
          .send(`login_name "${trimmedLogin}" already exists`);
      }

      const newUser = await User.create({
        login_name: trimmedLogin,
        password,
        first_name: trimmedFirst,
        last_name: trimmedLast,
        location: typeof location === "string" ? location : "",
        description: typeof description === "string" ? description : "",
        occupation: typeof occupation === "string" ? occupation : "",
      });

      return res.status(200).json({
        _id: newUser._id,
        login_name: newUser.login_name,
        first_name: newUser.first_name,
        last_name: newUser.last_name,
        location: newUser.location,
        description: newUser.description,
        occupation: newUser.occupation,
      });
    } catch (err) {
      if (err.code === 11000) {
        return res
          .status(400)
          .send(`login_name "${trimmedLogin}" already exists`);
      }
      return res.status(400).send(err.message);
    }
  } else {
    const existingUser = models.findUserByLoginName(trimmedLogin);
    if (existingUser) {
      return res
        .status(400)
        .send(`login_name "${trimmedLogin}" already exists`);
    }

    const newUser = models.addUser({
      login_name: trimmedLogin,
      password,
      first_name: trimmedFirst,
      last_name: trimmedLast,
      location: typeof location === "string" ? location : "",
      description: typeof description === "string" ? description : "",
      occupation: typeof occupation === "string" ? occupation : "",
    });

    return res.status(200).json({
      _id: newUser._id,
      login_name: newUser.login_name,
      first_name: newUser.first_name,
      last_name: newUser.last_name,
      location: newUser.location,
      description: newUser.description,
      occupation: newUser.occupation,
    });
  }
});

/**
 * Auth middleware: reject all other requests with 401 if no user is logged in.
 */
function requireAuth(req, res, next) {
  if (!req.session || !req.session.user) {
    return res.status(401).send("Unauthorized: Please login first");
  }
  return next();
}

app.use(requireAuth);

/**
 * URL /admin/session - Return currently logged-in user from session.
 */
app.get("/admin/session", (req, res) => {
  return res.status(200).json(req.session.user);
});

/**
 * URL /test/info - Return the SchemaInfo object.
 */
app.get("/test/info", async (req, res) => {
  if (getIsConnected()) {
    try {
      const info = await SchemaInfo.findOne({}).lean();
      if (!info) {
        return res
          .status(400)
          .send("SchemaInfo not found. Please run dbLoad.js first.");
      }
      return res.status(200).json(info);
    } catch (err) {
      return res.status(500).send("Server error: " + err.message);
    }
  } else {
    // Memory fallback
    const info = models.schemaInfo();
    return res.status(200).json(info);
  }
});

/**
 * URL /user/list - Return list of users with only (_id, first_name, last_name).
 */
app.get("/user/list", async (req, res) => {
  if (getIsConnected()) {
    try {
      const users = await User.find({}, "_id first_name last_name").lean();
      return res.status(200).json(users);
    } catch (err) {
      return res.status(500).send("Server error: " + err.message);
    }
  } else {
    // Memory fallback: subset fields to only (_id, first_name, last_name)
    const rawUsers = models.userListModel();
    const users = rawUsers.map((u) => ({
      _id: u._id,
      first_name: u.first_name,
      last_name: u.last_name,
    }));
    return res.status(200).json(users);
  }
});

/**
 * URL /user/counts - Return photo and comment counts for each user (for extra credit bubbles).
 */
app.get("/user/counts", async (req, res) => {
  if (getIsConnected()) {
    try {
      const allUsers = await User.find({}, "_id").lean();
      const allPhotos = await Photo.find({}, "user_id comments.user_id").lean();

      const counts = {};
      allUsers.forEach((u) => {
        counts[u._id.toString()] = { photos: 0, comments: 0 };
      });

      allPhotos.forEach((photo) => {
        const uid = photo.user_id?.toString();
        if (uid && counts[uid]) {
          counts[uid].photos += 1;
        }
        (photo.comments || []).forEach((c) => {
          const cuid = c.user_id?.toString();
          if (cuid && counts[cuid]) {
            counts[cuid].comments += 1;
          }
        });
      });

      return res.status(200).json(counts);
    } catch (err) {
      return res.status(500).send("Server error: " + err.message);
    }
  } else {
    // Memory fallback
    const rawUsers = models.userListModel();
    const counts = {};
    rawUsers.forEach((u) => {
      counts[u._id] = { photos: 0, comments: 0 };
    });

    rawUsers.forEach((u) => {
      const photos = models.photoOfUserModel(u._id);
      counts[u._id].photos = photos.length;
    });

    rawUsers.forEach((u) => {
      const photos = models.photoOfUserModel(u._id);
      photos.forEach((p) => {
        (p.comments || []).forEach((c) => {
          const commenterId = c.user?._id;
          if (commenterId && counts[commenterId]) {
            counts[commenterId].comments += 1;
          }
        });
      });
    });

    return res.status(200).json(counts);
  }
});

/**
 * URL /commentsOfUser/:id - Return all comments authored by a user (for extra credit view).
 */
app.get("/commentsOfUser/:id", async (req, res) => {
  const { id } = req.params;

  if (getIsConnected()) {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).send("Invalid User ID format: " + id);
    }

    try {
      const user = await User.findById(id).select("_id first_name last_name").lean();
      if (!user) {
        return res.status(400).send("User with id " + id + " not found");
      }

      const photos = await Photo.find({ "comments.user_id": id }).lean();
      const userComments = [];

      photos.forEach((photo) => {
        (photo.comments || []).forEach((c) => {
          if (c.user_id && c.user_id.toString() === id) {
            userComments.push({
              _id: c._id,
              comment: c.comment,
              date_time: c.date_time,
              photo_id: photo._id,
              file_name: photo.file_name,
              photo_user_id: photo.user_id,
            });
          }
        });
      });

      return res.status(200).json({
        user,
        comments: userComments,
      });
    } catch (err) {
      return res.status(500).send("Server error: " + err.message);
    }
  } else {
    // Memory fallback
    const user = models.userModel(id);
    if (!user) {
      return res.status(400).send("User with id " + id + " not found");
    }

    const rawUsers = models.userListModel();
    const userComments = [];

    rawUsers.forEach((u) => {
      const photos = models.photoOfUserModel(u._id);
      photos.forEach((p) => {
        (p.comments || []).forEach((c) => {
          if (c.user?._id === id) {
            userComments.push({
              _id: c._id,
              comment: c.comment,
              date_time: c.date_time,
              photo_id: p._id,
              file_name: p.file_name,
              photo_user_id: p.user_id,
            });
          }
        });
      });
    });

    return res.status(200).json({
      user: {
        _id: user._id,
        first_name: user.first_name,
        last_name: user.last_name,
      },
      comments: userComments,
    });
  }
});

/**
 * URL /user/:id - Return detailed information of the user with _id of id.
 * Returns (_id, first_name, last_name, location, description, occupation).
 * Returns 400 if user does not exist or invalid ID.
 */
app.get("/user/:id", async (req, res) => {
  const { id } = req.params;

  if (getIsConnected()) {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).send("Invalid User ID format: " + id);
    }

    try {
      const user = await User.findById(
        id,
        "_id first_name last_name location description occupation"
      ).lean();

      if (!user) {
        return res.status(400).send("User with id " + id + " not found");
      }

      return res.status(200).json(user);
    } catch (err) {
      return res.status(500).send("Server error: " + err.message);
    }
  } else {
    // Memory fallback
    const user = models.userModel(id);
    if (!user) {
      return res.status(400).send("User with id " + id + " not found");
    }
    return res.status(200).json({
      _id: user._id,
      first_name: user.first_name,
      last_name: user.last_name,
      location: user.location,
      description: user.description,
      occupation: user.occupation,
    });
  }
});

/**
 * URL /photosOfUser/:id - Return photos of user with _id of id.
 * Returns (_id, user_id, comments, file_name, date_time)
 * with comments having (comment, date_time, _id, user: {_id, first_name, last_name}).
 * Returns 400 if user does not exist or invalid ID.
 */
app.get("/photosOfUser/:id", async (req, res) => {
  const { id } = req.params;

  if (getIsConnected()) {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).send("Invalid User ID format: " + id);
    }

    try {
      const userExists = await User.exists({ _id: id });
      if (!userExists) {
        return res.status(400).send("User with id " + id + " not found");
      }

      const photos = await Photo.find({ user_id: id }).lean();

      // Collect all distinct commenter IDs across all comments
      const commenterIds = new Set();
      photos.forEach((photo) => {
        (photo.comments || []).forEach((c) => {
          if (c.user_id) {
            commenterIds.add(c.user_id.toString());
          }
        });
      });

      // Fetch commenter details in parallel
      const commenters = await User.find(
        { _id: { $in: Array.from(commenterIds) } },
        "_id first_name last_name"
      ).lean();

      const userMap = {};
      commenters.forEach((u) => {
        userMap[u._id.toString()] = {
          _id: u._id,
          first_name: u.first_name,
          last_name: u.last_name,
        };
      });

      // Construct response matching exact specification
      const responsePhotos = photos.map((photo) => ({
        _id: photo._id,
        user_id: photo.user_id,
        file_name: photo.file_name,
        date_time: photo.date_time,
        comments: (photo.comments || []).map((c) => ({
          _id: c._id,
          comment: c.comment,
          date_time: c.date_time,
          user: userMap[c.user_id ? c.user_id.toString() : ""] || {
            _id: c.user_id,
            first_name: "Unknown",
            last_name: "User",
          },
        })),
      }));

      return res.status(200).json(responsePhotos);
    } catch (err) {
      return res.status(500).send("Server error: " + err.message);
    }
  } else {
    // Memory fallback
    const user = models.userModel(id);
    if (!user) {
      return res.status(400).send("User with id " + id + " not found");
    }

    const rawPhotos = models.photoOfUserModel(id);
    const responsePhotos = rawPhotos.map((photo) => ({
      _id: photo._id,
      user_id: photo.user_id,
      file_name: photo.file_name,
      date_time: photo.date_time,
      comments: (photo.comments || []).map((c) => ({
        _id: c._id,
        comment: c.comment,
        date_time: c.date_time,
        user: {
          _id: c.user._id,
          first_name: c.user.first_name,
          last_name: c.user.last_name,
        },
      })),
    }));

    return res.status(200).json(responsePhotos);
  }
});

/**
 * URL /commentsOfPhoto/:photo_id - Add a comment to a photo.
 */
app.post("/commentsOfPhoto/:photo_id", async (req, res) => {
  const { photo_id } = req.params;
  const { comment } = req.body || {};

  if (typeof comment !== "string" || comment.trim().length === 0) {
    return res.status(400).send("Comment text cannot be empty");
  }

  const trimmedComment = comment.trim();
  const loggedInUser = req.session.user;

  if (getIsConnected()) {
    if (!mongoose.Types.ObjectId.isValid(photo_id)) {
      return res.status(400).send("Invalid Photo ID format: " + photo_id);
    }

    try {
      const photo = await Photo.findById(photo_id);
      if (!photo) {
        return res.status(400).send("Photo with id " + photo_id + " not found");
      }

      photo.comments.push({
        comment: trimmedComment,
        date_time: new Date(),
        user_id: loggedInUser._id,
      });

      await photo.save();
      const createdComment = photo.comments[photo.comments.length - 1];

      return res.status(200).json({
        _id: createdComment._id,
        comment: createdComment.comment,
        date_time: createdComment.date_time,
        user: {
          _id: loggedInUser._id,
          first_name: loggedInUser.first_name,
          last_name: loggedInUser.last_name,
        },
      });
    } catch (err) {
      return res.status(500).send("Server error: " + err.message);
    }
  } else {
    const user = models.userModel(loggedInUser._id);
    if (!user) {
      return res.status(400).send("Logged-in user not found");
    }

    const newComment = models.addCommentToPhoto(photo_id, {
      comment: trimmedComment,
      user,
      date_time: new Date().toISOString(),
    });

    if (!newComment) {
      return res.status(400).send("Photo with id " + photo_id + " not found");
    }

    return res.status(200).json({
      _id: newComment._id,
      comment: newComment.comment,
      date_time: newComment.date_time,
      user: {
        _id: user._id,
        first_name: user.first_name,
        last_name: user.last_name,
      },
    });
  }
});

/**
 * URL /photos/new - Upload a new photo for the currently logged-in user.
 */
app.post("/photos/new", upload.any(), async (req, res) => {
  if (!req.files || req.files.length === 0) {
    return res.status(400).send("No photo file provided");
  }

  const uploadedFile = req.files[0];
  const loggedInUser = req.session.user;

  if (getIsConnected()) {
    try {
      const newPhoto = await Photo.create({
        file_name: uploadedFile.filename,
        date_time: new Date(),
        user_id: loggedInUser._id,
        comments: [],
      });

      return res.status(200).json({
        _id: newPhoto._id,
        file_name: newPhoto.file_name,
        date_time: newPhoto.date_time,
        user_id: newPhoto.user_id,
        comments: [],
      });
    } catch (err) {
      return res.status(500).send("Server error: " + err.message);
    }
  } else {
    const newPhoto = models.addPhoto({
      file_name: uploadedFile.filename,
      user_id: loggedInUser._id,
      date_time: new Date().toISOString(),
    });

    return res.status(200).json(newPhoto);
  }
});

// Start server
async function startServer() {
  try {
    await connectDB(2500);
    console.log("Connected to MongoDB successfully!");
  } catch (err) {
    console.log("\n=======================================================");
    console.log("[INFO] MongoDB is not currently running locally.");
    console.log(`Connection attempt to: ${MONGO_URL} timed out.`);
    console.log("Server will run using built-in model data fallback.");
    console.log("When ready to connect to MongoDB Atlas:");
    console.log("  1. Add your Atlas connection string to .env:");
    console.log("     MONGO_URL=mongodb+srv://<user>:<pwd>@cluster.mongodb.net/photo_sharing");
    console.log("  2. Run: node ./db/dbLoad.js");
    console.log("  3. Restart server: npm start");
    console.log("=======================================================\n");
  }

  const server = app.listen(PORT, () => {
    console.log(`Photo App Server running on http://localhost:${PORT}`);
    console.log(`Test API: http://localhost:${PORT}/test/info`);
    console.log(`User list: http://localhost:${PORT}/user/list`);
  });

  return server;
}

if (require.main === module) {
  startServer();
}

module.exports = { app, startServer };
