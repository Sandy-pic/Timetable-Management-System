const express = require('express');
const router = express.Router();
const storage = require('../data/storage');
const { requireAuth } = require('../middleware/auth');

router.get('/', requireAuth, (req, res) => {
  const notifications = storage.getNotifications();
  res.json(notifications);
});

router.post('/', requireAuth, (req, res) => {
  const notifications = storage.getNotifications();
  const newNotification = {
    id: require('uuid').v4(),
    ...req.body,
    created_at: new Date().toISOString()
  };
  notifications.push(newNotification);
  storage.saveNotifications(notifications);
  res.status(201).json(newNotification);
});

module.exports = router;

