import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

const dropOldIndexes = async () => {
    try {
        const mongoUri = process.env.MONGO_URI + "lyrachat";
        console.log("🔌 Connecting to MongoDB...");
        await mongoose.connect(mongoUri);
        console.log("✅ Connected to MongoDB");

        const db = mongoose.connection.db;
        const collection = db.collection("rooms");

        // Get all indexes
        const indexes = await collection.indexes();
        console.log("📋 Current indexes:", indexes);

        // Drop the old userid_1 index if it exists
        try {
            await collection.dropIndex("userid_1");
            console.log("✅ Dropped old 'userid_1' index");
        } catch (error) {
            if (error.codeName === "IndexNotFound") {
                console.log("ℹ️  Index 'userid_1' not found (already removed)");
            } else {
                console.error("❌ Error dropping index:", error);
            }
        }

        // List remaining indexes
        const remainingIndexes = await collection.indexes();
        console.log("📋 Remaining indexes:", remainingIndexes);

        console.log("✅ Cleanup complete!");
        process.exit(0);
    } catch (error) {
        console.error("❌ Error:", error);
        process.exit(1);
    }
};

dropOldIndexes();
