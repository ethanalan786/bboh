# Time Management System Documentation

## Overview

The Time Management System is a comprehensive attendance tracking solution for front desk employees. It allows employees to clock in/out, manage breaks, and view their attendance history. Admins can monitor live attendance, view detailed records, make manual adjustments, and generate working hours reports.

## Database Schema

### ClockRecord
Stores employee clock-in/out records with enhanced tracking capabilities.

**Fields:**
- `id`: Unique identifier
- `userId`: Reference to the employee (User)
- `clockIn`: Timestamp when employee clocked in
- `clockOut`: Timestamp when employee clocked out (nullable)
- `scheduledShiftId`: Reference to scheduled shift (nullable)
- `notes`: Optional notes for the shift
- `totalWorkedHours`: Total hours worked (excluding breaks)
- `totalBreakHours`: Total break time
- `isLate`: Boolean flag for late arrivals
- `manualAdjustment`: Flag if record was manually adjusted by admin
- `adjustedBy`: ID of admin who made the adjustment
- `adjustedAt`: Timestamp of adjustment
- `adjustmentReason`: Reason for manual adjustment
- `createdAt`: Record creation timestamp
- `updatedAt`: Last update timestamp
- `breaks`: Relation to BreakRecord

### BreakRecord
Tracks break periods within a clock-in session.

**Fields:**
- `id`: Unique identifier
- `clockRecordId`: Reference to parent ClockRecord
- `breakStart`: Timestamp when break started
- `breakEnd`: Timestamp when break ended (nullable)
- `duration`: Break duration in hours
- `notes`: Optional notes for the break
- `createdAt`: Record creation timestamp
- `updatedAt`: Last update timestamp

### ScheduledShift
Defines employee shift schedules for late arrival detection.

**Fields:**
- `id`: Unique identifier
- `userId`: Reference to the employee (User)
- `shiftName`: Name of the shift (e.g., "Morning Shift")
- `startTime`: Shift start time (format: "09:00")
- `endTime`: Shift end time (format: "17:00")
- `daysOfWeek`: Array of days (e.g., ["monday", "tuesday", "wednesday", "thursday", "friday"])
- `isActive`: Whether the shift is currently active
- `effectiveFrom`: Date when this schedule becomes effective
- `effectiveTo`: Date when this schedule ends (nullable)
- `createdAt`: Record creation timestamp
- `updatedAt`: Last update timestamp
- `clockRecords`: Relation to ClockRecord

## Employee Side Features

### Clocking Sheet (`/dashboard/front-desk-role`)

The clocking sheet is accessible from the front desk dashboard header.

#### Clock In
- Click the "Clock In" button to start a shift
- System automatically checks for scheduled shifts 
- Late arrival is detected if clocking in 5+ minutes after scheduled start time
- Optional notes can be added
- Visual indicator (blue icon) changes to green when clocked in

#### Clock Out
- Click "Clock Out" to end the current shift
- System automatically calculates total worked hours (excluding breaks)
- Cannot clock out while on break (must end break first)
- Optional notes can be added
- Visual indicator changes to gray (clocked out)

#### Break Management
- **Start Break**: Click "Take a Break" when clocked in
- Break time is automatically excluded from total worked hours
- Visual indicator changes to amber (on break)
- Elapsed break time is displayed in real-time

- **End Break**: Click "End Break & Resume" to return to work
- Break duration is calculated and recorded
- Visual indicator returns to green (working)

#### Today's Summary
- **Worked**: Total hours worked today (excluding breaks)
- **Break**: Total break time today
- **Status**: Current status (Active, Break, or Off)
- **Current Session**: Real-time duration of current work session

#### Attendance History
- View all clock-in/out records for today
- Shows worked hours and break time per session
- Displays any notes added to sessions
- Scrollable list for easy review

## Admin/Manager Side Features

### Live Attendance Dashboard (`/dashboard/admin/attendance`)

Real-time view of all employee attendance status.

**Features:**
- **Stats Cards**: Total employees, currently working, on break, clocked out
- **Auto-refresh**: Updates every 30 seconds
- **Filters**: View all, clocked-in, on-break, or clocked-out employees
- **Search**: Find employees by name or email
- **Status Indicators**: Color-coded badges for each status
- **Late Arrival Detection**: Shows late arrival warnings

### Attendance Records (`/dashboard/admin/attendance/records`)

View and manage detailed attendance history.

**Features:**
- **Date Range Filter**: Select specific date ranges to view
- **Search**: Find records by employee name or email
- **Manual Adjustments**: Edit clock-in/out times with reason tracking
- **Delete Records**: Remove incorrect records with confirmation
- **Adjustment Tracking**: See which records were manually adjusted
- **View Details**: Clock in/out times, worked hours, break hours, notes

**Manual Adjustment Process:**
1. Click the edit icon on any record
2. Modify clock-in or clock-out time
3. Add notes and reason for adjustment
4. System automatically recalculates worked hours
5. Record is flagged as manually adjusted

### Working Hours Report (`/dashboard/admin/attendance/working-hours`)

Comprehensive working hours analysis.

**Features:**
- **Date Range Filter**: Analyze specific time periods
- **Employee Summary**: Total shifts, worked hours, break hours per employee
- **Late Arrivals**: Track employees who clocked in late
- **Average Hours/Shift**: Calculate average work duration
- **Export to CSV**: Download report for external use
- **Search**: Filter by employee name or email

**Metrics Tracked:**
- Total Employees in period
- Total Shifts worked
- Total Worked Hours
- Total Late Arrivals

### Scheduled Shifts Management (`/api/admin/scheduled-shifts`)

API endpoints for managing employee shift schedules.

**Features:**
- Create shift schedules with start/end times
- Assign shifts to specific employees
- Set days of week for recurring shifts
- Define effective date ranges
- Update or delete existing schedules

## API Endpoints

### Employee Clock API (`/api/employee-clock`)

#### POST - Clock Actions
**Actions:**
- `clock-in`: Start a new work shift
- `clock-out`: End current work shift
- `break-start`: Start a break (must be clocked in)
- `break-end`: End current break

**Request Body:**
```json
{
  "action": "clock-in",
  "notes": "Optional notes"
}
```

**Response:**
```json
{
  "message": "Clocked in successfully",
  "clockRecord": { ... }
}
```

#### GET - Clock Status
Returns current clock status and today's records.

**Response:**
```json
{
  "isClockedIn": true,
  "isOnBreak": false,
  "activeClock": { ... },
  "activeBreak": { ... },
  "todayRecords": [ ... ],
  "totalHoursToday": "8.50",
  "totalBreakHoursToday": "1.00",
  "currentSessionDuration": "4.25"
}
```

### Admin Attendance API (`/api/admin/attendance`)

#### GET - Attendance Records
**Query Parameters:**
- `userId`: Filter by employee (optional)
- `startDate`: Filter from date (optional)
- `endDate`: Filter to date (optional)
- `status`: Filter by status ("clocked-in", "on-break", "clocked-out")

**Response:**
```json
{
  "attendanceRecords": [ ... ]
}
```

#### PATCH - Manual Adjustments
**Actions:**
- `adjust`: Modify clock-in/out times
- `delete`: Remove a record

**Request Body (adjust):**
```json
{
  "clockRecordId": "record-id",
  "action": "adjust",
  "clockIn": "2024-01-01T09:00:00Z",
  "clockOut": "2024-01-01T17:00:00Z",
  "notes": "Updated time",
  "reason": "System error correction"
}
```

### Scheduled Shifts API (`/api/admin/scheduled-shifts`)

#### GET - List Shifts
Returns all scheduled shifts.

#### POST - Create Shift
```json
{
  "userId": "user-id",
  "shiftName": "Morning Shift",
  "startTime": "09:00",
  "endTime": "17:00",
  "daysOfWeek": ["monday", "tuesday", "wednesday", "thursday", "friday"],
  "effectiveFrom": "2024-01-01T00:00:00Z"
}
```

#### PATCH - Update Shift
```json
{
  "shiftId": "shift-id",
  "startTime": "10:00",
  "isActive": false
}
```

#### DELETE - Delete Shift
**Query Parameters:**
- `shiftId`: ID of shift to delete

## Attendance Rules

### Enforced Rules

1. **Clock In Validation**
   - Cannot clock in twice without clocking out
   - Late arrival detected if >5 minutes after scheduled shift start
   - System checks for existing active clock-in

2. **Clock Out Validation**
   - Cannot clock out unless clocked in
   - Cannot clock out while on break (must end break first)
   - Worked hours automatically calculated (clock out - clock in - breaks)

3. **Break Management**
   - Cannot start break unless clocked in
   - Cannot start break if already on break
   - Break time automatically excluded from total worked hours
   - Break duration calculated on break end

4. **Data Integrity**
   - All clock-in/out actions automatically record date and time
   - All records saved to database
   - Manual adjustments tracked with admin ID and reason
   - Break records linked to parent clock record

5. **Scheduled Shifts**
   - One active shift per employee at a time
   - New shifts deactivate existing ones for same employee
   - Supports recurring schedules (days of week)
   - Effective date ranges for temporary schedules

## How to Use

### For Employees

1. **Starting a Shift**
   - Click the clock icon in the header
   - Click "Clock In Now"
   - Optionally add notes
   - Your status changes to "Working"

2. **Taking a Break**
   - Open the clocking sheet
   - Click "Take a Break"
   - Your status changes to "On Break"
   - Elapsed break time shows in real-time

3. **Ending a Break**
   - Open the clocking sheet
   - Click "End Break & Resume"
   - Your status returns to "Working"
   - Break time is recorded

4. **Ending a Shift**
   - Open the clocking sheet
   - Click "Clock Out"
   - Total worked hours calculated automatically
   - Your status changes to "Clocked Out"

5. **Viewing History**
   - Open the clocking sheet
   - Scroll to "Today's Sessions"
   - View all clock-in/out records with durations

### For Admins

1. **Monitoring Live Attendance**
   - Navigate to `/dashboard/admin/attendance`
   - View real-time status of all employees
   - Filter by status (Working, On Break, Clocked Out)
   - Auto-refreshes every 30 seconds

2. **Managing Records**
   - Navigate to `/dashboard/admin/attendance/records`
   - Select date range
   - View detailed attendance history
   - Click edit icon to adjust times
   - Provide reason for adjustments
   - Click delete icon to remove records

3. **Working Hours Reports**
   - Navigate to `/dashboard/admin/attendance/working-hours`
   - Select date range
   - View employee summaries
   - Check late arrivals
   - Export to CSV for analysis

4. **Setting Up Shifts**
   - Use API endpoint `/api/admin/scheduled-shifts`
   - Create schedules for employees
   - Define start/end times
   - Set recurring days
   - Enables late arrival detection

## Technical Notes

### Automatic Calculations

- **Worked Hours**: Clock out time - Clock in time - Total break time
- **Break Hours**: Sum of all break durations within a shift
- **Late Arrival**: Clock in > Scheduled start + 5 minutes grace period

### Real-Time Updates

- Current session duration updates every second
- Auto-refresh every 30 seconds when sheet is open
- Live attendance dashboard refreshes every 30 seconds

### Error Handling

- Duplicate clock-in prevention
- Clock out without clock-in prevention
- Break without clock-in prevention
- Clock out during break prevention
- All errors return descriptive messages

## Navigation

### Employee Access
- Clocking sheet available in header of `/dashboard/front-desk-role`

### Admin Access
- Live Dashboard: `/dashboard/admin/attendance`
- Records: `/dashboard/admin/attendance/records`
- Working Hours: `/dashboard/admin/attendance/working-hours`
- Sidebar menu under "Attendance" section

## Future Enhancements

Potential features to consider:
- Overtime tracking
- Weekly/monthly reports for employees
- Geolocation verification for clock-in/out
- Shift swap requests
- Leave request integration
- Attendance notifications
- Export to PDF reports
