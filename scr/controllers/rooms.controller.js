import Room from "../models/rooms.model.js";
import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import jwt from "jsonwebtoken";

export const createRoom = asyncHandler(async (req, res, next) => {
    const { participants, type = "dm" } = req.body;
    const currentUserId = req.user._id;

    console.log("🔵 [CREATE ROOM] Request:", {
        participants,
        type,
        currentUserId: currentUserId.toString(),
        hasUser: !!req.user,
    });

    if (
        !participants ||
        !Array.isArray(participants) ||
        participants.length === 0
    ) {
        console.error("❌ [CREATE ROOM] Invalid participants:", participants);
        return next(new ApiError(400, "Invalid participants list"));
    }

    // Add current user to participants if not already included
    const allParticipants = [
        ...new Set([currentUserId.toString(), ...participants]),
    ];
    console.log("👥 [CREATE ROOM] All participants:", allParticipants);

    // For DM rooms, check if room already exists between these users
    if (type === "dm" && allParticipants.length === 2) {
        const existingRoom = await Room.findOne({
            type: "dm",
            participants: { $all: allParticipants, $size: 2 },
        }).populate("participants", "username email profilePic");

        if (existingRoom) {
            console.log(
                "✅ [CREATE ROOM] Existing room found:",
                existingRoom._id
            );
            return res
                .status(200)
                .json(
                    new ApiResponse(
                        200,
                        { room: existingRoom },
                        "Room already exists"
                    )
                );
        }
    }

    try {
        console.log("📝 [CREATE ROOM] Creating new room with:", {
            type,
            participants: allParticipants,
            createdBy: currentUserId.toString(),
        });

        const room = await Room.create({
            type,
            participants: allParticipants,
            createdBy: currentUserId,
        });

        console.log("✅ [CREATE ROOM] Room created:", room._id);

        const populatedRoom = await Room.findById(room._id).populate(
            "participants",
            "username email profilePic"
        );

        res.status(201).json(
            new ApiResponse(
                201,
                { room: populatedRoom },
                "Room created successfully"
            )
        );
    } catch (error) {
        console.error("❌ [CREATE ROOM] Error:", error);
        next(new ApiError(500, "Failed to create room: " + error.message));
    }
});

export const getUserRooms = asyncHandler(async (req, res, next) => {
    const { userid } = req.params;
    const rooms = await Room.find({ userid }).populate(
        "participants",
        "username email profilePic"
    );
    res.json(new ApiResponse("User rooms fetched successfully", rooms));
});

export const getRoomById = asyncHandler(async (req, res, next) => {
    const { roomId } = req.params;
    const room = await Room.findById(roomId).populate(
        "participants",
        "username email profilePic"
    );
    if (!room) {
        return next(new ApiError("Room not found", 404));
    }
    res.json(new ApiResponse("Room fetched successfully", room));
});

export const deleteRoom = asyncHandler(async (req, res, next) => {
    const { roomId } = req.params;
    const room = await Room.findByIdAndDelete(roomId);
    if (!room) {
        return next(new ApiError("Room not found", 404));
    }
    res.json(new ApiResponse("Room deleted successfully", room));
});
