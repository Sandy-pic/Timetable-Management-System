const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, 'files');
const TEACHERS_FILE = path.join(DATA_DIR, 'teachers.json');
const SUBJECTS_FILE = path.join(DATA_DIR, 'subjects.json');
const CLASSES_FILE = path.join(DATA_DIR, 'classes.json');
const SECTIONS_FILE = path.join(DATA_DIR, 'sections.json');
const TIMETABLE_FILE = path.join(DATA_DIR, 'timetable.json');
const ATTENDANCE_FILE = path.join(DATA_DIR, 'attendance.json');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const ROOMS_FILE = path.join(DATA_DIR, 'rooms.json');
const NOTIFICATIONS_FILE = path.join(DATA_DIR, 'notifications.json');
const ASSIGNMENTS_FILE = path.join(DATA_DIR, 'assignments.json');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const initFile = (filePath, defaultData = []) => {
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, JSON.stringify(defaultData, null, 2));
  }
};

initFile(TEACHERS_FILE);
initFile(SUBJECTS_FILE);
initFile(CLASSES_FILE);
initFile(SECTIONS_FILE);
initFile(TIMETABLE_FILE);
initFile(ATTENDANCE_FILE);
initFile(USERS_FILE);
initFile(ROOMS_FILE);
initFile(NOTIFICATIONS_FILE);
initFile(ASSIGNMENTS_FILE);

const readData = (filePath) => {
  try {
    const data = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    return [];
  }
};

const writeData = (filePath, data) => {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
};

// Merge helper specifically for timetable JSON so saving partial timetables
// does not remove days/entries that are not included in the incoming payload.
const mergeTimetables = (existing = {}, incoming = {}) => {
  const merged = JSON.parse(JSON.stringify(existing || {}));

  merged.classGrid = merged.classGrid || {};
  if (incoming.classGrid) {
    Object.keys(incoming.classGrid).forEach(classId => {
      merged.classGrid[classId] = merged.classGrid[classId] || {};
      const incomingGrid = incoming.classGrid[classId] || {};
      Object.keys(incomingGrid).forEach(dayKey => {
        merged.classGrid[classId][dayKey] = incomingGrid[dayKey];
      });
    });
  }

  merged.teacherGrid = merged.teacherGrid || {};
  if (incoming.teacherGrid) {
    Object.keys(incoming.teacherGrid).forEach(teacherId => {
      merged.teacherGrid[teacherId] = merged.teacherGrid[teacherId] || {};
      const incomingGrid = incoming.teacherGrid[teacherId] || {};
      Object.keys(incomingGrid).forEach(dayKey => {
        merged.teacherGrid[teacherId][dayKey] = incomingGrid[dayKey];
      });
    });
  }

  merged.metadata = merged.metadata || {};
  if (incoming.metadata) {
    const metaKeys = ['periodTimes', 'breaks', 'periodLabels', 'days', 'periodsPerDay', 'daysLabels'];
    metaKeys.forEach(k => {
      if (incoming.metadata[k] !== undefined) merged.metadata[k] = incoming.metadata[k];
    });
    merged.metadata.generatedAt = incoming.metadata.generatedAt || merged.metadata.generatedAt || new Date().toISOString();
  } else {
    merged.metadata.generatedAt = merged.metadata.generatedAt || new Date().toISOString();
  }

  Object.keys(incoming).forEach(k => {
    if (!['classGrid', 'teacherGrid', 'metadata'].includes(k)) merged[k] = incoming[k];
  });

  return merged;
};

module.exports = {
  getTeachers: () => readData(TEACHERS_FILE),
  saveTeachers: (data) => writeData(TEACHERS_FILE, data),
  getSubjects: () => readData(SUBJECTS_FILE),
  saveSubjects: (data) => writeData(SUBJECTS_FILE, data),
  getClasses: () => readData(CLASSES_FILE),
  saveClasses: (data) => writeData(CLASSES_FILE, data),
  getSections: () => readData(SECTIONS_FILE),
  saveSections: (data) => writeData(SECTIONS_FILE, data),
  getTimetable: () => readData(TIMETABLE_FILE),
  // saveTimetable will merge with existing file to avoid accidental deletion
  // of days/entries that are not present in the incoming payload.
  saveTimetable: (data) => {
    try {
      const existing = readData(TIMETABLE_FILE) || {};
      const merged = mergeTimetables(existing, data || {});
      writeData(TIMETABLE_FILE, merged);
    } catch (err) {
      // fallback to overwrite if merge fails for any reason
      writeData(TIMETABLE_FILE, data || {});
    }
  },
  getAttendance: () => readData(ATTENDANCE_FILE),
  saveAttendance: (data) => writeData(ATTENDANCE_FILE, data),
  getUsers: () => readData(USERS_FILE),
  saveUsers: (data) => writeData(USERS_FILE, data),
  getRooms: () => readData(ROOMS_FILE),
  saveRooms: (data) => writeData(ROOMS_FILE, data),
  getNotifications: () => readData(NOTIFICATIONS_FILE),
  saveNotifications: (data) => writeData(NOTIFICATIONS_FILE, data),
  getAssignments: () => readData(ASSIGNMENTS_FILE),
  saveAssignments: (data) => writeData(ASSIGNMENTS_FILE, data)
};

