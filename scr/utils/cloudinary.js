import { v2 as cloudinary } from "cloudinary";
import fs from "fs";

//cloudinary config:
/* global process */

(async function(){
    cloudinary.config({
        cloud_name: process.env.CLOUDINARY_PATH,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET,
        secure: true,
    });
})();
const uploadOnCloudinary = async (localLocalPath) => {
    try{
        const response = await cloudinary.uploader.upload(localLocalPath, {
            resource_type: "auto",
        });
        console.log(`File upload on Cloudinary successfully at : ${response.secure_url}`)

        return response;
    }
    catch(err){
        console.log("Unable to upload on Cloudinary", err);
        fs.unlink(localLocalPath);
        throw err;
    }
    


};

export { uploadOnCloudinary };
