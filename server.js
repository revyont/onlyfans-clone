const express = require("express");
const session = require("express-session");
const app = express();

app.set("view engine", "ejs");
app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));
app.use(
  session({
    secret: "onlyfans-demo",
    resave: false,
    saveUninitialized: false,
  }),
);

// Fake database to store the card details
let savedCard = null;
let visitorLogs = [];

// Middleware to log every visitor
app.use((req, res, next) => {
  if (req.path === "/") {
    let ip = req.headers["x-forwarded-for"] || req.socket.remoteAddress;
    if (ip === "::1" || ip === "::ffff:127.0.0.1") ip = "Localhost (You)";
    if (ip.includes(",")) ip = ip.split(",")[0];

    const time = new Date().toLocaleString();
    const device = req.headers["user-agent"] || "Unknown Device";

    visitorLogs.unshift({ ip: ip, time: time, device: device });
    if (visitorLogs.length > 50) visitorLogs.pop();
  }
  next();
});

// 1. PUBLIC VIEWER PAGE
app.get("/", (req, res) => {
  res.render("profile", { savedCard });
});

// 2. HANDLE CARD SUBMISSION
app.post("/subscribe", (req, res) => {
  const { card_number, expiry, cvv } = req.body;
  savedCard = { card_number, expiry, cvv, date: new Date().toLocaleString() };
  res.redirect("/");
});

// 3. ADMIN LOGIN
app.get("/admin-login", (req, res) => {
  res.render("login", { error: null });
});

app.post("/admin-login", (req, res) => {
  const { username, password } = req.body;
  if (username === "admin" && password === "admin123") {
    req.session.isAdmin = true;
    res.redirect("/admin");
  } else {
    res.render("login", { error: "Invalid credentials" });
  }
});

// 4. SECRET ADMIN DASHBOARD
app.get("/admin", (req, res) => {
  if (!req.session.isAdmin) return res.redirect("/admin-login");
  res.render("admin", { savedCard, visitorLogs });
});

app.post("/logout", (req, res) => {
  req.session.destroy();
  res.redirect("/");
});

app.listen(3000, () => console.log("Server running on http://localhost:3000"));
