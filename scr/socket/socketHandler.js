import Message from "../models/msg.model.js";
import Room from "../models/rooms.model.js";
import jwt from "jsonwebtoken";

// Store connected users: { userId: socketId }
const connectedUsers = new Map();

export const setupSocketHandlers = (io) => {
    // Authentication middleware for socket
    io.use(async (socket, next) => {
        try {
            const token =
                socket.handshake.auth.token ||
                socket.handshake.headers.authorization?.replace("Bearer ", "");

            if (!token) {
                return next(
                    new Error("Authentication error: No token provided")
                );
            }

            const decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
            socket.userId = decoded._id;
            socket.user = decoded;
            next();
        } catch (error) {
            next(new Error("Authentication error: Invalid token"));
        }
    });

    io.on("connection", (socket) => {
        console.log(`User connected: ${socket.userId} (${socket.id})`);

        // Store the user's socket connection
        connectedUsers.set(socket.userId, socket.id);

        // Emit online status to all users
        io.emit("userOnline", { userId: socket.userId });

        // Join user's rooms
        socket.on("joinRooms", async (roomIds) => {
            try {
                if (Array.isArray(roomIds)) {
                    roomIds.forEach((roomId) => {
                        socket.join(roomId);
                        console.log(
                            `User ${socket.userId} joined room ${roomId}`
                        );
                    });
                }
            } catch (error) {
                console.error("Error joining rooms:", error);
            }
        });

        // Handle sending messages
        socket.on("sendMessage", async (payload) => {
            try {
                const { roomId, text } = payload;

                if (!roomId || !text) {
                    return socket.emit("error", {
                        message: "Room ID and message text are required",
                    });
                }

                // Verify user is participant of the room
                const room = await Room.findById(roomId);
                if (!room) {
                    return socket.emit("error", { message: "Room not found" });
                }

                if (
                    !room.participants.some(
                        (p) => p.toString() === socket.userId
                    )
                ) {
                    return socket.emit("error", {
                        message: "Not a participant of this room",
                    });
                }

                // Create and save message
                const message = await Message.create({
                    sender: socket.userId,
                    content: text,
                    room: roomId,
                    type: "text",
                });

                // Populate sender info
                const populatedMessage = await Message.findById(message._id)
                    .populate("sender", "username email profilePic")
                    .lean();

                // Update room's last message
                await Room.findByIdAndUpdate(roomId, {
                    lastMessage: {
                        text: text,
                        sender: socket.userId,
                        timestamp: message.createdAt,
                    },
                    updatedAt: new Date(),
                });

                // Emit to all users in the room
                io.to(roomId).emit("newMessage", {
                    roomId,
                    message: populatedMessage,
                });

                console.log(
                    `Message sent to room ${roomId} by user ${socket.userId}`
                );
            } catch (error) {
                console.error("Error sending message:", error);
                socket.emit("error", { message: "Failed to send message" });
            }
        });

        // Handle typing indicator
        socket.on("typing", ({ roomId, isTyping }) => {
            socket.to(roomId).emit("userTyping", {
                userId: socket.userId,
                roomId,
                isTyping,
            });
        });

        // Handle message read status
        socket.on("markAsRead", async ({ roomId, messageIds }) => {
            try {
                await Message.updateMany(
                    { _id: { $in: messageIds }, room: roomId },
                    { read: true }
                );

                io.to(roomId).emit("messagesRead", {
                    roomId,
                    messageIds,
                    userId: socket.userId,
                });
            } catch (error) {
                console.error("Error marking messages as read:", error);
            }
        });

        // Handle disconnect
        socket.on("disconnect", () => {
            console.log(`User disconnected: ${socket.userId} (${socket.id})`);
            connectedUsers.delete(socket.userId);

            // Emit offline status to all users
            io.emit("userOffline", { userId: socket.userId });
        });
    });
};

export const getConnectedUsers = () => connectedUsers;
