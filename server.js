require("dotenv").config();
const express = require("express");
const connectDB = require("./src/config/db");

const app = express();
connectDB();
app.use(express.json());


app.get("/", (req, res) => {
  res.send("API is running 🚀");
});

app.use("/api", require("./src/Routes/user.routes"));

app.listen(process.env.PORT, () =>
  console.log(`Server running on port ${process.env.PORT}`)
);