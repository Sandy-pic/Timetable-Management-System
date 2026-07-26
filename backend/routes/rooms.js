const express = require('express');
const router = express.Router();
const storage = require('../data/storage');
const { requireAuth } = require('../middleware/auth');

router.get('/', (req, res) => {
  const rooms = storage.getRooms();
  res.json(rooms);
});

router.post('/', requireAuth, (req, res) => {
  const rooms = storage.getRooms();
  const newRoom = {
    id: require('uuid').v4(),
    ...req.body,
    created_at: new Date().toISOString()
  };
  rooms.push(newRoom);
  storage.saveRooms(rooms);
  res.status(201).json(newRoom);
});

module.exports = router;

