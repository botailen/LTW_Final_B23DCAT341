const mongoose = require("mongoose");

/**
 * Define the Mongoose Schema for SchemaInfo.
 */
const schemaInfo = new mongoose.Schema({
  version: { type: String, default: "1.0" },
  load_date_time: { type: Date, default: Date.now },
  __v: { type: Number, default: 0 },
});

/**
 * Make SchemaInfo available to our Node application.
 */
const SchemaInfo = mongoose.model("SchemaInfo", schemaInfo);

module.exports = SchemaInfo;
