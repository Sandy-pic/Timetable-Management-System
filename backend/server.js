const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');

// Load routes
const authModule = require('./routes/auth');
const authRoutes = authModule.router;
const teacherRoutes = require('./routes/teachers');
const subjectRoutes = require('./routes/subjects');
const timetableRoutes = require('./routes/timetable');
const attendanceRoutes = require('./routes/attendance');
const classesRoutes = require('./routes/classes');
const sectionsRoutes = require('./routes/sections');
const roomsRoutes = require('./routes/rooms');
const notificationsRoutes = require('./routes/notifications');
const assignmentsRoutes = require('./routes/assignments');

const { MongoClient } = require('mongodb');

const app = express();
const PORT = process.env.PORT || 8000;

const MONGO_URL = process.env.MONGO_URL || 'mongodb://localhost:27017';
// Use requested DB name Schedura by default and allow overriding via env
const MONGO_DB = process.env.MONGO_DB || 'Schedura';
// Collection name default - can be changed via env (e.g., MONGO_COLLECTION=Post)
const MONGO_COLLECTION = process.env.MONGO_COLLECTION || 'Post';

app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Connect to MongoDB and attach db and collection to app.locals
// Use the recommended client flow for modern drivers and make collection name configurable
(async () => {
  let client;
  try {
  // Do not pass deprecated/unsupported options to MongoClient; keep defaults
  client = new MongoClient(MONGO_URL);
    await client.connect();
    const db = client.db(MONGO_DB);
    const postsCollection = db.collection(MONGO_COLLECTION);
    // separate collection for timetables (configurable via env)
    const TIMETABLE_COLLECTION = process.env.MONGO_TIMETABLE_COLLECTION || 'timetables';
    const timetablesCollection = db.collection(TIMETABLE_COLLECTION);

    app.locals.db = db;
    // provide a convenient name for route handlers
    app.locals.posts = postsCollection;
    // make timetables collection available to routes for realtime persistence
    app.locals.timetables = timetablesCollection;
    app.locals.mongoClient = client;

    // Mount routes after DB is ready so handlers can use app.locals
    app.use('/api/auth', authRoutes);
    app.use('/api/teachers', teacherRoutes);
    app.use('/api/subjects', subjectRoutes);
    app.use('/api/timetable', timetableRoutes);
    app.use('/api/attendance', attendanceRoutes);
    app.use('/api/classes', classesRoutes);
    app.use('/api/sections', sectionsRoutes);
    app.use('/api/rooms', roomsRoutes);
    app.use('/api/notifications', notificationsRoutes);
    app.use('/api/assignments', assignmentsRoutes);

    app.get('/', (req, res) => {
      res.json({ message: 'Teacher Timetable & Attendance System API' });
    });

    // Start server with error handling
    startServer(`Connected to MongoDB at ${MONGO_URL}, DB '${MONGO_DB}', collection '${MONGO_COLLECTION}'`);
  } catch (err) {
    console.error('Failed to connect to MongoDB, starting without DB:', err);

    // Mount routes even if DB is not available; handlers should check app.locals.posts
    app.use('/api/auth', authRoutes);
    app.use('/api/teachers', teacherRoutes);
    app.use('/api/subjects', subjectRoutes);
    app.use('/api/timetable', timetableRoutes);
    app.use('/api/attendance', attendanceRoutes);
    app.use('/api/classes', classesRoutes);
    app.use('/api/sections', sectionsRoutes);
    app.use('/api/rooms', roomsRoutes);
    app.use('/api/notifications', notificationsRoutes);
    app.use('/api/assignments', assignmentsRoutes);

    app.get('/', (req, res) => {
      res.json({ message: 'Teacher Timetable & Attendance System API (DB unavailable)' });
    });

    startServer('Server started (MongoDB unavailable)');
  }
})();

// Start server helper that attaches an error handler to the returned server
let serverInstance = null;
function startServer(startupMessage) {
  serverInstance = app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
    if (startupMessage) console.log(startupMessage);
  });

  serverInstance.on('error', (err) => {
    if (err && err.code === 'EADDRINUSE') {
      console.error(`Port ${PORT} is already in use. Please stop the process using that port or set a different PORT env variable.`);
      process.exit(1);
    }
    console.error('Server error:', err);
    process.exit(1);
  });
}

// Graceful shutdown: close MongoDB client if available
process.on('SIGINT', async () => {
  try {
    if (app.locals && app.locals.mongoClient) {
      console.log('Closing MongoDB connection...');
      await app.locals.mongoClient.close();
      console.log('MongoDB connection closed.');
    }
  } catch (err) {
    console.error('Error during MongoDB close:', err);
  } finally {
    process.exit(0);
  }
});

