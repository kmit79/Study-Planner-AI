const mongoose = require('mongoose');
const Course = require('../models/Course');
const Task = require('../models/Task');

function parseValidDate(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date;
}

async function getTasksByCourse(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid course ID' });
    }

    const course = await Course.findOne({ _id: id, userId: req.userId });
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    const tasks = await Task.find({ courseId: course._id }).sort({ dueDate: 1, createdAt: -1 });
    return res.status(200).json(tasks);
  } catch (err) {
    console.error('Get tasks error:', err.message);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

async function createTask(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid course ID' });
    }

    const course = await Course.findOne({ _id: id, userId: req.userId });
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
    const description =
      typeof req.body.description === 'string' ? req.body.description.trim() : '';
    const dueDate = parseValidDate(req.body.dueDate);

    if (!title) {
      return res.status(400).json({ message: 'Task title is required' });
    }

    if (!dueDate) {
      return res.status(400).json({ message: 'A valid due date is required' });
    }

    const task = await Task.create({
      title,
      description,
      dueDate,
      completed: false,
      courseId: course._id,
    });

    return res.status(201).json(task);
  } catch (err) {
    console.error('Create task error:', err.message);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

async function updateTask(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid task ID' });
    }

    const task = await Task.findById(id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const course = await Course.findOne({ _id: task.courseId, userId: req.userId });
    if (!course) {
      return res.status(404).json({ message: 'Task not found' });
    }

    if (req.body.title !== undefined) {
      const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
      if (!title) {
        return res.status(400).json({ message: 'Task title cannot be empty' });
      }
      task.title = title;
    }

    if (req.body.description !== undefined) {
      task.description =
        typeof req.body.description === 'string' ? req.body.description.trim() : '';
    }

    if (req.body.dueDate !== undefined) {
      const dueDate = parseValidDate(req.body.dueDate);
      if (!dueDate) {
        return res.status(400).json({ message: 'Invalid due date' });
      }
      task.dueDate = dueDate;
    }

    if (req.body.completed !== undefined) {
      if (typeof req.body.completed !== 'boolean') {
        return res.status(400).json({ message: 'Completed must be a boolean' });
      }
      task.completed = req.body.completed;
    }

    // Intentionally ignore any attempt to change task.courseId.
    await task.save();
    return res.status(200).json(task);
  } catch (err) {
    console.error('Update task error:', err.message);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

async function deleteTask(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid task ID' });
    }

    const task = await Task.findById(id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const course = await Course.findOne({ _id: task.courseId, userId: req.userId });
    if (!course) {
      return res.status(404).json({ message: 'Task not found' });
    }

    await task.deleteOne();
    return res.status(200).json({ message: 'Task deleted' });
  } catch (err) {
    console.error('Delete task error:', err.message);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

module.exports = {
  getTasksByCourse,
  createTask,
  updateTask,
  deleteTask,
};
