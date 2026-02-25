import { getMessagesByRoom } from "../controllers/msg.controller.js";
import { getUserRooms } from "../controllers/rooms.controller.js";
import ApiError from "./ApiError.js";
import ApiResponse from "./ApiResponse.js";

const returnUserMessages = async (req, res, next) => {
    const { userid } = req.body;
    try {
        const messages = await getMessagesByRoom(userid);
        res.json(new ApiResponse("User messages fetched successfully", messages));
    } catch (error) {
        next(new ApiError("Failed to fetch user messages", 500));
    }
};

const returnUserRooms = async (req, res, next) => {
    const { userid } = req.body;
    try {
        const rooms = await getUserRooms(userid);
        res.json(new ApiResponse("User rooms fetched successfully", rooms));
    } catch (error) {
        next(new ApiError("Failed to fetch user rooms", 500));
    }
};

export { returnUserMessages, returnUserRooms };