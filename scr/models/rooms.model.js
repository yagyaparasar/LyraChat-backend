import mongoose from "mongoose";

const roomSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            trim: true,
            maxlength: 100,
        },
        type: {
            type: String,
            enum: ["dm", "group"],
            default: "dm",
            required: true,
        },
        participants: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User",
                required: true,
            },
        ],
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        lastMessage: {
            text: String,
            sender: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User",
            },
            timestamp: Date,
        },
    },
    {
        timestamps: true,
    }
);

// Index for finding DM rooms
roomSchema.index({ type: 1, participants: 1 });

const Room = mongoose.model("Room", roomSchema);
export default Room;
