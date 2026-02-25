import express from "express";
import cors from "cors";
import http from "http";
import { Server } from "socket.io";
import cookieParser from "cookie-parser";
import { setupSocketHandlers } from "./socket/socketHandler.js";

const app = express();
const server = http.createServer(app);

// CORS configuration - allow both production and development
let allowedOrigins = ["http://localhost:3000"];

if (process.env.FRONTEND_URL) {
    const frontendUrl = process.env.FRONTEND_URL;
    // Handle both with and without protocol
    const cleanUrl = frontendUrl.replace(/^https?:\/\//, "");
    allowedOrigins = [
        `https://${cleanUrl}`,
        `https://www.${cleanUrl}`,
        "http://localhost:3000",
    ];
}

console.log("🔧 CORS Allowed Origins:", allowedOrigins);

const io = new Server(server, {
    cors: {
        origin: allowedOrigins,
        credentials: true,
    },
});

// Setup socket handlers
setupSocketHandlers(io);

app.use(cookieParser());
app.use(
    cors({
        origin: allowedOrigins,
        credentials: true,
    })
);
app.use(express.json());

//user routes
import userRoutes from "./routes/user.routes.js";
app.use("/api/users", userRoutes);

//room routes
import roomRoutes from "./routes/room.routes.js";
app.use("/api/rooms", roomRoutes);

//ai controller
import promptHandler from "./controllers/aiprompt.controller.js";

app.post("/api/ai/prompt", async (req, res) => {
    // Safeguard against a missing or unparsed request body
    if (!req.body) {
        return res.status(400).json({
            error: "Request body is missing or not in JSON format. Ensure the client is sending a 'Content-Type: application/json' header.",
        });
    }

    const { prompt } = req.body;
    if (!prompt) {
        return res.status(400).json({ error: "Prompt is required" });
    }
    const aiResult = await promptHandler(prompt);

    // helper to extract text from various possible SDK response shapes
    function extractText(obj) {
        if (!obj && obj !== "") return null;
        if (typeof obj === "string") return obj;
        if (typeof obj.text === "string") return obj.text;
        if (obj.response && typeof obj.response.text === "string")
            return obj.response.text;
        if (Array.isArray(obj.candidates) && obj.candidates.length) {
            const cand = obj.candidates[0];
            if (cand && typeof cand.text === "string") return cand.text;
            if (
                cand &&
                cand.output &&
                cand.output[0] &&
                typeof cand.output[0].text === "string"
            )
                return cand.output[0].text;
        }
        // attempt to traverse common nested structures
        if (obj.output && Array.isArray(obj.output)) {
            try {
                return obj.output
                    .map((o) =>
                        (o.content || []).map((c) => c.text || "").join("")
                    )
                    .join("\n");
            } catch (e) {
                // fallthrough
            }
        }
        return null;
    }

    const answer = extractText(aiResult);

    if (!answer) {
        return res
            .status(500)
            .json({ error: "Failed to get a response from AI service" });
    }

    // return JSON with 'response' key to match frontend expectation
    res.json({ response: answer });
});

export { app, server, io };
