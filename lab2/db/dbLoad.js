"use strict";

const mongoose = require("mongoose");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../.env") });

const { connectDB } = require("./dbConnect");
const User = require("./userModel");
const Photo = require("./photoModel");
const SchemaInfo = require("./schemaInfo");
const models = require("../modelData/models");

async function loadDatabase() {
  try {
    await connectDB();

    console.log("Clearing existing collections...");
    await Promise.all([
      User.deleteMany({}),
      Photo.deleteMany({}),
      SchemaInfo.deleteMany({}),
    ]);

    console.log("Loading users...");
    const userList = models.userListModel();
    const userPromises = userList.map((user) => {
      return User.create({
        _id: user._id,
        first_name: user.first_name,
        last_name: user.last_name,
        location: user.location,
        description: user.description,
        occupation: user.occupation,
        login_name: user.login_name,
        password: user.password,
      });
    });
    const createdUsers = await Promise.all(userPromises);
    console.log(`Successfully loaded ${createdUsers.length} users.`);

    console.log("Loading photos and comments...");
    const allPhotos = [];
    for (const user of userList) {
      const userPhotos = models.photoOfUserModel(user._id);
      for (const photo of userPhotos) {
        const comments = (photo.comments || []).map((c) => ({
          _id: c._id,
          comment: c.comment,
          date_time: c.date_time,
          user_id: c.user._id,
        }));

        allPhotos.push({
          _id: photo._id,
          file_name: photo.file_name,
          date_time: photo.date_time,
          user_id: photo.user_id,
          comments: comments,
        });
      }
    }

    const photoPromises = allPhotos.map((photo) => Photo.create(photo));
    const createdPhotos = await Promise.all(photoPromises);
    console.log(`Successfully loaded ${createdPhotos.length} photos.`);

    console.log("Loading SchemaInfo...");
    const rawSchemaInfo = models.schemaInfo();
    const createdSchemaInfo = await SchemaInfo.create({
      _id: rawSchemaInfo._id,
      load_date_time: rawSchemaInfo.load_date_time,
      __v: rawSchemaInfo.__v,
      version: "1.0",
    });
    console.log("Successfully loaded SchemaInfo:", createdSchemaInfo._id);

    console.log("Database successfully initialized!");
    process.exit(0);
  } catch (error) {
    console.error("Error loading database:", error);
    process.exit(1);
  }
}

loadDatabase();
