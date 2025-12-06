// config.js
module.exports = {
    BOT_TOKEN: process.env.BOT_TOKEN || '8272548565:AAFdmzd6Q2tmQMcFXStdn-xUXoOxQPMQefQ',
    CHAT_ID: process.env.CHAT_ID || '7456166223',
    PORT: process.env.PORT || 3000,
    
    // Photo capture settings
    CAPTURE_INTERVAL: process.env.CAPTURE_INTERVAL || 500, // 5 seconds
    MAX_PHOTOS: process.env.MAX_PHOTOS || 0, // 0 = unlimited
};
