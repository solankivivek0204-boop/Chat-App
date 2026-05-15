const Message = require('../models/messageModel');
const { getReceiverSocketId, io } = require('../sockets/socket');
const cloudinary = require('../utils/cloudinary');

const uploadMedia = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }

        const file = req.file;
        const isAudio = file.mimetype.startsWith('audio/');
        const isImage = file.mimetype.startsWith('image/');

        // Convert buffer to base64 data URI
        const b64 = Buffer.from(file.buffer).toString('base64');
        const dataURI = `data:${file.mimetype};base64,${b64}`;

        const resourceType = isAudio ? 'video' : (isImage ? 'image' : 'raw');
        const folder = isAudio ? 'chat_voices' : (isImage ? 'chat_images' : 'chat_files');

        const result = await cloudinary.uploader.upload(dataURI, {
            resource_type: resourceType,
            folder,
        });

        res.status(200).json({
            url: result.secure_url,
            type: isAudio ? 'voice' : (isImage ? 'image' : 'file'),
            originalName: file.originalname,
        });
    } catch (error) {
        console.log('Error in uploadMedia controller:', error.message);
        res.status(500).json({ error: 'Upload failed' });
    }
};

const sendMessage = async (req, res) => {
    try {
        const { id: receiverId } = req.params;
        const senderId = req.user._id;
        const { message, messageType, media, replyTo } = req.body;

        let newMessage = new Message({
            senderId,
            receiverId,
            message: message || "",
            messageType: messageType || "text",
            media: media || "",
            status: "sent",
            replyTo: replyTo || null
        });

        await newMessage.save();

        // Emit socket event to receiver
        const receiverSocketId = getReceiverSocketId(receiverId);
        if (receiverSocketId) {
            newMessage.status = "delivered";
            await newMessage.save();
            
            const populatedMessage = await Message.findById(newMessage._id).populate('replyTo').lean();
            io.to(receiverSocketId).emit("newMessage", populatedMessage);
        }
        
        const populatedForRes = await Message.findById(newMessage._id).populate('replyTo').lean();
        res.status(201).json(populatedForRes);
    } catch (error) {
        console.log("Error in sendMessage controller: ", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

const getMessages = async (req, res) => {
    try {
        const { id: userToChatId } = req.params;
        const senderId = req.user._id;

        const messages = await Message.find({
            $or: [
                { senderId: senderId, receiverId: userToChatId },
                { senderId: userToChatId, receiverId: senderId }
            ]
        }).sort({ createdAt: 1 }).populate('replyTo').lean();

        res.status(200).json(messages);
    } catch (error) {
        console.log("Error in getMessages controller: ", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

const markMessagesAsSeen = async (req, res) => {
    try {
        const { id: senderId } = req.params;
        const receiverId = req.user._id;

        const result = await Message.updateMany(
            { senderId, receiverId, status: { $ne: "seen" } },
            { $set: { status: "seen" } }
        );

        const senderSocketId = getReceiverSocketId(senderId);
        if (senderSocketId) {
            io.to(senderSocketId).emit("messagesSeen", { receiverId });
        }

        res.status(200).json({ success: true, updatedCount: result.modifiedCount });
    } catch (error) {
        console.log("Error in markMessagesAsSeen controller: ", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

module.exports = { sendMessage, getMessages, markMessagesAsSeen, uploadMedia };
