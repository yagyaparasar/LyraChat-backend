import Message from "../models/msg.model.js";
import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import jwt from "jsonwebtoken";

export const createMessage = asyncHandler(async (req, res, next) => {
    const { sender, content, room } = req.body;

    if (!sender || !content || !room) {
        return next(new ApiError("All fields are required", 400));
    }

    try {
        const message = await Message.create({ sender, content, room });
        res.status(201).json(
            new ApiResponse("Message created successfully", message)
        );
    } catch (error) {
        next(new ApiError("Failed to create message", 500));
    }
});
export const getMessagesByRoom = asyncHandler(async (req, res, next) => {
    const { roomId } = req.params;
    const limit = parseInt(req.query.limit) || 50;
    const skip = parseInt(req.query.skip) || 0;

    // Verify user is participant of this room
    const Room = (await import("../models/rooms.model.js")).default;
    const room = await Room.findById(roomId);

    if (!room) {
        throw new ApiError(404, "Room not found");
    }

    if (!room.participants.includes(req.user._id)) {
        throw new ApiError(403, "Not a participant of this room");
    }

    const total = await Message.countDocuments({ room: roomId });

    const messages = await Message.find({ room: roomId })
        .populate("sender", "username email profilePic")
        .sort({ createdAt: -1 }) // Most recent first
        .skip(skip)
        .limit(limit)
        .lean();

    // Mark messages as read
    await Message.updateMany(
        { room: roomId, sender: { $ne: req.user._id }, read: false },
        { read: true }
    );

    res.json(
        new ApiResponse(
            200,
            {
                messages: messages.reverse(), // Reverse to show oldest first
                hasMore: skip + messages.length < total,
                total,
            },
            "Messages fetched successfully"
        )
    );
});

export const markMessageAsRead = asyncHandler(async (req, res, next) => {
    const { messageId, userId } = req.body;

    if (!messageId || !userId) {
        return next(new ApiError("Message ID and User ID are required", 400));
    }

    try {
        const message = await Message.findById(messageId);
        if (!message) {
            return next(new ApiError("Message not found", 404));
        }

        if (!message.readBy.includes(userId)) {
            message.readBy.push(userId);
            await message.save();
        }

        res.json(new ApiResponse("Message marked as read", message));
    } catch (error) {
        next(new ApiError("Failed to mark message as read", 500));
    }
});
