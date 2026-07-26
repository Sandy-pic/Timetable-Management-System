const ExcelJS = require('exceljs');

function exportToCSV(timetableData, type = 'class') {
  const { metadata, classGrid, teacherGrid } = timetableData;
  if (!metadata) return '';

  const dayLabels = metadata.daysLabels || [];
  const periodsPerDay = metadata.periodsPerDay || 8;
  const periodLabels = metadata.periodLabels || [];

  const lines = [];

  if (type === 'teacher') {
    Object.entries(teacherGrid || {}).forEach(([teacherId, grid]) => {
      const firstCell = Object.values(grid).flat().find(c => c);
      const teacherName = firstCell?.teacherName || teacherId;
      // Only include human-friendly teacher name in CSV header — do not include internal IDs
      lines.push(`Teacher: ${teacherName}`);
      lines.push('Day,Period,Subject,Class');
      
      dayLabels.forEach(day => {
        for (let period = 0; period < periodsPerDay; period++) {
          const cell = grid[day]?.[period];
          const subject = cell?.subjectDisplay || cell?.subjectName || '';
          const className = cell?.className || '';
          lines.push(`${day},${periodLabels[period] || `P${period + 1}`},"${subject}","${className}"`);
        }
      });
      lines.push('');
    });
  } else {
    Object.entries(classGrid || {}).forEach(([classId, grid]) => {
      const firstCell = Object.values(grid).flat().find(c => c);
      const className = firstCell?.className || classId;
      // Only include human-friendly class name in CSV header — do not include internal IDs
      lines.push(`Class: ${className}`);
      lines.push('Day,Period,Subject,Teacher');
      
      dayLabels.forEach(day => {
        for (let period = 0; period < periodsPerDay; period++) {
          const cell = grid[day]?.[period];
          const subject = cell?.subjectDisplay || cell?.subjectName || '';
          const teacher = cell?.teacherName || '';
          lines.push(`${day},${periodLabels[period] || `P${period + 1}`},"${subject}","${teacher}"`);
        }
      });
      lines.push('');
    });
  }

  return lines.join('\n');
}

async function exportToExcel(timetableData) {
  const { metadata, classGrid, teacherGrid } = timetableData;
  const dayLabels = metadata.daysLabels || [];
  const periodsPerDay = metadata.periodsPerDay || 8;
  const periodLabels = metadata.periodLabels || [];

  const workbook = new ExcelJS.Workbook();

  // Class timetables
  Object.entries(classGrid || {}).forEach(([classId, grid]) => {
    const firstCell = Object.values(grid).flat().find(c => c);
    const className = firstCell?.className || classId;
    const worksheet = workbook.addWorksheet(`Class_${className}`.substring(0, 31));
    
    // Header row
    worksheet.addRow(['Day', ...periodLabels]);
    
    dayLabels.forEach(day => {
      const row = [day];
      for (let period = 0; period < periodsPerDay; period++) {
        const cell = grid[day]?.[period];
        if (cell) {
          const subject = cell.subjectDisplay || cell.subjectName || '';
          const text = `${subject} - ${cell.teacherName}${cell.type === 'lab' ? ' (Lab)' : ''}`;
          row.push(text);
        } else {
          row.push('');
        }
      }
      worksheet.addRow(row);
    });
  });

  // Teacher timetables
  Object.entries(teacherGrid || {}).forEach(([teacherId, grid]) => {
    const firstCell = Object.values(grid).flat().find(c => c);
    const teacherName = firstCell?.teacherName || teacherId;
    const sheetName = `Teacher_${teacherName}`.substring(0, 31);
    const worksheet = workbook.addWorksheet(sheetName);
    
    // Header row
    worksheet.addRow(['Day', ...periodLabels]);
    
    dayLabels.forEach(day => {
      const row = [day];
      for (let period = 0; period < periodsPerDay; period++) {
        const cell = grid[day]?.[period];
        if (cell) {
          const subject = cell.subjectDisplay || cell.subjectName || '';
          const text = `${subject} - ${cell.className}${cell.type === 'lab' ? ' (Lab)' : ''}`;
          row.push(text);
        } else {
          row.push('');
        }
      }
      worksheet.addRow(row);
    });
  });

  return workbook.xlsx.writeBuffer();
}

module.exports = { exportToCSV, exportToExcel };

