const express = require('express');
const router = express.Router();
const storage = require('../data/storage');
const { requireAuth } = require('../middleware/auth');

router.get('/', (req, res) => {
  const classes = storage.getClasses();
  res.json(classes);
});

router.post('/', requireAuth, (req, res) => {
  const classes = storage.getClasses();
  const newClass = {
    id: require('uuid').v4(),
    ...req.body,
    created_at: new Date().toISOString()
  };
  classes.push(newClass);
  storage.saveClasses(classes);
  res.status(201).json(newClass);
});

module.exports = router;

