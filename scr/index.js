import { app, server } from "./app.js";
import dotenv from "dotenv";
import connectDB from "./db/index.js";

/* global process */

const startServer = async () => {
    try {
        // Load environment variables
        dotenv.config({
            path: "./.env",
        });

        // Validate critical environment variables
        if (!process.env.MONGO_URI) {
            throw new Error("MONGO_URI environment variable is required");
        }

        // Connect to database
        await connectDB(process.env.MONGO_URI);
        console.log(`Successfully connected to MongoDB 😊`);

        // Initialize any other services or middleware that might fail
        // await initializeServices();

        // Start the server only if all initialization steps succeed
        const port = process.env.PORT || 8000;
        // Use the http server exported from app.js so Socket.IO is attached and listening
        server.listen(port, () => {
            console.log(`⚙️  Server started on port: ${port}`);
        });
    } catch (err) {
        console.log(`❌ Server initialization failed: ${err.message}`);
        console.error(err);
        process.exit(1);
    }
};

// Handle unexpected errors during startup
process.on("uncaughtException", (error) => {
    console.log("❌ UNCAUGHT EXCEPTION! Shutting down...");
    console.error(error);
    process.exit(1);
});

// Start the server
startServer();
