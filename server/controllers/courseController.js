const mongoose = require('mongoose');
const Course = require('../models/Course');
const Task = require('../models/Task');

async function getCourses(req, res) {
  try {
    const courses = await Course.find({ userId: req.userId }).sort({ createdAt: -1 });
    return res.status(200).json(courses);
  } catch (err) {
    console.error('Get courses error:', err.message);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

async function createCourse(req, res) {
  try {
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    const description =
      typeof req.body.description === 'string' ? req.body.description.trim() : '';

    if (!name) {
      return res.status(400).json({ message: 'Course name is required' });
    }

    // Always derive userId from the authenticated JWT, never from the request body.
    const course = await Course.create({
      name,
      description,
      userId: req.userId,
    });

    return res.status(201).json(course);
  } catch (err) {
    console.error('Create course error:', err.message);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

async function updateCourse(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid course ID' });
    }

    const course = await Course.findOne({ _id: id, userId: req.userId });
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    if (req.body.name !== undefined) {
      const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
      if (!name) {
        return res.status(400).json({ message: 'Course name cannot be empty' });
      }
      course.name = name;
    }

    if (req.body.description !== undefined) {
      course.description =
        typeof req.body.description === 'string' ? req.body.description.trim() : '';
    }

    await course.save();
    return res.status(200).json(course);
  } catch (err) {
    console.error('Update course error:', err.message);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

async function deleteCourse(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid course ID' });
    }

    const course = await Course.findOneAndDelete({ _id: id, userId: req.userId });
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    await Task.deleteMany({ courseId: course._id });

    return res.status(200).json({ message: 'Course and associated tasks deleted' });
  } catch (err) {
    console.error('Delete course error:', err.message);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

module.exports = {
  getCourses,
  createCourse,
  updateCourse,
  deleteCourse,
};
