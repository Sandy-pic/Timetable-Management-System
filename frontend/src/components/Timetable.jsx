import React, { useEffect, useState } from 'react';
import api from '../api/axios';

export default function Timetable() {
  const [assignmentsJson, setAssignmentsJson] = useState('');
  const [assignmentsList, setAssignmentsList] = useState([]);
  const [days, setDays] = useState(6);
  const [periodsPerDay, setPeriodsPerDay] = useState(8);
  const [classesList, setClassesList] = useState([]);
  const [subjectsList, setSubjectsList] = useState([]);
  const [teachersList, setTeachersList] = useState([]);
  const [newAssignment, setNewAssignment] = useState({ classId: '', className: '', subjectId: '', subjectName: '', teacherId: '', teacherName: '', type: 'theory', hoursPerDay: 1, preferredDay: '', preferredPeriod: '' });
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState(null);
  const [activeTab, setActiveTab] = useState('class');

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get('/timetable');
        if (data && data.classGrid) {
          setResult(data);
        }
      } catch (err) {
        console.error('Failed to load saved timetable:', err);
      }
    })();
    // load master data
    fetchMasterData();
  }, []);

  // Auto-save the current timetable result to backend (and MongoDB when available)
  // This ensures whatever the user generated/loaded is persisted in real-time.
  useEffect(() => {
    if (!result) return;
    let cancelled = false;
    const save = async () => {
      try {
        setSaving(true);
        await api.post('/timetable/save', result);
        if (!cancelled) {
          setLastSavedAt(new Date().toISOString());
        }
      } catch (err) {
        console.warn('Realtime save failed:', err?.response?.data?.message || err.message || err);
      } finally {
        if (!cancelled) setSaving(false);
      }
    };
    // best-effort save (no blocking UI for generation), but we track status
    save();
    return () => { cancelled = true; };
  }, [result]);

  const fetchMasterData = async () => {
    try {
      const [cRes, sRes, tRes] = await Promise.all([
        api.get('/classes'),
        api.get('/subjects'),
        api.get('/teachers')
      ]);
      setClassesList(Array.isArray(cRes.data) ? cRes.data : []);
      setSubjectsList(Array.isArray(sRes.data) ? sRes.data : []);
      setTeachersList(Array.isArray(tRes.data) ? tRes.data : []);
    } catch (err) {
      console.warn('Failed to load master data:', err?.message || err);
    }
  };

  // helpers to resolve ids to human friendly names
  const getClassNameById = (id) => {
    if (!id) return '';
    const found = classesList.find(x => x.id === id || x.classId === id || x.name === id || x.className === id);
    return found ? (found.name || found.className || found.id) : id;
  };

  const getSubjectNameById = (id) => {
    if (!id) return '';
    const found = subjectsList.find(x => x.id === id || x.subjectId === id || x.name === id || x.subjectName === id);
    return found ? (found.name || found.subjectName || found.id) : id;
  };

  const getTeacherNameById = (id) => {
    if (!id) return '';
    const found = teachersList.find(x => x.id === id || x.teacherId === id || x.name === id || x.teacherName === id);
    return found ? (found.name || found.teacherName || found.id) : id;
  };

  const handleGenerate = async () => {
    setError('');
    setLoading(true);
    try {
      // use assignmentsList as the source of truth; if empty, try to parse assignmentsJson
      let parsedList = assignmentsList;
      if (!parsedList || parsedList.length === 0) {
        if (!assignmentsJson || assignmentsJson.trim() === '') {
          throw new Error('Please add assignments (use the form or Load Example) before generating.');
        }
        try {
          parsedList = JSON.parse(assignmentsJson.trim());
        } catch (parseError) {
          throw new Error('Invalid JSON format in assignments. Please check your JSON syntax.');
        }
      }

      if (!Array.isArray(parsedList) || parsedList.length === 0) {
        throw new Error('Assignments list is empty. Add at least one assignment.');
      }

      // ensure compatibility: compute hoursPerWeek from hoursPerDay if provided
      const normalized = parsedList.map(a => {
        const copy = { ...a };
        const d = Number(days) || 6;
        if (copy.hoursPerDay && !copy.hoursPerWeek) {
          copy.hoursPerWeek = Number(copy.hoursPerDay) * d;
        }
        if (!copy.hoursPerDay && copy.hoursPerWeek) {
          // derive a reasonable hoursPerDay
          copy.hoursPerDay = Math.max(1, Math.round(Number(copy.hoursPerWeek) / d));
        }
        return copy;
      });

      const { data } = await api.post('/timetable/generate', {
        assignments: normalized,
        config: { days: Number(days), periodsPerDay: Number(periodsPerDay) }
      });

      setResult(data);
    } catch (err) {
      const message = err?.response?.data?.message || err.message;
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const downloadFile = async (endpoint, filename) => {
    try {
      const response = await api.get(endpoint, { responseType: 'blob' });
      const blob = new Blob([response.data]);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err?.response?.data?.message || err.message || 'Failed to download file');
    }
  };

  // assignment list helpers
  const syncAssignmentsJson = (list) => {
    setAssignmentsList(list);
    setAssignmentsJson(JSON.stringify(list, null, 2));
  };

  const handleAddAssignment = () => {
    setError('');
    const a = { ...newAssignment };
    if (!a.classId || !a.subjectId || !a.teacherId) {
      setError('Please select class, subject and teacher for the assignment.');
      return;
    }
    // try to fill names from master lists
    const cls = classesList.find(x => x.id === a.classId || x.classId === a.classId || x.name === a.classId);
    const subj = subjectsList.find(x => x.id === a.subjectId || x.subjectId === a.subjectId || x.name === a.subjectId || x.subjectName === a.subjectId);
    const teacher = teachersList.find(x => x.id === a.teacherId || x.teacherId === a.teacherId || x.name === a.teacherId || x.teacherName === a.teacherId);
    if (cls) a.className = a.className || cls.name || cls.className || cls.id;
    if (subj) a.subjectName = a.subjectName || subj.name || subj.subjectName || subj.id;
    if (teacher) a.teacherName = a.teacherName || teacher.name || teacher.teacherName || teacher.id;

  const updated = [...assignmentsList, a];
  syncAssignmentsJson(updated);
  // reset newAssignment subject/teacher fields but keep class for convenience
  setNewAssignment(prev => ({ ...prev, subjectId: '', subjectName: '', teacherId: '', teacherName: '', preferredDay: prev.preferredDay || '', preferredPeriod: '' }));
  };

  const handleRemoveAssignment = (index) => {
    const updated = assignmentsList.filter((_, i) => i !== index);
    syncAssignmentsJson(updated);
  };

  const handleAssignmentsTextareaChange = (txt) => {
    setAssignmentsJson(txt);
    try {
      const parsed = JSON.parse(txt);
      if (Array.isArray(parsed)) {
        setAssignmentsList(parsed);
      }
    } catch (e) {
      // ignore parse errors until user finishes editing
    }
  };

  const handleDownloadPDF = (tab = 'class') => {
    if (!result) return;

    // persist current preview as the saved timetable so it remains until explicitly changed
    // save is best-effort; proceed even if save fails
    api.post('/timetable/save', result).catch(err => console.warn('Failed to save timetable before PDF:', err));

    const dayLabels = result.metadata?.daysLabels || [];
    const periodsPerDay = result.metadata?.periodsPerDay || 8;
    const periodLabels = result.metadata?.periodLabels || [];

    const buildTable = (grid, title) => {
      // Render one row per day; show breaks as vertical cells in the column where they occur
      let html = `<h3 style="margin-bottom:12px">${title}</h3>`;
      html += `<table style="border-collapse:collapse;width:100%;min-width:600px;background:#fff;border:1px solid #ddd;margin-bottom:18px">`;
      html += `<thead><tr style="background:#4a90e2;color:#fff"><th style="padding:10px;text-align:left;width:120px;color:#000;font-weight:700">Day</th>`;
      periodLabels.forEach(label => { html += `<th style="padding:10px;text-align:center;font-weight:700;font-size:13px;color:#000;text-shadow:0 1px 0 rgba(0,0,0,0.12)">${label}</th>` });
      html += `</tr></thead><tbody>`;

      const breaksMeta = result.metadata?.breaks || [];
      // map of period index (0-based) -> break object
      const breaksMap = {};
      breaksMeta.forEach(b => { if (b && typeof b.beforePeriod === 'number') breaksMap[b.beforePeriod - 1] = b; });

      dayLabels.forEach((day, dayIdx) => {
        html += `<tr style="background:${dayIdx % 2 === 0 ? '#f9fbfd' : '#ffffff'}"><td style="padding:10px;font-weight:600">${day}</td>`;
        for (let p = 0; p < periodsPerDay; p++) {
          const breakAt = breaksMap[p];
          if (breakAt) {
            // render a vertical break cell
            html += `<td style="padding:6px;text-align:center;background:#fff7e6"><div style="writing-mode:vertical-rl;transform:rotate(180deg);font-weight:700;white-space:nowrap">${breakAt.label} (${breakAt.start} - ${breakAt.end})</div></td>`;
            continue;
          }

          const cell = grid[day]?.[p];
          if (!cell) {
            html += `<td style="padding:10px;text-align:center;color:#b3bac5;background:#f5f5f5">${tab === 'class' ? 'Free Period' : '-'}</td>`;
            continue;
          }
          const isLab = cell.type === 'lab';
          const subjectDisplay = cell.subjectDisplay || cell.subjectName || getSubjectNameById(cell.subjectId) || '';
          const teacherDisplay = cell.teacherName || getTeacherNameById(cell.teacherId) || '';
          const classDisplay = cell.className || getClassNameById(cell.classId) || '';
          const displayText = tab === 'class' ? `${subjectDisplay}${teacherDisplay ? ` - ${teacherDisplay}` : ''}` : `${subjectDisplay}${classDisplay ? ` - ${classDisplay}` : ''}`;
          html += `<td style="padding:10px;text-align:center"><div style="padding:6px;border-radius:4px;background:${isLab ? '#fff8e1' : '#e8f4ff'};border:1px solid ${isLab ? '#ffd54f' : '#64b5f6'};font-size:12px"><strong>${displayText}</strong>${isLab ? '<div style="font-size:10px;color:#666;margin-top:2px">(Lab)</div>' : ''}</div></td>`;
        }
        html += `</tr>`;
      });

      html += `</tbody></table>`;
      return html;
    };

    let content = `<!doctype html><html><head><meta charset="utf-8"><title>Timetable</title>`;
    content += `<style>body{font-family: -apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica,Arial;margin:20px;color:#111} table, th, td { border: 1px solid #ddd; }</style></head><body>`;

    if (tab === 'class') {
      Object.entries(result.classGrid || {}).forEach(([classId, grid]) => {
        const firstCell = Object.values(grid).flat().find(c => c);
        const title = firstCell?.className || getClassNameById(classId) || classId;
        content += buildTable(grid, `Class: ${title}`);
      });
    } else {
      Object.entries(result.teacherGrid || {}).forEach(([teacherId, grid]) => {
        const firstCell = Object.values(grid).flat().find(c => c);
        const teacherTitle = firstCell?.teacherName || getTeacherNameById(teacherId) || teacherId;
        const title = firstCell?.teacherName ? `${teacherTitle} (${teacherId})` : `Teacher ${teacherTitle}`;
        content += buildTable(grid, title);
      });
    }

    content += `</body></html>`;

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      setError('Unable to open print window. Please allow popups for this site.');
      return;
    }
    printWindow.document.open();
    printWindow.document.write(content);
    printWindow.document.close();
    // give the new window a moment to render then call print
    setTimeout(() => {
      printWindow.focus();
      printWindow.print();
      // optionally close after printing
      // printWindow.close();
    }, 500);
  };

  const exampleAssignments = [
    // III Year CSE A - Advanced subjects
  { classId: 'CSE-III-A', className: 'III Year CSE A', subjectId: 'OOSE', subjectName: 'OOSE', type: 'theory', hoursPerDay: 1, preferredDay: 'Monday', teacherId: 'T001', teacherName: 'Prof. Kumar' },
  { classId: 'CSE-III-A', className: 'III Year CSE A', subjectId: 'GV', subjectName: 'GV', type: 'theory', hoursPerDay: 1, preferredDay: 'Tuesday', teacherId: 'T002', teacherName: 'Prof. Anita' },
  { classId: 'CSE-III-A', className: 'III Year CSE A', subjectId: 'REP', subjectName: 'REP', type: 'theory', hoursPerDay: 1, preferredDay: 'Wednesday', teacherId: 'T003', teacherName: 'Prof. Sharma' },
  { classId: 'CSE-III-A', className: 'III Year CSE A', subjectId: 'OOSE-LAB', subjectName: 'OOSE Lab', type: 'lab', hoursPerDay: 1, preferredDay: 'Thursday', teacherId: 'T001', teacherName: 'Prof. Kumar' },
  { classId: 'CSE-III-A', className: 'III Year CSE A', subjectId: 'CN', subjectName: 'Computer Networks', type: 'theory', hoursPerDay: 1, preferredDay: 'Friday', teacherId: 'T004', teacherName: 'Prof. Reddy' },
  { classId: 'CSE-III-A', className: 'III Year CSE A', subjectId: 'SE', subjectName: 'Software Engineering', type: 'theory', hoursPerDay: 1, preferredDay: 'Friday', teacherId: 'T005', teacherName: 'Prof. Meera' },
    
    // III Year CSE B - Advanced subjects
  { classId: 'CSE-III-B', className: 'III Year CSE B', subjectId: 'OOSE', subjectName: 'OOSE', type: 'theory', hoursPerDay: 1, preferredDay: 'Monday', teacherId: 'T001', teacherName: 'Prof. Kumar' },
  { classId: 'CSE-III-B', className: 'III Year CSE B', subjectId: 'GV', subjectName: 'GV', type: 'theory', hoursPerDay: 1, preferredDay: 'Tuesday', teacherId: 'T006', teacherName: 'Prof. Patel' },
  { classId: 'CSE-III-B', className: 'III Year CSE B', subjectId: 'REP', subjectName: 'REP', type: 'theory', hoursPerDay: 1, preferredDay: 'Wednesday', teacherId: 'T003', teacherName: 'Prof. Sharma' },
  { classId: 'CSE-III-B', className: 'III Year CSE B', subjectId: 'OOSE-LAB', subjectName: 'OOSE Lab', type: 'lab', hoursPerDay: 1, preferredDay: 'Thursday', teacherId: 'T001', teacherName: 'Prof. Kumar' },
  { classId: 'CSE-III-B', className: 'III Year CSE B', subjectId: 'CN', subjectName: 'Computer Networks', type: 'theory', hoursPerDay: 1, preferredDay: 'Friday', teacherId: 'T004', teacherName: 'Prof. Reddy' },
  { classId: 'CSE-III-B', className: 'III Year CSE B', subjectId: 'SE', subjectName: 'Software Engineering', type: 'theory', hoursPerDay: 1, preferredDay: 'Friday', teacherId: 'T005', teacherName: 'Prof. Meera' },
    
    // III Year CSE C - Advanced subjects
  { classId: 'CSE-III-C', className: 'III Year CSE C', subjectId: 'OOSE', subjectName: 'OOSE', type: 'theory', hoursPerDay: 1, preferredDay: 'Monday', teacherId: 'T001', teacherName: 'Prof. Kumar' },
  { classId: 'CSE-III-C', className: 'III Year CSE C', subjectId: 'GV', subjectName: 'GV', type: 'theory', hoursPerDay: 1, preferredDay: 'Tuesday', teacherId: 'T002', teacherName: 'Prof. Anita' },
  { classId: 'CSE-III-C', className: 'III Year CSE C', subjectId: 'REP', subjectName: 'REP', type: 'theory', hoursPerDay: 1, preferredDay: 'Wednesday', teacherId: 'T007', teacherName: 'Prof. Singh' },
  { classId: 'CSE-III-C', className: 'III Year CSE C', subjectId: 'OOSE-LAB', subjectName: 'OOSE Lab', type: 'lab', hoursPerDay: 1, preferredDay: 'Thursday', teacherId: 'T001', teacherName: 'Prof. Kumar' },
  { classId: 'CSE-III-C', className: 'III Year CSE C', subjectId: 'CN', subjectName: 'Computer Networks', type: 'theory', hoursPerDay: 1, preferredDay: 'Friday', teacherId: 'T004', teacherName: 'Prof. Reddy' },
  { classId: 'CSE-III-C', className: 'III Year CSE C', subjectId: 'SE', subjectName: 'Software Engineering', type: 'theory', hoursPerDay: 1, preferredDay: 'Friday', teacherId: 'T005', teacherName: 'Prof. Meera' }
  ];

  const renderTimetable = (grid, title) => {
    if (!grid || !result) return null;
    const dayLabels = result.metadata?.daysLabels || [];
    const periodsPerDay = result.metadata?.periodsPerDay || 8;
    const periodLabels = result.metadata?.periodLabels || [];
    const breaksMeta = result.metadata?.breaks || [];
    const periodTimesMeta = result.metadata?.periodTimes || [];

    return (
      <div style={{ marginBottom: 32, overflowX: 'auto' }}>
        <h3 style={{ marginBottom: 12 }}>{title}</h3>
        <table border="1" cellPadding="8" style={{ borderCollapse: 'collapse', width: '100%', minWidth: 600, backgroundColor: '#fff' }}>
          <thead>
              <tr style={{ backgroundColor: '#4a90e2', color: '#fff' }}>
              <th style={{ padding: 10, textAlign: 'left', width: 120, color: '#000', fontWeight: 700 }}>Day</th>
              {periodLabels.map((label, idx) => (
                <th key={idx} style={{ padding: 10, textAlign: 'center', fontWeight: 700, fontSize: 13, color: '#000', textShadow: '0 1px 0 rgba(0,0,0,0.12)' }}>{label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {dayLabels.map((day, dayIdx) => {
              // Render a single row per day; breaks show vertically in the period column
              const cells = [];
              for (let p = 0; p < periodsPerDay; p++) {
                const breakBefore = breaksMeta.find(b => b.beforePeriod === p + 1);
                const cell = grid[day]?.[p];

                if (breakBefore) {
                  // Render a combined cell: vertical break label on the left and the period content on the right
                  const rightContent = !cell ? (
                    <div style={{ padding: 10, textAlign: 'center', color: '#b3bac5', backgroundColor: '#f5f5f5' }}>{activeTab === 'class' ? 'Free Period' : '-'}</div>
                  ) : (
                    <div style={{ padding: 6, borderRadius: 4, backgroundColor: cell.type === 'lab' ? '#fff8e1' : '#e8f4ff', border: `1px solid ${cell.type === 'lab' ? '#ffd54f' : '#64b5f6'}`, fontSize: 12 }}>
                      <strong>{activeTab === 'class' ? `${cell.subjectDisplay || cell.subjectName || getSubjectNameById(cell.subjectId) || ''}${cell.teacherName || getTeacherNameById(cell.teacherId) ? ` - ${cell.teacherName || getTeacherNameById(cell.teacherId)}` : ''}` : `${cell.subjectDisplay || cell.subjectName || getSubjectNameById(cell.subjectId) || ''}${cell.className || getClassNameById(cell.classId) ? ` - ${cell.className || getClassNameById(cell.classId)}` : ''}`}</strong>
                      {cell.type === 'lab' && <div style={{ fontSize: 10, color: '#666', marginTop: 2 }}>(Lab)</div>}
                    </div>
                  );

                  cells.push(
                    <td key={p} style={{ padding: 6 }}>
                      <div style={{ display: 'flex', alignItems: 'stretch', minHeight: 48 }}>
                        <div style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)', fontWeight: 700, whiteSpace: 'nowrap', backgroundColor: '#fff7e6', padding: '6px 4px', display: 'flex', alignItems: 'center' }}>
                          {`${breakBefore.label} (${breakBefore.start} - ${breakBefore.end})`}
                        </div>
                        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          {rightContent}
                        </div>
                      </div>
                    </td>
                  );
                } else if (!cell) {
                  cells.push(
                    <td key={p} style={{ padding: 10, textAlign: 'center', color: '#b3bac5', backgroundColor: '#f5f5f5' }}>
                      {activeTab === 'class' ? 'Free Period' : '-'}
                    </td>
                  );
                } else {
                  const isLab = cell.type === 'lab';
                  const subjectDisplay = cell.subjectDisplay || cell.subjectName || getSubjectNameById(cell.subjectId) || '';
                  const teacherDisplay = cell.teacherName || getTeacherNameById(cell.teacherId) || '';
                  const classDisplay = cell.className || getClassNameById(cell.classId) || '';
                  const displayText = activeTab === 'class' 
                    ? `${subjectDisplay}${teacherDisplay ? ` - ${teacherDisplay}` : ''}`
                    : `${subjectDisplay}${classDisplay ? ` - ${classDisplay}` : ''}`;
                  cells.push(
                    <td key={p} style={{ padding: 10, textAlign: 'center' }}>
                      <div style={{
                        padding: 6,
                        borderRadius: 4,
                        backgroundColor: isLab ? '#fff8e1' : '#e8f4ff',
                        border: `1px solid ${isLab ? '#ffd54f' : '#64b5f6'}`,
                        fontSize: 12
                      }}>
                        <strong>{displayText}</strong>
                        {isLab && <div style={{ fontSize: 10, color: '#666', marginTop: 2 }}>(Lab)</div>}
                      </div>
                    </td>
                  );
                }
              }

                return (
                <tr key={day} style={{ backgroundColor: dayIdx % 2 === 0 ? '#f9fbfd' : '#ffffff' }}>
                  <td style={{ padding: 10, fontWeight: 700, color: '#000' }}>{day}</td>
                  {cells}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div style={{ padding: 24, maxWidth: 1400, margin: '0 auto' }}>
      <h2 style={{ marginBottom: 24 }}>Schedura</h2>

      <div style={{ backgroundColor: '#f7f9fc', border: '1px solid #dde5f0', borderRadius: 10, padding: 20, marginBottom: 28 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, marginBottom: 16 }}>
          <label style={{ display: 'flex', flexDirection: 'column', fontWeight: 600 }}>
            Working Days
            <input type="number" min={1} max={6} value={days} onChange={e => setDays(e.target.value)} style={{ marginTop: 4, padding: '6px 10px', width: 120 }} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', fontWeight: 600 }}>
            Periods per Day
            <input type="number" min={6} max={8} value={periodsPerDay} onChange={e => setPeriodsPerDay(e.target.value)} style={{ marginTop: 4, padding: '6px 10px', width: 120 }} />
          </label>
          {/* Load Example button removed per request */}
        </div>

        {/* quick assignment form */}
        <div style={{ display: 'flex', gap: 12, marginBottom: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Class</label>
            <select value={newAssignment.classId} onChange={e => setNewAssignment(prev => ({ ...prev, classId: e.target.value }))} style={{ padding: 8, minWidth: 180 }}>
              <option value="">-- select class --</option>
              {classesList.map((c, idx) => (
                <option key={idx} value={c.id || c.classId || c.name}>{c.name || c.className || c.id}</option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Subject</label>
            <select value={newAssignment.subjectId} onChange={e => setNewAssignment(prev => ({ ...prev, subjectId: e.target.value }))} style={{ padding: 8, minWidth: 220 }}>
              <option value="">-- select subject --</option>
              {subjectsList.map((s, idx) => (
                <option key={idx} value={s.id || s.subjectId || s.name}>{s.name || s.subjectName || s.id}</option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Teacher</label>
            <select value={newAssignment.teacherId} onChange={e => setNewAssignment(prev => ({ ...prev, teacherId: e.target.value }))} style={{ padding: 8, minWidth: 200 }}>
              <option value="">-- select teacher --</option>
              {teachersList.map((t, idx) => (
                <option key={idx} value={t.id || t.teacherId || t.name}>{t.name || t.teacherName || t.id}</option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Type</label>
            <select value={newAssignment.type} onChange={e => setNewAssignment(prev => ({ ...prev, type: e.target.value }))} style={{ padding: 8, minWidth: 140 }}>
              <option value="theory">Theory</option>
              <option value="lab">Lab</option>
              <option value="elective">Elective</option>
            </select>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Preferred Day</label>
            <select value={newAssignment.preferredDay} onChange={e => setNewAssignment(prev => ({ ...prev, preferredDay: e.target.value }))} style={{ padding: 8, minWidth: 160 }}>
              <option value="">-- any --</option>
              {(() => {
                const defaultDays = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
                const take = Math.max(1, Math.min(6, Number(days) || defaultDays.length));
                return defaultDays.slice(0, take).map(d => <option key={d} value={d}>{d}</option>);
              })()}
            </select>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Preferred Period</label>
            <select value={newAssignment.preferredPeriod} onChange={e => setNewAssignment(prev => ({ ...prev, preferredPeriod: e.target.value }))} style={{ padding: 8, minWidth: 140 }}>
              <option value="">-- any --</option>
              {Array.from({ length: Number(periodsPerDay) }).map((_, i) => (
                <option key={i} value={i + 1}>{`Period ${i + 1}`}</option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Periods/Day (45 min each)</label>
            <input type="number" min={1} value={newAssignment.hoursPerDay} onChange={e => setNewAssignment(prev => ({ ...prev, hoursPerDay: Number(e.target.value) }))} style={{ padding: 8, width: 120 }} />
          </div>

          {/* strictPreference UI removed per request; use JSON textarea to set strictPreference manually if needed */}

          <div>
            <button onClick={handleAddAssignment} style={{ padding: '8px 12px', backgroundColor: '#2ecc71', color: '#fff', border: 'none', borderRadius: 6, fontWeight: 600, cursor: 'pointer' }}>Add Assignment</button>
          </div>
        </div>

        {/* Class/Section creation removed from Timetable - handled in Subjects page */}

        {/* current assignments list */}
        {assignmentsList && assignmentsList.length > 0 && (
          <div style={{ marginBottom: 12, maxHeight: 160, overflow: 'auto', border: '1px solid #e6eef8', padding: 8, borderRadius: 6, background: '#fbfdff' }}>
            {assignmentsList.map((a, idx) => (
              <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 8px', borderBottom: idx < assignmentsList.length - 1 ? '1px solid #eef6ff' : 'none' }}>
                <div style={{ fontSize: 13 }}>
                  <strong>{a.className || a.classId}</strong> — {a.subjectName || a.subjectId}
                  <span style={{ color: '#666' }}> ({a.type}{a.hoursPerDay ? ` · ${a.hoursPerDay}×45min/day` : ''}{a.preferredDay ? ` · ${a.preferredDay}` : ''}{a.preferredPeriod ? ` · Period ${a.preferredPeriod}` : ''})</span>
                  <em style={{ color: '#666' }}> — {a.teacherName || a.teacherId}</em>
                </div>
                <div><button onClick={() => handleRemoveAssignment(idx)} style={{ padding: '4px 8px', borderRadius: 6, border: '1px solid #e07', background: '#fff', color: '#e07', cursor: 'pointer' }}>Remove</button></div>
              </div>
            ))}
          </div>
        )}

        <textarea
          value={assignmentsJson}
          onChange={e => handleAssignmentsTextareaChange(e.target.value)}
          rows={12}
          style={{ width: '100%', padding: 12, fontFamily: 'monospace', borderRadius: 6, border: '1px solid #ccd6eb', fontSize: 13 }}
          placeholder='[ { "classId": "CSE-III-A", "className": "III Year CSE A", "subjectId": "DBMS", "subjectName": "DBMS", "type": "theory", "hoursPerDay": 1, "preferredDay": "Monday", "preferredPeriod": 2, "teacherId": "T001", "teacherName": "Prof. Kumar" } ]  // hoursPerDay = number of 45-minute periods per day'
        />

        <div style={{ display: 'flex', gap: 12, marginTop: 16, flexWrap: 'wrap' }}>
          <button
            onClick={handleGenerate}
            disabled={loading}
            style={{ padding: '10px 20px', backgroundColor: loading ? '#9ea9b8' : '#2ecc71', color: '#fff', border: 'none', borderRadius: 6, fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer' }}
          >
            {loading ? 'Generating...' : 'Generate Timetable'}
          </button>
          
          {result && (
            <>
              <button 
                onClick={async () => {
                  if (!result) return;
                  try {
                    await api.post('/timetable/save', result);
                  } catch (err) {
                    console.warn('Failed to save timetable before Excel export:', err);
                  }
                  downloadFile('/timetable/export/excel', `timetable_${Date.now()}.xlsx`);
                }}
                style={{ padding: '10px 16px', borderRadius: 6, border: '1px solid #2c82c9', backgroundColor: '#fff', color: '#2c82c9', fontWeight: 600, cursor: 'pointer' }}
              >
                Download Excel
              </button>
              <button
                onClick={() => handleDownloadPDF('class')}
                style={{ padding: '10px 16px', borderRadius: 6, border: '1px solid #2c82c9', backgroundColor: '#fff', color: '#2c82c9', fontWeight: 600, cursor: 'pointer' }}
              >
                Print/Save Class PDF
              </button>
              <button
                onClick={() => handleDownloadPDF('teacher')}
                style={{ padding: '10px 16px', borderRadius: 6, border: '1px solid #2c82c9', backgroundColor: '#fff', color: '#2c82c9', fontWeight: 600, cursor: 'pointer' }}
              >
                Print/Save Teacher PDF
              </button>
              <div style={{ display: 'inline-flex', alignItems: 'center', marginLeft: 12 }}>
                {saving ? (
                  <span style={{ color: '#666', fontSize: 13 }}>Saving...</span>
                ) : lastSavedAt ? (
                  <span style={{ color: '#2c82c9', fontSize: 13 }}>Saved at {new Date(lastSavedAt).toLocaleTimeString()}</span>
                ) : (
                  <span style={{ color: '#999', fontSize: 13 }}>Not saved</span>
                )}
              </div>
            </>
          )}
        </div>

        {error && (
          <div style={{ marginTop: 16, padding: 12, borderRadius: 6, border: '1px solid #f6a4a4', backgroundColor: '#ffecec', color: '#b30000', whiteSpace: 'pre-wrap' }}>
            <strong>Error:</strong> {error}
          </div>
        )}
      </div>

      {result && (
        <>
          <div style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
            <button
              onClick={() => setActiveTab('class')}
              style={{
                padding: '10px 18px',
                borderRadius: 6,
                border: '1px solid',
                borderColor: activeTab === 'class' ? '#2c82c9' : '#d0d7e2',
                backgroundColor: activeTab === 'class' ? '#2c82c9' : '#fff',
                color: activeTab === 'class' ? '#fff' : '#2c82c9',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Class Timetables
            </button>
            <button
              onClick={() => setActiveTab('teacher')}
              style={{
                padding: '10px 18px',
                borderRadius: 6,
                border: '1px solid',
                borderColor: activeTab === 'teacher' ? '#2c82c9' : '#d0d7e2',
                backgroundColor: activeTab === 'teacher' ? '#2c82c9' : '#fff',
                color: activeTab === 'teacher' ? '#fff' : '#2c82c9',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Teacher Timetables
            </button>
          </div>

          {activeTab === 'class' && (
            Object.entries(result.classGrid || {}).map(([classId, grid]) => {
              const firstCell = Object.values(grid).flat().find(c => c);
              const title = firstCell?.className || classId;
              return (
                <div key={classId}>
                  {renderTimetable(grid, `Class: ${title}`)}
                </div>
              );
            })
          )}

          {activeTab === 'teacher' && (
            Object.entries(result.teacherGrid || {}).map(([teacherId, grid]) => {
              const firstCell = Object.values(grid).flat().find(c => c);
              // show only the teacher name (no internal id) in printable/exportable titles
              const title = firstCell?.teacherName ? `${firstCell.teacherName}` : `Teacher`;
              return (
                <div key={teacherId}>
                  {renderTimetable(grid, title)}
                </div>
              );
            })
          )}
        </>
      )}
    </div>
  );
}
