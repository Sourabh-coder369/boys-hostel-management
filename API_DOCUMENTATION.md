# API Documentation

Base URL: `http://localhost:5000/api`

All authenticated endpoints require a Bearer token in the Authorization header:
```
Authorization: Bearer <your_jwt_token>
```

## Authentication

### Login
```
POST /auth/login
Body: {
  "email": "string",
  "password": "string"
}
Response: {
  "success": true,
  "message": "Login successful",
  "data": {
    "id": number,
    "username": "string",
    "email": "string",
    "role": "string",
    "token": "string"
  }
}
```

### Register User
```
POST /auth/register
Body: {
  "username": "string",
  "email": "string",
  "password": "string",
  "role": "Admin|Accountant|Caretaker|Student|Gatekeeper|Parent|MessStaff",
  "student_id": number (optional)
}
```

### Get Current User
```
GET /auth/me
Headers: Authorization
Response: User object
```

### Change Password
```
PUT /auth/change-password
Headers: Authorization
Body: {
  "currentPassword": "string",
  "newPassword": "string"
}
```

## Students

### Get All Students
```
GET /students?search=&course=&year=&is_active=true&page=1&limit=50
Headers: Authorization
Response: {
  "success": true,
  "data": [Student[]],
  "pagination": {
    "total": number,
    "page": number,
    "limit": number,
    "pages": number
  }
}
```

### Get Student by ID
```
GET /students/:id
Headers: Authorization
Response: Student object with room allocation
```

### Create Student
```
POST /students
Headers: Authorization, Content-Type: multipart/form-data
Roles: Admin, Accountant
Body (FormData): {
  "student_id": "string",
  "roll_no": "string",
  "first_name": "string",
  "last_name": "string",
  "photo": File,
  "email": "string",
  "phone": "string",
  "date_of_birth": "YYYY-MM-DD",
  "gender": "Male|Female|Other",
  "blood_group": "string",
  "address": "string",
  "city": "string",
  "state": "string",
  "pincode": "string",
  "course": "string",
  "year": number,
  "department": "string",
  "admission_date": "YYYY-MM-DD",
  "guardian_name": "string",
  "guardian_phone": "string",
  "guardian_relation": "string",
  "emergency_contact_name": "string",
  "emergency_contact_phone": "string",
  "emergency_contact_relation": "string"
}
```

### Update Student
```
PUT /students/:id
Headers: Authorization
Roles: Admin, Accountant
Body: Same as Create (all fields optional)
```

### Delete Student (Deactivate)
```
DELETE /students/:id
Headers: Authorization
Roles: Admin
```

## Rooms

### Get All Rooms
```
GET /rooms?block=&floor=&room_type=&vacancy=true&is_active=true
Headers: Authorization
```

### Get Room by ID
```
GET /rooms/:id
Headers: Authorization
Response: Room object with current allocations
```

### Create Room
```
POST /rooms
Headers: Authorization
Roles: Admin
Body: {
  "room_number": "string",
  "floor": number,
  "block": "string",
  "room_type": "Single|Double|Triple|Quad|Dormitory",
  "total_beds": number,
  "monthly_rent": number,
  "amenities": "string"
}
```

### Allocate Bed
```
POST /rooms/allocate
Headers: Authorization
Roles: Admin, Accountant
Body: {
  "room_id": number,
  "student_id": number,
  "bed_number": "string",
  "allocation_date": "YYYY-MM-DD",
  "notes": "string"
}
```

### Deallocate Bed
```
PUT /rooms/deallocate/:allocation_id
Headers: Authorization
Roles: Admin, Accountant
Body: {
  "checkout_date": "YYYY-MM-DD",
  "notes": "string"
}
```

### Vacancy Report
```
GET /rooms/reports/vacancy
Headers: Authorization
```

## Attendance

### Get Attendance Records
```
GET /attendance?date=&student_id=&status=&start_date=&end_date=
Headers: Authorization
```

### Get Today's Attendance
```
GET /attendance/today
Headers: Authorization
Response: All active students with today's attendance status
```

### Mark Attendance
```
POST /attendance/mark
Headers: Authorization
Roles: Admin, Gatekeeper, MessStaff
Body: {
  "student_id": number,
  "date": "YYYY-MM-DD",
  "status": "Present|Absent|Leave|Late",
  "check_in_time": "HH:MM",
  "check_out_time": "HH:MM",
  "method": "Manual|QR|RFID|Biometric",
  "notes": "string"
}
```

### Bulk Mark Attendance
```
POST /attendance/bulk-mark
Headers: Authorization
Roles: Admin, Gatekeeper
Body: {
  "student_ids": [number[]],
  "date": "YYYY-MM-DD",
  "status": "Present|Absent|Leave|Late",
  "method": "Manual"
}
```

### Mark All Present
```
POST /attendance/mark-all-present
Headers: Authorization
Roles: Admin, Gatekeeper
Body: {
  "date": "YYYY-MM-DD"
}
```

### Attendance Report
```
GET /attendance/report?start_date=YYYY-MM-DD&end_date=YYYY-MM-DD&student_id=
Headers: Authorization
```

### Export Attendance (CSV)
```
GET /attendance/export?start_date=YYYY-MM-DD&end_date=YYYY-MM-DD
Headers: Authorization
Response: CSV file download
```

## Mess Management

### Get Mess Attendance
```
GET /mess/attendance?date=&student_id=&start_date=&end_date=
Headers: Authorization
```

### Today's Mess Attendance
```
GET /mess/attendance/today
Headers: Authorization
```

### Mark Mess Attendance
```
POST /mess/attendance
Headers: Authorization
Roles: Admin, MessStaff, Accountant
Body: {
  "student_id": number,
  "date": "YYYY-MM-DD",
  "breakfast": boolean,
  "lunch": boolean,
  "dinner": boolean,
  "guest_meals": number,
  "notes": "string"
}
```

### Get Mess Bills
```
GET /mess/bills?student_id=&bill_month=YYYY-MM&status=
Headers: Authorization
```

### Generate Monthly Bills
```
POST /mess/generate-bills
Headers: Authorization
Roles: Admin, Accountant
Body: {
  "bill_month": "YYYY-MM"
}
```

### Update Mess Bill
```
PUT /mess/bills/:id
Headers: Authorization
Roles: Admin, Accountant
Body: {
  "adjustments": number,
  "discount": number,
  "notes": "string",
  "status": "Draft|Generated|Paid|Overdue"
}
```

### Get Bill Details
```
GET /mess/bills/:id
Headers: Authorization
```

## Payments

### Get All Payments
```
GET /payments?student_id=&payment_type=&status=&start_date=&end_date=
Headers: Authorization
```

### Get Payment by ID
```
GET /payments/:id
Headers: Authorization
```

### Record Payment
```
POST /payments
Headers: Authorization
Roles: Admin, Accountant
Body: {
  "student_id": number,
  "payment_type": "Mess|Rent|Security|Other",
  "amount": number,
  "payment_method": "Cash|Cheque|BankTransfer|UPI",
  "payment_date": "YYYY-MM-DD",
  "transaction_id": "string",
  "reference_id": number,
  "reference_type": "string",
  "notes": "string"
}
```

### Get Student Balance
```
GET /payments/student/:student_id/balance
Headers: Authorization
Response: {
  "total_billed": number,
  "total_dues": number,
  "total_paid": number,
  "balance": number,
  "status": "Due|Credit|Clear"
}
```

### Generate Receipt PDF
```
GET /payments/:id/receipt
Headers: Authorization
Response: PDF file download
```

### Payment Summary Report
```
GET /payments/reports/summary?start_date=&end_date=
Headers: Authorization
Roles: Admin, Accountant
```

## Complaints

### Get All Complaints
```
GET /complaints?status=&category=&student_id=&assigned_to=&priority=
Headers: Authorization
```

### Get Complaint by ID
```
GET /complaints/:id
Headers: Authorization
Response: Complaint with attachments
```

### Create Complaint
```
POST /complaints
Headers: Authorization, Content-Type: multipart/form-data
Body (FormData): {
  "student_id": number,
  "room_id": number,
  "category": "Electrical|Plumbing|Furniture|Cleaning|AC|Other",
  "title": "string",
  "description": "string",
  "priority": "Low|Medium|High|Urgent",
  "attachments": File[]
}
```

### Assign Complaint
```
PUT /complaints/:id/assign
Headers: Authorization
Roles: Admin
Body: {
  "assigned_to": number (caretaker user id)
}
```

### Update Complaint Status
```
PUT /complaints/:id/status
Headers: Authorization
Roles: Admin, Caretaker
Body: {
  "status": "Open|Assigned|InProgress|Resolved|Closed|Rejected",
  "resolution_notes": "string"
}
```

### Complaint Statistics
```
GET /complaints/stats/summary
Headers: Authorization
Roles: Admin, Caretaker
```

## Visitors

### Get All Visitors
```
GET /visitors?student_id=&date=&checked_out=false
Headers: Authorization
```

### Get Active Visitors
```
GET /visitors/active
Headers: Authorization
Roles: Gatekeeper, Admin
```

### Check In Visitor
```
POST /visitors/check-in
Headers: Authorization
Roles: Gatekeeper, Admin
Body: {
  "student_id": number,
  "visitor_name": "string",
  "visitor_phone": "string",
  "visitor_id_type": "string",
  "visitor_id_number": "string",
  "purpose": "string",
  "notes": "string"
}
```

### Check Out Visitor
```
PUT /visitors/:id/check-out
Headers: Authorization
Roles: Gatekeeper, Admin
Body: {
  "notes": "string"
}
```

### Visitor Statistics
```
GET /visitors/stats
Headers: Authorization
Roles: Admin, Gatekeeper
```

## Dashboard

### Get Dashboard Overview
```
GET /dashboard
Headers: Authorization
Roles: Admin, Accountant
Response: {
  "students": { "total": number, "active": number },
  "occupancy": { "total_rooms": number, "total_beds": number, "occupied_beds": number, "occupancy_rate": number },
  "attendance": { "present": number, "absent": number, "total_marked": number },
  "dues": { "pending_bills": number, "total_dues": number },
  "payments": { "payment_count": number, "total_collected": number },
  "complaints": { "total_complaints": number, "pending_complaints": number },
  "visitors": { "active_visitors": number }
}
```

### Recent Activities
```
GET /dashboard/recent-activities
Headers: Authorization
Roles: Admin
```

### Monthly Revenue Chart
```
GET /dashboard/charts/monthly-revenue
Headers: Authorization
Roles: Admin, Accountant
```

### Attendance Rate Chart
```
GET /dashboard/charts/attendance-rate
Headers: Authorization
Roles: Admin
```

### Complaints by Category
```
GET /dashboard/charts/complaints-by-category
Headers: Authorization
Roles: Admin
```

## Notifications

### Get User Notifications
```
GET /notifications?is_read=false
Headers: Authorization
```

### Get Unread Count
```
GET /notifications/unread-count
Headers: Authorization
```

### Mark as Read
```
PUT /notifications/:id/read
Headers: Authorization
```

### Mark All as Read
```
PUT /notifications/mark-all-read
Headers: Authorization
```

### Delete Notification
```
DELETE /notifications/:id
Headers: Authorization
```

## Settings

### Get All Settings
```
GET /settings
Headers: Authorization
Roles: Admin, Accountant
```

### Get Setting by Key
```
GET /settings/:key
Headers: Authorization
```

### Update Setting
```
PUT /settings/:key
Headers: Authorization
Roles: Admin
Body: {
  "setting_value": "string",
  "description": "string"
}
```

### Create Setting
```
POST /settings
Headers: Authorization
Roles: Admin
Body: {
  "setting_key": "string",
  "setting_value": "string",
  "description": "string"
}
```

### Delete Setting
```
DELETE /settings/:key
Headers: Authorization
Roles: Admin
```

## Error Responses

All endpoints return errors in this format:
```json
{
  "success": false,
  "message": "Error description",
  "errors": [
    {
      "msg": "Validation error message",
      "param": "field_name"
    }
  ]
}
```

Common HTTP Status Codes:
- `200` - Success
- `201` - Created
- `400` - Bad Request / Validation Error
- `401` - Unauthorized / Invalid Token
- `403` - Forbidden / Insufficient Permissions
- `404` - Not Found
- `500` - Internal Server Error
