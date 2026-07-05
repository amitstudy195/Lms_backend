require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const User = require("./models/User");

async function check() {
  await connectDB();
  const count = await User.countDocuments();
  console.log("Total users count:", count);
  const users = await User.find({});
  console.log("All Users:");
  users.forEach(u => console.log(`- Name: ${u.name}, Email: ${u.email}, Role: ${u.role}, ID: ${u._id}`));
  mongoose.connection.close();
}

check();
