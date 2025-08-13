// routes/userRoutes.js
const express = require('express');
const { register, authenticateRFID, login, update, getUserById } = require('../controllers/userController');
const multer = require('multer');
const path = require('path');
const router = express.Router();


// Multer configuration for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, 'uploads/'),
    filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname)),
  });
  const upload = multer({ storage });

router.post('/register', upload.single('image'), register);

// Get user by ID
router.get("/get-by-id/:id", getUserById);

router.put('/update/:userId', upload.single('image'), update);

router.post('/authenticate-rfid', authenticateRFID);
router.post('/login', login);

module.exports = router;