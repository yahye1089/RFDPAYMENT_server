const express = require('express');
const { 
    createProject, 
    getAllProjects, 
    getProjectById, 
    updateProject,
    deleteProject,
    getProjectTransactions,
    getProjectStats,
    getActiveIncompleteProjects
} = require('../controllers/donationProjectController');
const multer = require('multer');
const path = require('path');
const router = express.Router();

// Multer configuration for project images
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, 'uploads/projects/'),
    filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname)),
});
const upload = multer({ storage });


// Public route to get only active & incomplete projects
router.get('/active/incomplete', getActiveIncompleteProjects);
// Admin routes
router.post('/', upload.single('image'), createProject);
router.put('/:id', upload.single('image'), updateProject);
router.delete('/:id', deleteProject);

// Public routes
router.get('/', getAllProjects);
router.get('/:id', getProjectById);
router.get('/:projectId/transactions', getProjectTransactions);
router.get('/:projectId/stats', getProjectStats);

module.exports = router;