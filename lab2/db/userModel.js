const mongoose = require("mongoose");

/**
 * Define the Mongoose Schema for a User.
 */
const userSchema = new mongoose.Schema({
  first_name: { type: String, required: true },
  last_name: { type: String, required: true },
  location: String,
  description: String,
  occupation: String,
  login_name: { type: String, required: true, unique: true },
  password: { type: String, required: true },
});

/**
 * Make User available to our Node application.
 */
const User = mongoose.model("User", userSchema);

module.exports = User;
