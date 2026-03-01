const { Router } = require('express');
const multer = require('multer');
const uploadController = require('../controllers/upload.controller');

const upload = multer({ storage: multer.memoryStorage() });
const router = Router();

router.post('/preview', upload.single('file'), uploadController.preview);
router.post('/confirm', uploadController.confirm);

module.exports = router;
