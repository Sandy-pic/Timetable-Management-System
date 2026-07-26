const express = require('express');
const router = express.Router();
const storage = require('../data/storage');
const { requireAuth } = require('../middleware/auth');

router.get('/', (req, res) => {
  const assignments = storage.getAssignments();
  res.json(assignments);
});

router.post('/', requireAuth, (req, res) => {
  const assignments = storage.getAssignments();
  const newAssignment = {
    id: require('uuid').v4(),
    ...req.body,
    created_at: new Date().toISOString()
  };
  assignments.push(newAssignment);
  storage.saveAssignments(assignments);
  res.status(201).json(newAssignment);
});

module.exports = router;

