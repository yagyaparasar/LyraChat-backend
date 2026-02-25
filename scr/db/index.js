import mongoose from "mongoose";
import { DB_NAME } from "../constants.js";

const connectDB = async (mongoURI) => {
    try {
        // Ensure the URI includes the database name
        const connectionString = mongoURI.endsWith("/")
            ? `${mongoURI}${DB_NAME}`
            : `${mongoURI}/${DB_NAME}`;

        const connection = await mongoose.connect(connectionString);

        console.log(`MongoDB connected: ${connection.connection.host}`);
        return connection;
    } catch (error) {
        console.error("MongoDB connection error:", error);
        throw new Error("Failed to connect to MongoDB");
    }
};

export default connectDB;
