const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const storage = require('../data/storage');
const { requireAuth, requireRole } = require('../middleware/auth');

router.get('/', (req, res) => {
  const subjects = storage.getSubjects();
  res.json(subjects);
});

router.get('/:id', (req, res) => {
  const subjects = storage.getSubjects();
  const subject = subjects.find(s => s.id === req.params.id);
  if (subject) {
    res.json(subject);
  } else {
    res.status(404).json({ message: 'Subject not found' });
  }
});

router.post('/', requireAuth, requireRole('admin'), (req, res) => {
  try {
    // Validate required fields
    if (!req.body.name || !req.body.code || !req.body.department || req.body.hours_per_week === undefined) {
      return res.status(400).json({ 
        message: 'Missing required fields: name, code, department, hours_per_week' 
      });
    }

    const subjects = storage.getSubjects();
    
    // Check for duplicate code
    if (subjects.some(s => s.code === req.body.code)) {
      return res.status(400).json({ 
        message: 'Subject code already exists' 
      });
    }

    const newSubject = {
      id: uuidv4(),
      name: req.body.name,
      code: req.body.code,
      credits: req.body.credits || 3,
      department: req.body.department,
      hours_per_week: req.body.hours_per_week || 3,
      type: req.body.type || 'theory',
      created_at: new Date().toISOString()
    };
    subjects.push(newSubject);
    storage.saveSubjects(subjects);
    res.status(201).json(newSubject);
  } catch (err) {
    console.error('Error creating subject:', err);
    res.status(500).json({ message: 'Failed to save subject', error: err.message });
  }
});

router.put('/:id', requireAuth, requireRole('admin'), (req, res) => {
  try {
    const subjects = storage.getSubjects();
    const index = subjects.findIndex(s => s.id === req.params.id);
    if (index === -1) {
      return res.status(404).json({ message: 'Subject not found' });
    }

    // Check for duplicate code if code is being changed
    if (req.body.code && req.body.code !== subjects[index].code) {
      if (subjects.some(s => s.code === req.body.code)) {
        return res.status(400).json({ message: 'Subject code already exists' });
      }
    }

    subjects[index] = {
      ...subjects[index],
      name: req.body.name || subjects[index].name,
      code: req.body.code || subjects[index].code,
      credits: req.body.credits !== undefined ? req.body.credits : subjects[index].credits,
      department: req.body.department || subjects[index].department,
      hours_per_week: req.body.hours_per_week || subjects[index].hours_per_week,
      type: req.body.type || subjects[index].type,
      id: req.params.id
    };
    storage.saveSubjects(subjects);
    res.json(subjects[index]);
  } catch (err) {
    console.error('Error updating subject:', err);
    res.status(500).json({ message: 'Failed to update subject', error: err.message });
  }
});

router.delete('/:id', requireAuth, requireRole('admin'), (req, res) => {
  try {
    const subjects = storage.getSubjects();
    const filteredSubjects = subjects.filter(s => s.id !== req.params.id);
    if (subjects.length !== filteredSubjects.length) {
      storage.saveSubjects(filteredSubjects);
      res.json({ message: 'Subject deleted successfully' });
    } else {
      res.status(404).json({ message: 'Subject not found' });
    }
  } catch (err) {
    console.error('Error deleting subject:', err);
    res.status(500).json({ message: 'Failed to delete subject', error: err.message });
  }
});

module.exports = router;

