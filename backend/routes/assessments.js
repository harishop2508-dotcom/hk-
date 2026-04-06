const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/assessmentController');
const { protect } = require('../middleware/auth');
router.post('/', protect, ctrl.submit);
router.get('/',  protect, ctrl.getHistory);
module.exports = router;
