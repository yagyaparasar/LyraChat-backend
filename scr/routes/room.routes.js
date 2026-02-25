import { Router } from "express";
import { getMessagesByRoom } from "../controllers/msg.controller.js";
import { createRoom } from "../controllers/rooms.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();

// Protected routes - require authentication
router.post("/", verifyJWT, createRoom);
router.get("/:roomId/messages", verifyJWT, getMessagesByRoom);

export default router;
