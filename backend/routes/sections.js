const express = require('express');
const router = express.Router();
const storage = require('../data/storage');
const { requireAuth } = require('../middleware/auth');

router.get('/', (req, res) => {
  const sections = storage.getSections();
  res.json(sections);
});

router.post('/', requireAuth, (req, res) => {
  const sections = storage.getSections();
  const newSection = {
    id: require('uuid').v4(),
    ...req.body,
    created_at: new Date().toISOString()
  };
  sections.push(newSection);
  storage.saveSections(sections);
  res.status(201).json(newSection);
});

module.exports = router;

