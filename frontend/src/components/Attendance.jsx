import React, { useState, useEffect } from 'react';
import api from '../api/axios';

function Attendance() {
  const [attendance, setAttendance] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [formData, setFormData] = useState({
    teacher_id: '',
    date: new Date().toISOString().split('T')[0],
    status: 'present',
    check_in_time: '',
    check_out_time: '',
    notes: ''
  });
  const [filterDate, setFilterDate] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [attendanceRes, teachersRes] = await Promise.all([
        api.get('/attendance'),
        api.get('/teachers')
      ]);
      setAttendance(attendanceRes.data);
      setTeachers(teachersRes.data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching data:', error);
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/attendance', formData);
      resetForm();
      fetchData();
      alert('Attendance marked successfully');
    } catch (error) {
      console.error('Error marking attendance:', error);
      alert('Error marking attendance');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this attendance record?')) {
      try {
        await api.delete(`/attendance/${id}`);
        fetchData();
      } catch (error) {
        console.error('Error deleting attendance:', error);
      }
    }
  };

  const resetForm = () => {
    setFormData({
      teacher_id: '',
      date: new Date().toISOString().split('T')[0],
      status: 'present',
      check_in_time: '',
      check_out_time: '',
      notes: ''
    });
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const filteredAttendance = filterDate
    ? attendance.filter(a => a.date === filterDate)
    : attendance;

  const getAttendanceStats = () => {
    if (!filterDate) return { present: 0, absent: 0 };
    const dateAttendance = attendance.filter(a => a.date === filterDate);
    return {
      present: dateAttendance.filter(a => a.status === 'present').length,
      absent: dateAttendance.filter(a => a.status === 'absent').length
    };
  };
  const stats = getAttendanceStats();

  if (loading) {
    return <div className="loading">Loading attendance...</div>;
  }

  return (
    <div>
      <div className="card">
        <h2>Mark Attendance</h2>
        <form onSubmit={handleSubmit}>
          <div className="grid">
            <div className="form-group">
              <label>Teacher *</label>
              <select
                name="teacher_id"
                value={formData.teacher_id}
                onChange={handleChange}
                required
              >
                <option value="">Select Teacher</option>
                {teachers.map(teacher => (
                  <option key={teacher.id} value={teacher.id}>
                    {teacher.name} - {teacher.department}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Date *</label>
              <input
                type="date"
                name="date"
                value={formData.date}
                onChange={handleChange}
                required
              />
            </div>
            <div className="form-group">
              <label>Status *</label>
              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
                required
              >
                <option value="present">Present</option>
                <option value="absent">Absent</option>
              </select>
            </div>
            <div className="form-group">
              <label>Check-in Time</label>
              <input
                type="time"
                name="check_in_time"
                value={formData.check_in_time}
                onChange={handleChange}
              />
            </div>
            <div className="form-group">
              <label>Check-out Time</label>
              <input
                type="time"
                name="check_out_time"
                value={formData.check_out_time}
                onChange={handleChange}
              />
            </div>
            <div className="form-group">
              <label>Notes</label>
              <textarea
                name="notes"
                value={formData.notes}
                onChange={handleChange}
                rows="3"
              />
            </div>
          </div>
          <button type="submit" className="btn">Mark Attendance</button>
        </form>
      </div>

      <div className="card">
        <h2>Attendance Records</h2>
        <div className="form-group" style={{ maxWidth: '300px' }}>
          <label>Filter by Date</label>
          <input
            type="date"
            value={filterDate}
            onChange={(e) => setFilterDate(e.target.value)}
          />
        </div>

        {filterDate && (
          <div className="grid" style={{ marginTop: '20px', marginBottom: '20px' }}>
            <div style={{ background: '#d4edda', padding: '16px', borderRadius: '8px' }}>
              <h3 style={{ margin: 0, color: '#155724' }}>Present: {stats.present}</h3>
            </div>
            <div style={{ background: '#f8d7da', padding: '16px', borderRadius: '8px' }}>
              <h3 style={{ margin: 0, color: '#721c24' }}>Absent: {stats.absent}</h3>
            </div>
          </div>
        )}

        {filteredAttendance.length === 0 ? (
          <div className="empty-state">
            <h3>No Attendance Records</h3>
            <p>Mark attendance using the form above</p>
          </div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Teacher</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Check-in</th>
                  <th>Check-out</th>
                  <th>Notes</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredAttendance.map(record => (
                  <tr key={record.id}>
                    <td>{(record.teacher && record.teacher.name) || (teachers.find(t => t.id === (record.teacher_id || record.teacherId))?.name) || 'N/A'}</td>
                    <td>{new Date(record.date).toLocaleDateString()}</td>
                    <td>
                      <span className={`status-badge status-${record.status}`}>
                        {record.status}
                      </span>
                    </td>
                    <td>{record.check_in_time || '-'}</td>
                    <td>{record.check_out_time || '-'}</td>
                    <td>{record.notes || '-'}</td>
                    <td>
                      <button
                        className="btn btn-small btn-danger"
                        onClick={() => handleDelete(record.id)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default Attendance;
