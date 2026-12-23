const http = require("node:http");
const dns = require("node:dns");

// Use public DNS servers for MongoDB SRV resolution
dns.setServers(["8.8.8.8", "1.1.1.1"]);

const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const env = require("./config/env");
const { connectDB } = require("./config/db");
const app = require("./app");
const { ensureSeededAdmin } = require("./seed/seedAdmin");
const { ensureSeededFarms } = require("./seed/seedSampleFarms");
const { setSocketIo } = require("./services/notificationService");

function parseCookies(cookieHeader = "") {
  const cookies = {};
  for (const part of String(cookieHeader).split(";")) {
    const idx = part.indexOf("=");
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = decodeURIComponent(part.slice(idx + 1).trim());
      cookies[k] = v;
    }
  }
  return cookies;
}

async function startServer() {
  try {
    await connectDB();
    await ensureSeededAdmin();
    await ensureSeededFarms();

    const server = http.createServer(app);
    const io = new Server(server, {
      cors: {
        origin: env.clientUrl,
        credentials: true,
      },
    });

    io.use((socket, next) => {
      try {
        const cookies = parseCookies(socket.handshake.headers?.cookie || "");
        const token = cookies[env.cookieName || "rr_token"];
        if (!token) {
          return next(new Error("Authentication required"));
        }
        const decoded = jwt.verify(token, env.jwtSecret);
        socket.userId = decoded.userId || decoded.id || decoded._id;
        if (!socket.userId) {
          return next(new Error("Invalid token payload"));
        }
        return next();
      } catch {
        return next(new Error("Invalid or expired token"));
      }
    });

    io.on("connection", (socket) => {
      socket.join(`user:${socket.userId}`);
    });

    setSocketIo(io);

    server.listen(env.port, () => {
      console.log(
        `RuralRoots Auth API running on http://localhost:${env.port} (${env.nodeEnv})`
      );
    });
  } catch (error) {
    console.error("Failed to start RuralRoots Auth API:", error.message);
    process.exit(1);
  }
}

startServer();
