const express = require('express');
const router = express.Router();
const storage = require('../data/storage');
const { requireAuth } = require('../middleware/auth');

router.get('/', requireAuth, (req, res) => {
  const attendance = storage.getAttendance();
  res.json(attendance);
});

router.post('/', requireAuth, (req, res) => {
  const attendance = storage.getAttendance();
  const newRecord = {
    id: require('uuid').v4(),
    ...req.body,
    created_at: new Date().toISOString()
  };
  attendance.push(newRecord);
  storage.saveAttendance(attendance);
  res.status(201).json(newRecord);
});

module.exports = router;

