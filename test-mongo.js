const mongoose = require('mongoose');
require('dotenv').config();

async function testConnection() {
  try {
    console.log("Attempting to connect to:", process.env.DB_URL.replace(/:([^@]+)@/, ":****@"));
    await mongoose.connect(process.env.DB_URL);
    console.log("Successfully connected to MongoDB Atlas!");
    process.exit(0);
  } catch (err) {
    console.error("Connection failed with error:");
    console.error(err.name + ": " + err.message);
    if (err.message.includes("IP address") || err.message.includes("whitelist")) {
      console.log("\n[TIP] This looks like an IP Whitelist issue. Your current IP might not be allowed to access the database.");
    }
    process.exit(1);
  }
}

testConnection();
