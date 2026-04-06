const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/moodController');
const { protect } = require('../middleware/auth');
router.post('/',                protect, ctrl.logMood);
router.get('/',                 protect, ctrl.getHistory);
router.get('/calendar/:year/:month', protect, ctrl.getCalendar);
module.exports = router;
