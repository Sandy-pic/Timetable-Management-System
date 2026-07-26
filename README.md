# Automatic Timetable Generator System

A comprehensive college timetable generator that automatically creates conflict-free timetables for multiple teachers and classes.

## ✅ All Requirements Implemented

### 1. Multiple Departments, Years, and Sections
- ✅ Supports any number of classes (e.g., III Year CSE A, III Year CSE B, III Year CSE C)
- ✅ Handled via `classId` and `className` in assignments

### 2. Teacher Assignments
- ✅ Each teacher can have multiple subjects
- ✅ Supports department, year, and section assignments
- ✅ Subject type: theory or lab
- ✅ Configurable hours per week for each subject

### 3. Timetable Generation
- ✅ **Teacher-wise timetables**: Shows which class each teacher has for each period
- ✅ **Class-wise timetables**: Shows which subject and teacher each class has for each period
- ✅ **Conflict-free scheduling**: 
  - Teachers cannot have two classes at the same time
  - Classes cannot have two subjects/teachers in the same period

### 4. Lab Sessions
- ✅ Labs are scheduled as **3 continuous periods** (cannot be broken)
- ✅ Labs cannot overlap with other subjects
- ✅ Theory subjects occupy **single 1-hour periods**

### 5. Configurable Schedule
- ✅ **6 working days** (Monday to Saturday)
- ✅ **6 to 8 periods per day** (configurable)

### 6. Dynamic Handling
- ✅ Handles **N number of teachers** dynamically
- ✅ Handles **N number of classes** dynamically

### 7. Input Format
- ✅ Teacher names
- ✅ Subjects with type (theory/lab)
- ✅ Class name (year & section)
- ✅ Number of hours per week for each subject

### 8. Output Format
- ✅ **Teacher-wise Timetable**: Separate tab showing all teacher schedules
- ✅ **Class-wise Timetable**: Separate tab showing all class schedules
- ✅ Tables show days (Monday–Saturday) as rows and periods as columns
- ✅ Each cell displays subject name and teacher (e.g., "DBMS – Prof. Kumar")

### 9. Export Functionality
- ✅ Export to **Excel (.xlsx)** format
- ✅ Separate sheets for each teacher and each class
- ✅ Properly formatted tables

### 10. Validation & Quality
- ✅ Every teacher's load matches assigned hours per week
- ✅ Every class has all required subjects distributed evenly
- ✅ Labs are scheduled contiguously (3 periods)
- ✅ No overlapping between teachers or classes

## 🚀 Quick Start

### Prerequisites
- Node.js (LTS version recommended)
- npm (comes with Node.js)

### Installation

1. **Install Backend Dependencies**
   ```powershell
   cd backend
   npm install
   ```

2. **Install Frontend Dependencies**
   ```powershell
   cd frontend
   npm install
   ```

### Running the Application

1. **Start Backend Server** (Terminal 1)
   ```powershell
   cd backend
   npm run dev
   ```
   Server runs on `http://localhost:5000`

2. **Start Frontend Server** (Terminal 2)
   ```powershell
   cd frontend
   npm run dev
   ```
   Frontend runs on `http://localhost:3000`

3. **Access the Application**
   - Open `http://localhost:3000` in your browser
   - Sign up to create your first account (will be admin)
   - Navigate to "Timetable Generator"

## 📝 Input Format

### Assignment JSON Structure

Each assignment represents a subject taught by a teacher to a class:

```json
[
  {
    "classId": "CSE-III-A",
    "className": "III Year CSE A",
    "subjectId": "DBMS",
    "subjectName": "DBMS",
    "type": "theory",
    "hoursPerWeek": 4,
    "teacherId": "T001",
    "teacherName": "Prof. Kumar"
  },
  {
    "classId": "CSE-III-A",
    "className": "III Year CSE A",
    "subjectId": "DBMS-LAB",
    "subjectName": "DBMS Lab",
    "type": "lab",
    "hoursPerWeek": 3,
    "teacherId": "T002",
    "teacherName": "Prof. Anita"
  }
]
```

### Field Descriptions

- **classId**: Unique identifier for the class (e.g., "CSE-III-A")
- **className**: Display name for the class (e.g., "III Year CSE A")
- **subjectId**: Unique identifier for the subject (e.g., "DBMS")
- **subjectName**: Display name for the subject (e.g., "DBMS")
- **type**: Either "theory" or "lab"
- **hoursPerWeek**: Number of hours per week (for labs, this will be converted to 3-hour sessions)
- **teacherId**: Unique identifier for the teacher (e.g., "T001")
- **teacherName**: Display name for the teacher (e.g., "Prof. Kumar")

## 🎯 How to Use

1. **Configure Settings**
   - Set number of working days (1-6, default: 6)
   - Set periods per day (6-8, default: 6)

2. **Enter Assignments**
   - Click "Load Example" to see sample data
   - Modify or enter your own assignments in JSON format
   - Each assignment links a teacher, subject, and class

3. **Generate Timetable**
   - Click "Generate Timetable"
   - System automatically:
     - Schedules labs as 3 continuous periods
     - Schedules theory as single periods
     - Avoids all conflicts
     - Distributes subjects evenly

4. **View Timetables**
   - **Student/Class Timetables Tab**: View schedules for each class
   - **Teacher Timetables Tab**: View schedules for each teacher
   - Switch between tabs to see different views

5. **Export to Excel**
   - Click "Export to Excel"
   - Download includes separate sheets for each teacher and class

## 🔧 Technical Details

### Backend
- **Framework**: Node.js with Express
- **Language**: JavaScript
- **Storage**: JSON file-based storage
- **Algorithm**: Conflict-free scheduling with priority-based placement

### Frontend
- **Framework**: React with Vite
- **Language**: JavaScript (ES6+)
- **UI**: Modern, responsive design with tab navigation
- **Export**: Excel export using xlsx library

### Scheduling Algorithm

1. **Priority Ordering**
   - Labs scheduled first (harder to place)
   - Theory scheduled after labs
   - Higher hours prioritized within each type

2. **Conflict Detection**
   - Checks both class grid and teacher grid
   - Ensures no double-booking

3. **Slot Selection**
   - Prefers earlier days and periods
   - Distributes evenly across the week

## 📊 Example Output

### Class Timetable (Student View)
```
Day        | P1          | P2          | P3          | P4
-----------|-------------|-------------|-------------|-------------
Monday     | DBMS        | OS          | -           | DBMS
           | Prof. Kumar | Prof. Sharma|             | Prof. Kumar
-----------|-------------|-------------|-------------|-------------
Tuesday    | DBMS Lab    | DBMS Lab    | DBMS Lab    | OS
           | Prof. Anita | Prof. Anita | Prof. Anita | Prof. Sharma
```

### Teacher Timetable
```
Day        | P1          | P2          | P3          | P4
-----------|-------------|-------------|-------------|-------------
Monday     | DBMS        | -           | -           | DBMS
           | CSE-III-A   |             |             | CSE-III-B
-----------|-------------|-------------|-------------|-------------
Tuesday    | -           | -           | -           | -
```

## 🛠️ Troubleshooting

### Common Issues

1. **"Unable to place lab/subject" error**
   - Solution: Reduce hours per week or increase periods per day
   - Check if total hours exceed available slots

2. **Port already in use**
   - Solution: Change port in `backend/server.js` or `frontend/vite.config.js`

3. **Dependencies not installing**
   - Solution: Ensure Node.js is installed and npm is up to date

## 📦 Dependencies

### Backend
- express
- cors
- body-parser
- uuid
- bcryptjs
- jsonwebtoken
- xlsx

### Frontend
- react
- react-dom
- react-router-dom
- axios
- xlsx
- vite

## 🎓 Features

- ✅ Automatic conflict detection and resolution
- ✅ Separate teacher and student/class views
- ✅ Excel export functionality
- ✅ Configurable schedule parameters
- ✅ Real-time validation
- ✅ User-friendly interface
- ✅ Responsive design

## 📄 License

MIT License

## 👥 Support

For issues or questions, please check the error messages in the application or review the console logs.

---

**Built with ❤️ for efficient college timetable management**

