const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/alertController');
const { protect } = require('../middleware/auth');
router.get('/',           protect, ctrl.getAlerts);
router.put('/:id/resolve',protect, ctrl.resolveAlert);
module.exports = router;
