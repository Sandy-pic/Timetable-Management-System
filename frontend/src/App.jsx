import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link } from 'react-router-dom';
import Signup from './components/Signup';
import Login from './components/Login';
import Teachers from './components/Teachers';
import Subjects from './components/Subjects';
import Attendance from './components/Attendance';
import Timetable from './components/Timetable';
import './index.css';

function App() {
  const token = localStorage.getItem('schedura_token');
  const isAuthenticated = !!token;

  return (
    <Router>
      <div className="App">
        {isAuthenticated && (
          <nav style={{ 
            backgroundColor: '#4a90e2', 
            padding: '12px 24px', 
            marginBottom: 24,
            display: 'flex',
            gap: 16,
            alignItems: 'center'
          }}>
            <Link to="/timetable" style={{ color: 'white', textDecoration: 'none', fontWeight: 'bold' }}>
              Timetable 
            </Link>
            <Link to="/teachers" style={{ color: 'white', textDecoration: 'none' }}>
              Teachers
            </Link>
            <Link to="/subjects" style={{ color: 'white', textDecoration: 'none' }}>
              Subjects
            </Link>
            <Link to="/attendance" style={{ color: 'white', textDecoration: 'none' }}>
              Attendance
            </Link>
                <div style={{ marginLeft: 'auto' }}>
              <button
                onClick={() => {
                      localStorage.removeItem('schedura_token');
                      window.location.href = '/signup';
                }}
                style={{
                  padding: '6px 12px',
                  backgroundColor: '#dc3545',
                  color: 'white',
                  border: 'none',
                  borderRadius: 4,
                  cursor: 'pointer'
                }}
              >
                Logout
              </button>
            </div>
          </nav>
        )}

        <Routes>
          <Route 
            path="/login" 
            element={isAuthenticated ? <Navigate to="/timetable" /> : <Login />} 
          />
          <Route 
            path="/signup" 
            element={isAuthenticated ? <Navigate to="/timetable" /> : <Signup />} 
          />
          <Route 
            path="/timetable" 
            element={isAuthenticated ? <Timetable /> : <Navigate to="/signup" />} 
          />
          <Route 
            path="/teachers" 
            element={isAuthenticated ? <Teachers /> : <Navigate to="/signup" />} 
          />
          <Route 
            path="/subjects" 
            element={isAuthenticated ? <Subjects /> : <Navigate to="/signup" />} 
          />
          <Route 
            path="/attendance" 
            element={isAuthenticated ? <Attendance /> : <Navigate to="/signup" />} 
          />
          <Route 
            path="/" 
            element={<Navigate to={isAuthenticated ? "/timetable" : "/signup"} />} 
          />
        </Routes>
      </div>
    </Router>
  );
}

export default App;

