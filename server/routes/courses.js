const express = require('express');
const authMiddleware = require('../middlewares/auth');
const {
  getCourses,
  createCourse,
  updateCourse,
  deleteCourse,
} = require('../controllers/courseController');
const { getTasksByCourse, createTask } = require('../controllers/taskController');
const { generateStudyPlan } = require('../controllers/aiController');

const router = express.Router();

router.use(authMiddleware);

router.get('/', getCourses);
router.post('/', createCourse);
router.put('/:id', updateCourse);
router.delete('/:id', deleteCourse);

router.get('/:id/tasks', getTasksByCourse);
router.post('/:id/tasks', createTask);

router.post('/:id/plan', generateStudyPlan);

module.exports = router;
