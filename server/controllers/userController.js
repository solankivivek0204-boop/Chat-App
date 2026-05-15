const User = require('../models/userModel');
const Message = require('../models/messageModel');

const getUsersForSidebar = async (req, res) => {
    try {
        const loggedInUserId = req.user._id;

        // Find all users except the logged-in user
        const allUsers = await User.find({ _id: { $ne: loggedInUserId } }).select("-password");

        // Format for the frontend UI: id, name, username, avatar, online, lastMessage, time, unread
        const formattedUsers = await Promise.all(allUsers.map(async (user) => {
            // Find the last message between these two users
            const lastMessage = await Message.findOne({
                $or: [
                    { senderId: loggedInUserId, receiverId: user._id },
                    { senderId: user._id, receiverId: loggedInUserId }
                ]
            }).sort({ createdAt: -1 });

            // Count unread messages sent by this user to the logged-in user
            const unreadCount = await Message.countDocuments({
                senderId: user._id,
                receiverId: loggedInUserId,
                status: { $ne: "seen" }
            });

            return {
                id: user._id.toString(),
                name: user.name,
                username: user.username,
                avatar: user.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.username}`,
                online: false, // This will be updated by the frontend using socket online users list
                lastMessage: lastMessage ? (lastMessage.messageType === 'text' ? lastMessage.message : `Sent a ${lastMessage.messageType}`) : "",
                time: lastMessage ? new Date(lastMessage.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : "",
                lastMessageTime: lastMessage ? new Date(lastMessage.createdAt).getTime() : 0,
                unread: unreadCount,
                typing: false
            };
        }));

        // Sort by last message time (descending)
        formattedUsers.sort((a, b) => b.lastMessageTime - a.lastMessageTime);

        res.status(200).json(formattedUsers);
    } catch (error) {
        console.log("Error in getUsersForSidebar controller: ", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

const getUserById = async (req, res) => {
    try {
        const user = await User.findById(req.params.id).select("-password");
        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }
        res.status(200).json({
            id: user._id.toString(),
            name: user.name,
            username: user.username,
            avatar: user.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.username}`,
        });
    } catch (error) {
        console.log("Error in getUserById controller: ", error.message);
        res.status(500).json({ error: "Internal server error" });
    }
};

module.exports = { getUsersForSidebar, getUserById };
