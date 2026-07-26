const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function createEmptyGrid(days, periodsPerDay) {
  const grid = {};
  DAYS.slice(0, days).forEach(day => {
    grid[day] = Array.from({ length: periodsPerDay }, () => null);
  });
  return grid;
}

function isSlotAvailable(classGrid, teacherGrid, classId, teacherId, day, period, length, periodsPerDay) {
  if (period + length > periodsPerDay) {
    return false;
  }

  // Check class availability
  for (let i = 0; i < length; i++) {
    if (classGrid[classId][day][period + i] !== null) {
      return false;
    }
  }

  // Check teacher availability
  for (let i = 0; i < length; i++) {
    if (teacherGrid[teacherId][day][period + i] !== null) {
      return false;
    }
  }

  return true;
}

function countTheoryPeriodsPerDay(teacherGrid, teacherId, day, subjectId) {
  let count = 0;
  teacherGrid[teacherId][day].forEach(cell => {
    if (cell && cell.subjectId === subjectId && cell.type === 'theory') {
      count++;
    }
  });
  return count;
}

function canPlaceTheory(teacherGrid, teacherId, day, subjectId, maxTheoryPerDay = 2) {
  const currentCount = countTheoryPeriodsPerDay(teacherGrid, teacherId, day, subjectId);
  return currentCount < maxTheoryPerDay;
}

function placeAssignment(classGrid, teacherGrid, classId, teacherId, day, period, length, assignment) {
  for (let i = 0; i < length; i++) {
    classGrid[classId][day][period + i] = assignment;
    teacherGrid[teacherId][day][period + i] = assignment;
  }
}

function getEmptySlotsForClass(classGrid, classId, days, periodsPerDay) {
  const emptySlots = [];
  const dayLabels = DAYS.slice(0, days);
  
  dayLabels.forEach(day => {
    for (let period = 0; period < periodsPerDay; period++) {
      if (classGrid[classId][day][period] === null) {
        emptySlots.push({ day, period });
      }
    }
  });
  
  return emptySlots;
}

function extractYearFromClassName(className) {
  // Extract year from className like "III Year CSE A" -> "III Year"
  const match = className.match(/([IVX]+)\s+Year/i);
  return match ? match[1] + ' Year' : '';
}

function generateTimetables(assignments, config) {
  const days = config.days || 6;
  const periodsPerDay = config.periodsPerDay || 8;

  // Initialize grids
  const classGrid = {};
  const teacherGrid = {};

  // Get unique classes and teachers
  const classIds = [...new Set(assignments.map(a => a.classId))];
  const teacherIds = [...new Set(assignments.map(a => a.teacherId))];

  classIds.forEach(classId => {
    classGrid[classId] = createEmptyGrid(days, periodsPerDay);
  });

  teacherIds.forEach(teacherId => {
    teacherGrid[teacherId] = createEmptyGrid(days, periodsPerDay);
  });

  // Group assignments by priority: labs first, then by hours (prefer hoursPerDay when available)
  const sortedAssignments = [...assignments].sort((a, b) => {
    if (a.type === 'lab' && b.type !== 'lab') return -1;
    if (a.type !== 'lab' && b.type === 'lab') return 1;
    const aHours = (a.hoursPerDay != null) ? (a.hoursPerDay) : (a.hoursPerWeek || 0);
    const bHours = (b.hoursPerDay != null) ? (b.hoursPerDay) : (b.hoursPerWeek || 0);
    return (bHours) - (aHours);
  });

  // Verification object collects conflicts and expected/actual counts
  const verification = {
    teachers: {},
    classes: {},
    conflicts: []
  };

  // Build period times and breaks metadata
  // Assume default day start at 09:00 so morning break at 10:30 lands after period 2 (9:00-9:45,9:45-10:30)
  const periodTimes = []; // index -> { start: '09:00', end: '09:45' }
  const breaks = [];
  const pad = n => n.toString().padStart(2, '0');
  const timeToMinutes = (hhmm) => { const [h,m]=hhmm.split(':').map(Number); return h*60+m; };
  const minutesToTime = (mins) => `${pad(Math.floor(mins/60))}:${pad(mins%60)}`;

  let currentMinutes = timeToMinutes('09:00');
  const morningBreakStart = timeToMinutes('10:30');
  const morningBreakDuration = 20; // minutes
  // Use a fixed lunch slot as requested: 12:20 to 13:10
  const fixedLunchStart = timeToMinutes('12:20');
  const fixedLunchEnd = timeToMinutes('13:10');
  const lunchDuration = fixedLunchEnd - fixedLunchStart;
  // place lunch roughly after half of the instructional periods (after Math.floor(periodsPerDay/2))
  const lunchAfterPeriod = Math.min(Math.max(2, Math.floor(periodsPerDay / 2)), periodsPerDay - 1);
  const eveningBreakAfter = Math.min(6, periodsPerDay - 1);

  for (let p = 1; p <= periodsPerDay; p++) {
    // If current time equals morning break start, insert morning break before this period
    if (currentMinutes === morningBreakStart) {
      const bStart = currentMinutes;
      const bEnd = bStart + morningBreakDuration;
      breaks.push({ label: 'Morning Break', start: minutesToTime(bStart), end: minutesToTime(bEnd), beforePeriod: p });
      currentMinutes = bEnd;
    }

    // If we've just completed the lunchAfterPeriod, insert lunch before this period.
    // Use the fixed lunch window (12:20 - 13:10) so the break appears at the requested time.
    if (p === lunchAfterPeriod + 1) {
      // Prefer the fixed lunch window, but ensure it doesn't start in the past relative to currentMinutes.
      const bStart = Math.max(fixedLunchStart, currentMinutes);
      const bEnd = bStart + lunchDuration;
      breaks.push({ label: 'Lunch Break', start: minutesToTime(bStart), end: minutesToTime(bEnd), beforePeriod: p });
      currentMinutes = bEnd;
    }

    const start = currentMinutes;
    const end = start + 45; // each period 45 minutes
    periodTimes.push({ period: p, start: minutesToTime(start), end: minutesToTime(end) });
    currentMinutes = end;

    // Evening break insertion after designated period
    if (p === eveningBreakAfter) {
      const bStart = currentMinutes;
      const bEnd = bStart + 20;
      breaks.push({ label: 'Evening Break', start: minutesToTime(bStart), end: minutesToTime(bEnd), afterPeriod: p });
      currentMinutes = bEnd;
    }
  }
  // Helper: find any fallback slot that fits the requested length
  function findFallbackSlot(classGrid, teacherGrid, classId, teacherId, subjectId, length, days, periodsPerDay) {
    const dayLabels = DAYS.slice(0, days);
    for (const day of dayLabels) {
      for (let p = 0; p <= periodsPerDay - length; p++) {
        // theory daily limit check
        const cellIsTheory = true; // we'll check subjectId/type externally when calling
        // Check availability
        if (!isSlotAvailable(classGrid, teacherGrid, classId, teacherId, day, p, length, periodsPerDay)) continue;
        // If subjectId is theory, ensure teacher won't exceed max theory per day
        const currentTheoryCount = countTheoryPeriodsPerDay(teacherGrid, teacherId, day, subjectId);
        if (currentTheoryCount + length > 2) continue;
        return { day, period: p };
      }
    }
    return null;
  }

  // Helper: find fallback slot but only on a specific day (do not search other days)
  function findFallbackSlotOnDay(classGrid, teacherGrid, classId, teacherId, subjectId, length, day, periodsPerDay) {
    for (let p = 0; p <= periodsPerDay - length; p++) {
      if (!isSlotAvailable(classGrid, teacherGrid, classId, teacherId, day, p, length, periodsPerDay)) continue;
      const currentTheoryCount = countTheoryPeriodsPerDay(teacherGrid, teacherId, day, subjectId);
      if (currentTheoryCount + length > 2) continue;
      return { day, period: p };
    }
    return null;
  }

  // Process each assignment with soft/strict preference support
  sortedAssignments.forEach(assignment => {
    const { classId, teacherId, subjectId, subjectName, teacherName, className, type } = assignment;
    const isLab = type === 'lab';
    const requestedLength = assignment.hoursPerDay ? Number(assignment.hoursPerDay) : (isLab ? 3 : 1);

    const year = extractYearFromClassName(className);
    const subjectDisplay = year ? `${year} - ${subjectName}` : subjectName;

    const assignmentData = {
      subjectId,
      subjectName,
      subjectDisplay,
      teacherId,
      teacherName,
      classId,
      className,
      type,
      year
    };

    const strict = !!assignment.strictPreference;

    // If preferredDay+preferredPeriod provided, try preferred first.
    // IMPORTANT: when a preferred day (and optionally period) is provided we must confine placement to that day —
    // do not fall back to other days. This ensures a subject assigned to a specific period/day appears only there.
    if (assignment.preferredDay && assignment.preferredPeriod != null) {
      const day = assignment.preferredDay;
      const startIdx = Number(assignment.preferredPeriod) - 1;
      if (Number.isNaN(startIdx) || startIdx < 0 || startIdx >= periodsPerDay) {
        verification.conflicts.push({ assignment: assignmentData, reason: `Invalid preferredPeriod: ${assignment.preferredPeriod}` });
        return;
      }
      const length = Math.max(1, requestedLength);
      if (startIdx + length > periodsPerDay) {
        verification.conflicts.push({ assignment: assignmentData, reason: `Preferred start ${assignment.preferredPeriod} with length ${length} exceeds periodsPerDay` });
        return;
      }

      if (isSlotAvailable(classGrid, teacherGrid, classId, teacherId, day, startIdx, length, periodsPerDay)) {
        placeAssignment(classGrid, teacherGrid, classId, teacherId, day, startIdx, length, assignmentData);
        return;
      }

      // preferred occupied
      if (strict) {
        verification.conflicts.push({ assignment: assignmentData, reason: `Preferred slot(s) not available at ${day} period ${assignment.preferredPeriod}` });
        return;
      }

      // soft preference -> try only other periods on the same preferred day (do NOT search other days)
      const fallbackOnDay = findFallbackSlotOnDay(classGrid, teacherGrid, classId, teacherId, subjectId, length, day, periodsPerDay);
      if (fallbackOnDay) {
        placeAssignment(classGrid, teacherGrid, classId, teacherId, fallbackOnDay.day, fallbackOnDay.period, length, assignmentData);
        return;
      }

      // Do not place this assignment on other days when a preferredDay was provided.
      verification.conflicts.push({ assignment: assignmentData, reason: `No available slot found on preferred day ${day} for ${subjectName}` });
      return;
    }

    // If preferredDay provided but preferredPeriod is NOT provided, try to place only on that day (any period),
    // do not search other days for this assignment.
    if (assignment.preferredDay && assignment.preferredPeriod == null) {
      const day = assignment.preferredDay;
      const length = Math.max(1, requestedLength);
      const fallbackOnDay = findFallbackSlotOnDay(classGrid, teacherGrid, classId, teacherId, subjectId, length, day, periodsPerDay);
      if (fallbackOnDay) {
        placeAssignment(classGrid, teacherGrid, classId, teacherId, fallbackOnDay.day, fallbackOnDay.period, length, assignmentData);
        return;
      }
      if (strict) {
        verification.conflicts.push({ assignment: assignmentData, reason: `Preferred day ${day} has no available slots and strict preference set` });
        return;
      }
      verification.conflicts.push({ assignment: assignmentData, reason: `No available slot found on preferred day ${day} for ${subjectName}` });
      return;
    }

    // No preferred slot provided
    if (strict) {
      verification.conflicts.push({ assignment: assignmentData, reason: 'Not placed: missing preferredDay or preferredPeriod and strict preference set' });
      return;
    }

    // Soft placement: find any available slot
    const fallbackAny = findFallbackSlot(classGrid, teacherGrid, classId, teacherId, subjectId, Math.max(1, requestedLength), days, periodsPerDay);
    if (fallbackAny) {
      placeAssignment(classGrid, teacherGrid, classId, teacherId, fallbackAny.day, fallbackAny.period, Math.max(1, requestedLength), assignmentData);
    } else {
      verification.conflicts.push({ assignment: assignmentData, reason: `No available slot found for ${subjectName}` });
    }
  });

  // Verification (declared earlier)

  teacherIds.forEach(teacherId => {
    const expected = assignments
      .filter(a => a.teacherId === teacherId)
      .reduce((sum, a) => {
        if (a.hoursPerDay != null) {
          // if a preferredDay is set, hoursPerDay applies only once per week
          if (a.preferredDay) return sum + Number(a.hoursPerDay || 0);
          // otherwise assume hoursPerDay applies every working day
          return sum + Number(a.hoursPerDay || 0) * days;
        }
        return sum + (a.hoursPerWeek || 0);
      }, 0);
    let actual = 0;
    const dayLabels = DAYS.slice(0, days);
    dayLabels.forEach(day => {
      teacherGrid[teacherId][day].forEach(cell => {
        if (cell) actual++;
      });
    });
    verification.teachers[teacherId] = { expected, actual, match: expected === actual };
  });

  classIds.forEach(classId => {
    const expected = assignments
      .filter(a => a.classId === classId)
      .reduce((sum, a) => {
        if (a.hoursPerDay != null) {
          if (a.preferredDay) return sum + Number(a.hoursPerDay || 0);
          return sum + Number(a.hoursPerDay || 0) * days;
        }
        return sum + (a.hoursPerWeek || 0);
      }, 0);
    let actual = 0;
    const dayLabels = DAYS.slice(0, days);
    dayLabels.forEach(day => {
      classGrid[classId][day].forEach(cell => {
        if (cell) actual++;
      });
    });
    verification.classes[classId] = { expected, actual, match: expected === actual };
  });

  return {
    classGrid,
    teacherGrid,
    days,
    periodsPerDay,
    verification,
    periodTimes,
    breaks
  };
}

module.exports = { generateTimetables, DAYS };
