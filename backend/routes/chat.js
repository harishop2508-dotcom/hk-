const express = require('express');
const router  = express.Router();
const { sendMessage, getChatHistory, clearHistory } = require('../controllers/chatController');
const { protect } = require('../middleware/auth');
router.post('/',         protect, sendMessage);
router.get('/history',   protect, getChatHistory);
router.delete('/history',protect, clearHistory);
module.exports = router;
