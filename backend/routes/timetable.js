const express = require('express');
const router = express.Router();
const storage = require('../data/storage');
const { generateTimetables, DAYS } = require('../services/scheduler');
const { exportToCSV, exportToExcel } = require('../services/exportService');

router.post('/generate', async (req, res) => {
  try {
    const { assignments, config } = req.body;

    if (!Array.isArray(assignments) || assignments.length === 0) {
      return res.status(400).json({ message: 'assignments (non-empty array) required' });
    }

    // Validate assignments (accept either hoursPerWeek or hoursPerDay)
    for (const assignment of assignments) {
      if (!assignment.classId || !assignment.className || !assignment.subjectId || !assignment.subjectName ||
          !assignment.teacherId || !assignment.teacherName || !assignment.type || (assignment.hoursPerWeek === undefined && assignment.hoursPerDay === undefined)) {
        return res.status(400).json({
          message: 'Each assignment must include: classId, className, subjectId, subjectName, teacherId, teacherName, type, and hoursPerWeek or hoursPerDay'
        });
      }
      if (!['theory', 'lab'].includes(assignment.type)) {
        return res.status(400).json({ message: 'type must be "theory" or "lab"' });
      }
      if (assignment.hoursPerWeek < 1) {
        return res.status(400).json({ message: 'hoursPerWeek must be at least 1' });
      }
    }

    const days = (config && config.days) || 6;
    const periodsPerDay = (config && config.periodsPerDay) || 8;

    if (days < 1 || days > 6) {
      return res.status(400).json({ message: 'days must be between 1 and 6' });
    }
    if (periodsPerDay < 6 || periodsPerDay > 8) {
      return res.status(400).json({ message: 'periodsPerDay must be between 6 and 8' });
    }

    const result = generateTimetables(assignments, { days, periodsPerDay });

    const periodLabels = (result && result.periodTimes) ? result.periodTimes.map(p => `${p.start}-${p.end}`) : Array.from({ length: periodsPerDay }, (_, i) => `P${i + 1}`);

    const timetableData = {
      ...result,
      metadata: {
        days,
        periodsPerDay,
        daysLabels: DAYS.slice(0, days),
        periodLabels,
        periodTimes: result.periodTimes || [],
        breaks: result.breaks || [],
        generatedAt: new Date().toISOString()
      }
    };

    // NOTE: do not auto-save generated timetable. Generation should be treated as a preview
    // and saved only when the user explicitly chooses to save/download.
    res.json(timetableData);
  } catch (error) {
    console.error('Timetable generation error:', error);
    res.status(500).json({ message: error.message || 'Failed to generate timetable' });
  }
});

router.get('/', (req, res) => {
  const timetable = storage.getTimetable();
  res.json(timetable || {});
});

router.get('/export/csv', (req, res) => {
  try {
    const timetable = storage.getTimetable();
    if (!timetable || !timetable.classGrid) {
      return res.status(404).json({ message: 'No timetable available. Generate a timetable first.' });
    }
    const type = req.query.type === 'teacher' ? 'teacher' : 'class';
    const csv = exportToCSV(timetable, type);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="timetable_${type}_${Date.now()}.csv"`);
    res.send(csv);
  } catch (error) {
    res.status(500).json({ message: 'Failed to export CSV', error: error.message });
  }
});

router.get('/export/excel', async (req, res) => {
  try {
    const timetable = storage.getTimetable();
    if (!timetable || !timetable.classGrid) {
      return res.status(404).json({ message: 'No timetable available. Generate a timetable first.' });
    }
    const buffer = await exportToExcel(timetable);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="timetable_${Date.now()}.xlsx"`);
    res.send(buffer);
  } catch (error) {
    res.status(500).json({ message: 'Failed to export Excel', error: error.message });
  }
});

module.exports = router;
