const express = require('express');
const multer = require('multer');
const axios = require('axios');
const cors = require('cors');
const path = require('path');
const config = require('./config');

const app = express();

// Middleware
app.use(cors({
    origin: config.ALLOWED_ORIGINS
}));
app.use(express.json());
app.use(express.static('public'));

// Configure multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({ 
    storage: storage,
    limits: {
        fileSize: 10 * 1024 * 1024, // 10MB limit
    },
    fileFilter: (req, file, cb) => {
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('Only image files are allowed!'), false);
        }
    }
});

// Routes
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({ 
        status: 'OK', 
        message: 'Camera Telegram Bot is running',
        config: {
            hasBotToken: !!config.BOT_TOKEN && config.BOT_TOKEN !== 'YOUR_BOT_TOKEN_HERE',
            hasChatId: !!config.CHAT_ID && config.CHAT_ID !== 'YOUR_CHAT_ID_HERE'
        }
    });
});

// Send photo to Telegram
app.post('/send-photo', upload.single('photo'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ 
                success: false, 
                error: 'No photo provided' 
            });
        }

        if (config.BOT_TOKEN === 'YOUR_BOT_TOKEN_HERE' || config.CHAT_ID === 'YOUR_CHAT_ID_HERE') {
            return res.status(500).json({
                success: false,
                error: 'Bot token or chat ID not configured. Please check config.js'
            });
        }

        const caption = req.body.caption || `Photo captured at ${new Date().toLocaleString()}`;

        // Create form data for Telegram API
        const formData = new FormData();
        formData.append('chat_id', config.CHAT_ID);
        formData.append('photo', new Blob([req.file.buffer]), {
            filename: 'photo.jpg',
            contentType: req.file.mimetype
        });
        formData.append('caption', caption);

        // Send to Telegram
        const response = await axios.post(
            `https://api.telegram.org/bot${config.BOT_TOKEN}/sendPhoto`,
            formData,
            {
                headers: {
                    ...formData.getHeaders?.(),
                    'Content-Type': 'multipart/form-data'
                }
            }
        );

        console.log('Photo sent successfully:', response.data.result.message_id);
        
        res.json({
            success: true,
            message: 'Photo sent successfully!',
            messageId: response.data.result.message_id
        });

    } catch (error) {
        console.error('Error sending photo to Telegram:', error.response?.data || error.message);
        
        let errorMessage = 'Failed to send photo';
        if (error.response?.data?.description) {
            errorMessage = error.response.data.description;
        } else if (error.message) {
            errorMessage = error.message;
        }

        res.status(500).json({
            success: false,
            error: errorMessage
        });
    }
});

// Alternative endpoint using base64 (for broader compatibility)
app.post('/send-photo-base64', async (req, res) => {
    try {
        const { image, caption } = req.body;
        
        if (!image) {
            return res.status(400).json({ 
                success: false, 
                error: 'No image data provided' 
            });
        }

        // Convert base64 to buffer
        const base64Data = image.replace(/^data:image\/\w+;base64,/, '');
        const imageBuffer = Buffer.from(base64Data, 'base64');

        const formData = new FormData();
        formData.append('chat_id', config.CHAT_ID);
        formData.append('photo', new Blob([imageBuffer], { type: 'image/jpeg' }), 'photo.jpg');
        formData.append('caption', caption || `Photo captured at ${new Date().toLocaleString()}`);

        const response = await axios.post(
            `https://api.telegram.org/bot${config.BOT_TOKEN}/sendPhoto`,
            formData,
            {
                headers: {
                    ...formData.getHeaders?.(),
                    'Content-Type': 'multipart/form-data'
                }
            }
        );

        console.log('Photo sent successfully via base64');
        
        res.json({
            success: true,
            message: 'Photo sent successfully!',
            messageId: response.data.result.message_id
        });

    } catch (error) {
        console.error('Error sending photo:', error.response?.data || error.message);
        
        res.status(500).json({
            success: false,
            error: error.response?.data?.description || 'Failed to send photo'
        });
    }
});

// Error handling middleware
app.use((error, req, res, next) => {
    if (error instanceof multer.MulterError) {
        if (error.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({
                success: false,
                error: 'File too large. Maximum size is 10MB.'
            });
        }
    }
    
    res.status(500).json({
        success: false,
        error: error.message || 'Internal server error'
    });
});

// Start server
app.listen(config.PORT, '0.0.0.0', () => {
    console.log(`🚀 Server running on http://localhost:${config.PORT}`);
    console.log(`📷 Camera to Telegram Bot is ready!`);
    console.log(`⚠️  Make sure to configure your BOT_TOKEN and CHAT_ID in config.js`);
});

module.exports = app;
