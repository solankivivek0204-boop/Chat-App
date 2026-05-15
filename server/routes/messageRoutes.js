const express = require('express');
const multer = require('multer');
const { sendMessage, getMessages, markMessagesAsSeen, uploadMedia } = require('../controllers/messageController');
const { protectRoute } = require('../middleware/authMiddleware');

const router = express.Router();

// Use memory storage so we can pipe to Cloudinary directly
const storage = multer.memoryStorage();
const upload = multer({ 
    storage,
    limits: { fileSize: 25 * 1024 * 1024 }, // 25MB max
    fileFilter: (req, file, cb) => {
        const allowed = ['image/', 'audio/', 'video/', 'application/pdf'];
        if (allowed.some(t => file.mimetype.startsWith(t))) {
            cb(null, true);
        } else {
            cb(new Error('File type not supported'), false);
        }
    }
});

router.get("/:id", protectRoute, getMessages);
router.post("/send/:id", protectRoute, sendMessage);
router.post("/seen/:id", protectRoute, markMessagesAsSeen);
router.post("/upload", protectRoute, upload.single('file'), uploadMedia);

module.exports = router;
