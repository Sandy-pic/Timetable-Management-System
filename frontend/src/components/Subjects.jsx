import React, { useState, useEffect } from 'react';
import api from '../api/axios';

export default function Subjects() {
  const [subjects, setSubjects] = useState([]);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    credits: 3,
    department: '',
    hours_per_week: 3,
    type: 'theory'
  });
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);
  const [classes, setClasses] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [sections, setSections] = useState([]);
  const [newClass, setNewClass] = useState({ name: '', code: '' });
  const [newSection, setNewSection] = useState({ class_id: '', name: '', code: '' });
  const [newClassSection, setNewClassSection] = useState({ className: '', classCode: '', sectionName: '', sectionCode: '' });
  const [newAssignment, setNewAssignment] = useState({ teacher_id: '', class_id: '', subject_id: '' });

  useEffect(() => {
    fetchSubjects();
  }, []);

  const fetchSubjects = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get('/subjects');
      setSubjects(response.data || []);
      // also fetch assignments so Subjects list can show assigned classes
      try {
        const aRes = await api.get('/assignments');
        setAssignments(aRes.data || []);
      } catch (aErr) {
        console.error('Error fetching assignments:', aErr);
      }
    } catch (err) {
      console.error('Error fetching subjects:', err);
      const errorMsg = err?.response?.data?.message || err?.message || 'Failed to load subjects';
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  // Helper to resolve class names for a subject using assignments, sections and classes
  const getAssignedClassNames = (subjectId) => {
    const assigned = assignments.filter(a => a.subject_id === subjectId);
    if (!assigned || assigned.length === 0) return '-';
    const names = assigned.map(a => {
      // prefer explicit class_id on assignment
      if (a.class_id) {
        const cls = classes.find(c => c.id === a.class_id);
        if (cls) return cls.name || cls.className || a.class_name || a.classId || a.class_id;
        return a.class_name || a.classId || a.class_id;
      }
      // if section_id available, try to resolve to class name
      if (a.section_id) {
        const section = sections.find(s => s.id === a.section_id);
        if (section) {
          const cls = classes.find(c => c.id === section.class_id);
          if (cls) return cls.name || `${cls.year || ''}-${cls.branch || ''}`;
        }
      }
      // fallback to any year/branch on assignment
      return a.class_name || `${a.year || ''}-${a.branch || ''}`.replace(/(^-|-$)/g, '') || '-';
    });
    // unique and join
    return Array.from(new Set(names)).join(', ');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setMessage(null);

    // debug: inspect current auth token when submitting
    const currentToken = localStorage.getItem('schedura_token');
    console.debug('Submitting subject form; token=', currentToken);

    try {
      if (editing) {
        await api.put(`/subjects/${editing}`, formData);
        setMessage('Subject updated');
      } else {
        await api.post('/subjects', formData);
        setMessage('Subject added');
      }
      resetForm();
      await fetchSubjects();
    } catch (err) {
      console.error('Error saving subject:', err);
      const errorMsg = err?.response?.data?.message || err?.message || 'Failed to save subject';
      setError(errorMsg);
      setTimeout(() => setError(null), 5000);
    } finally {
      setSaving(false);
      setTimeout(() => setMessage(null), 3000);
    }
  };

  const handleEdit = (subject) => {
    // ensure form has the same shape as API returns
    setFormData({
      name: subject.name || '',
      code: subject.code || '',
      credits: subject.credits || 3,
      department: subject.department || '',
      hours_per_week: subject.hours_per_week || 3,
      type: subject.type || 'theory'
    });
    setEditing(subject.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this subject?')) {
      try {
        await api.delete(`/subjects/${id}`);
        setMessage('Subject deleted');
        fetchSubjects();
        setTimeout(() => setMessage(null), 3000);
      } catch (err) {
        console.error('Error deleting subject:', err);
        const errorMsg = err?.response?.data?.message || err?.message || 'Failed to delete subject';
        setError(errorMsg);
        setTimeout(() => setError(null), 5000);
      }
    }
  };

  const userRole = JSON.parse(localStorage.getItem('user') || '{}').role || '';
  const isAdmin = userRole === 'admin';

  

  const fetchClasses = async () => {
    try {
      const res = await api.get('/classes');
      setClasses(res.data || []);
    } catch (err) {
      console.error('Error fetching classes:', err);
    }
  };

  const fetchTeachers = async () => {
    try {
      const res = await api.get('/teachers');
      setTeachers(res.data || []);
    } catch (err) {
      console.error('Error fetching teachers:', err);
    }
  };

  const fetchSections = async () => {
    try {
      const res = await api.get('/sections');
      setSections(res.data || []);
    } catch (err) {
      console.error('Error fetching sections:', err);
    }
  };

  const createClass = async (e) => {
    e.preventDefault();
    try {
      await api.post('/classes', newClass);
      setMessage('Class created successfully');
      setNewClass({ name: '', code: '' });
      setTimeout(() => setMessage(null), 3000);
      await fetchClasses();
    } catch (err) {
      console.error('Error creating class:', err);
      const errorMsg = err?.response?.data?.message || err?.message || 'Error creating class';
      setError(errorMsg);
      setTimeout(() => setError(null), 5000);
    }
  };

  const createSection = async (e) => {
    e.preventDefault();
    try {
      await api.post('/sections', newSection);
      setMessage('Section created successfully');
      setNewSection({ class_id: '', name: '', code: '' });
      setTimeout(() => setMessage(null), 3000);
      await fetchSections();
    } catch (err) {
      console.error('Error creating section:', err);
      const errorMsg = err?.response?.data?.message || err?.message || 'Error creating section';
      setError(errorMsg);
      setTimeout(() => setError(null), 5000);
    }
  };

  const createClassAndSection = async (e) => {
    e.preventDefault();
    try {
      const classPayload = { name: newClassSection.className };
      const { data: createdClass } = await api.post('/classes', classPayload);
      setMessage('Class created successfully');
      setNewClassSection({ className: '', classCode: '', sectionName: '', sectionCode: '' });
      setTimeout(() => setMessage(null), 3000);
      await fetchClasses();
    } catch (err) {
      console.error('Error creating class:', err);
      const errorMsg = err?.response?.data?.message || err?.message || 'Error creating class';
      setError(errorMsg);
      setTimeout(() => setError(null), 5000);
    }
  };

  const createAssignment = async (e) => {
    e.preventDefault();
    try {
      // post assignment with class_id instead of section_id
      const payload = {
        teacher_id: newAssignment.teacher_id,
        class_id: newAssignment.class_id,
        subject_id: newAssignment.subject_id
      };
      await api.post('/assignments', payload);
      setMessage('Assignment created successfully');
      setNewAssignment({ teacher_id: '', class_id: '', subject_id: '' });
      setTimeout(() => setMessage(null), 3000);
      // refresh assignments and sections
      try { const aRes = await api.get('/assignments'); setAssignments(aRes.data || []); } catch(e){}
      await fetchSections();
    } catch (err) {
      console.error('Error creating assignment:', err);
      const errorMsg = err?.response?.data?.message || err?.message || 'Error creating assignment';
      setError(errorMsg);
      setTimeout(() => setError(null), 5000);
    }
  };

  

  const resetForm = () => {
    setFormData({
      name: '',
      code: '',
      credits: 3,
      department: '',
      hours_per_week: 3,
      type: 'theory'
    });
    setEditing(null);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: (name === 'credits' || name === 'hours_per_week') ? parseInt(value, 10) || 0 : value
    }));
  };

  useEffect(() => {
    if (isAdmin) fetchClasses();
  }, [isAdmin]);

  useEffect(() => {
    if (isAdmin) {
      fetchTeachers();
      fetchSections();
    }
  }, [isAdmin]);

  return (
    <div style={{ padding: 24 }}>
      <div className="card">
        <h2>{editing ? 'Edit Subject' : 'Add New Subject'}</h2>
        {message && <div className="toast success">{message}</div>}
        {error && <div className="toast error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="grid master-grid">
            <div className="form-group">
              <label>Subject Name *</label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
              />
            </div>
            <div className="form-group">
              <label>Type *</label>
              <select name="type" value={formData.type} onChange={handleChange} required>
                <option value="theory">Theory</option>
                <option value="elective">Elective</option>
                <option value="laboratory">Laboratory</option>
                <option value="seminar">Seminar</option>
                <option value="project">Project</option>
                <option value="internship">Internship</option>
                <option value="extracurricular">Extracurricular</option>
              </select>
            </div>
            <div className="form-group">
              <label>Subject Code *</label>
              <input
                type="text"
                name="code"
                value={formData.code}
                onChange={handleChange}
                required
              />
            </div>
            <div className="form-group">
              <label>Credits</label>
              <input
                type="number"
                name="credits"
                value={formData.credits}
                onChange={handleChange}
                min="1"
                max="10"
              />
            </div>
            <div className="form-group">
              <label>Department *</label>
              <input
                type="text"
                name="department"
                value={formData.department}
                onChange={handleChange}
                required
              />
            </div>
            <div className="form-group">
              <label>Hours per Week *</label>
              <input
                type="number"
                name="hours_per_week"
                value={formData.hours_per_week}
                onChange={handleChange}
                min="1"
                max="20"
                required
              />
              <small style={{ color: '#666', display: 'block', marginTop: '4px' }}>
                Number of periods (45 min each) per week
              </small>
            </div>
          </div>
          <div className="actions">
            <button type="submit" className="btn" disabled={saving}>
              {saving ? (editing ? 'Updating...' : 'Saving...') : (editing ? 'Update Subject' : 'Add Subject')}
            </button>
            {editing && (
              <button type="button" className="btn btn-secondary" onClick={resetForm} disabled={saving}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h2>Subjects List</h2>
        {loading ? (
          <div className="loading">Loading subjects...</div>
        ) : subjects.length === 0 ? (
          <div className="empty-state">
            <h3>No Subjects Yet</h3>
            <p>Add your first subject using the form above</p>
          </div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Subject Name</th>
                  <th>Type</th>
                  <th>Assigned Classes</th>
                  <th>Code</th>
                  <th>Credits</th>
                  <th>Department</th>
                  <th>Hours/Week</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {subjects.map(subject => (
                  <tr key={subject.id}>
                    <td>{subject.name}</td>
                    <td>{subject.type || '-'}</td>
                    <td>{getAssignedClassNames(subject.id)}</td>
                    <td>{subject.code}</td>
                    <td>{subject.credits}</td>
                    <td>{subject.department}</td>
                    <td>{subject.hours_per_week || '-'}</td>
                    <td>
                      <div className="actions">
                        <button
                          className="btn btn-small"
                          onClick={() => handleEdit(subject)}
                        >
                          Edit
                        </button>
                        <button
                          className="btn btn-small btn-danger"
                          onClick={() => handleDelete(subject.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {isAdmin && (
        <div className="card" style={{ marginTop: 16 }}>
          <div className="grid master-grid">
            <form onSubmit={createClassAndSection} className="form-group">
              <h3>Create Class</h3>
              <input type="text" placeholder="Class name (e.g. III Year CSE A)" value={newClassSection.className} onChange={(e)=>setNewClassSection(prev=>({...prev,className:e.target.value}))} required />
              <button className="btn" type="submit">Create Class</button>
            </form>
            <form onSubmit={createAssignment} className="form-group">
              <h3>Assign Teacher to Class for Subject</h3>
              <select value={newAssignment.teacher_id} onChange={(e)=>setNewAssignment(prev=>({...prev,teacher_id:e.target.value}))} required>
                <option value="">Select Teacher</option>
                {teachers.map(t=> <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
              <select value={newAssignment.class_id} onChange={(e)=>setNewAssignment(prev=>({...prev,class_id:e.target.value}))} required>
                <option value="">Select Class</option>
                {classes.map(c=> <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <select value={newAssignment.subject_id} onChange={(e)=>setNewAssignment(prev=>({...prev,subject_id:e.target.value}))} required>
                <option value="">Select Subject</option>
                {subjects.map(su=> <option key={su.id} value={su.id}>{su.name}</option>)}
              </select>
              <button className="btn" type="submit">Create Assignment</button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

