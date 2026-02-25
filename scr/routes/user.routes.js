import { Router } from "express";
import {
    CreateNewUser,
    loginUser,
    logoutUser,
    googleAuth,
    getCurrentUser,
    getUserRooms,
    searchUsers,
} from "../controllers/user.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();

router.post("/signup", CreateNewUser);
router.post("/login", loginUser);
router.post("/logout", verifyJWT, logoutUser);
router.post("/auth/google", googleAuth);

// Protected routes
router.get("/me", verifyJWT, getCurrentUser);
router.get("/search", verifyJWT, searchUsers);
router.get("/:userId/rooms", verifyJWT, getUserRooms);

export default router;
