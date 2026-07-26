const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const storage = require('../data/storage');
const { requireAuth, requireRole } = require('../middleware/auth');

router.get('/', (req, res) => {
  const teachers = storage.getTeachers();
  res.json(teachers);
});

router.get('/:id', (req, res) => {
  const teachers = storage.getTeachers();
  const teacher = teachers.find(t => t.id === req.params.id);
  if (teacher) {
    res.json(teacher);
  } else {
    res.status(404).json({ message: 'Teacher not found' });
  }
});

router.post('/', requireAuth, requireRole('admin'), (req, res) => {
  const teachers = storage.getTeachers();
  const newTeacher = {
    id: uuidv4(),
    name: req.body.name,
    email: req.body.email,
    phone: req.body.phone || '',
    department: req.body.department,
    qualification: req.body.qualification || '',
    experience_years: req.body.experience_years || 0,
    status: req.body.status || 'active',
    created_at: new Date().toISOString()
  };
  teachers.push(newTeacher);
  storage.saveTeachers(teachers);
  res.status(201).json(newTeacher);
});

router.put('/:id', requireAuth, requireRole('admin'), (req, res) => {
  const teachers = storage.getTeachers();
  const index = teachers.findIndex(t => t.id === req.params.id);
  if (index !== -1) {
    teachers[index] = {
      ...teachers[index],
      ...req.body,
      id: req.params.id
    };
    storage.saveTeachers(teachers);
    res.json(teachers[index]);
  } else {
    res.status(404).json({ message: 'Teacher not found' });
  }
});

router.delete('/:id', requireAuth, requireRole('admin'), (req, res) => {
  const teachers = storage.getTeachers();
  const filteredTeachers = teachers.filter(t => t.id !== req.params.id);
  if (teachers.length !== filteredTeachers.length) {
    storage.saveTeachers(filteredTeachers);
    res.json({ message: 'Teacher deleted successfully' });
  } else {
    res.status(404).json({ message: 'Teacher not found' });
  }
});

module.exports = router;

