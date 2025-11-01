-- ==========================
-- Boys Hostel Management - MySQL Implementation
-- WITH TRIGGERS, PROCEDURES, AND FUNCTIONS
-- ==========================

DROP DATABASE IF EXISTS BoysHostelManagement;
CREATE DATABASE BoysHostelManagement;
USE BoysHostelManagement;

-- ==========================
-- TABLES
-- ==========================

CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(100) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'Admin',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE students (
    id INT AUTO_INCREMENT PRIMARY KEY,
    srn VARCHAR(15) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    batch VARCHAR(10) NOT NULL,
    course VARCHAR(50) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE rooms (
    id INT AUTO_INCREMENT PRIMARY KEY,
    room_no VARCHAR(10) UNIQUE NOT NULL,
    capacity INT DEFAULT 2,
    occupied INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CHECK (occupied <= capacity)
);

CREATE TABLE local_guardians (
    id INT AUTO_INCREMENT PRIMARY KEY,
    lg_id VARCHAR(10) UNIQUE NOT NULL,
    g_name VARCHAR(200) NOT NULL,
    relation VARCHAR(50),
    address TEXT,
    contact_info VARCHAR(20),
    srn VARCHAR(15) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (srn) REFERENCES students(srn) ON DELETE CASCADE
);

CREATE TABLE room_allocations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    allocation_id VARCHAR(10) UNIQUE NOT NULL,
    srn VARCHAR(15) NOT NULL UNIQUE,
    room_no VARCHAR(10) NOT NULL,
    allocation_date DATE DEFAULT (CURRENT_DATE),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (srn) REFERENCES students(srn) ON DELETE CASCADE,
    FOREIGN KEY (room_no) REFERENCES rooms(room_no) ON DELETE CASCADE
);

CREATE TABLE mess (
    id INT AUTO_INCREMENT PRIMARY KEY,
    mess_id VARCHAR(10) UNIQUE NOT NULL,
    mess_name VARCHAR(100) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE student_mess (
    srn VARCHAR(15) PRIMARY KEY,
    mess_id VARCHAR(10) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (srn) REFERENCES students(srn) ON DELETE CASCADE,
    FOREIGN KEY (mess_id) REFERENCES mess(mess_id) ON DELETE CASCADE
);

CREATE TABLE attendance (
    id INT AUTO_INCREMENT PRIMARY KEY,
    attendance_id VARCHAR(10) UNIQUE NOT NULL,
    srn VARCHAR(15) NOT NULL,
    date DATE NOT NULL,
    status VARCHAR(20) CHECK(status IN ('Present', 'Absent', 'Leave')) DEFAULT 'Present',
    absence_alert VARCHAR(10),
    room_no VARCHAR(10),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (srn) REFERENCES students(srn) ON DELETE CASCADE,
    FOREIGN KEY (room_no) REFERENCES rooms(room_no),
    UNIQUE(srn, date)
);

CREATE TABLE mess_bills (
    id INT AUTO_INCREMENT PRIMARY KEY,
    bill_id VARCHAR(10) UNIQUE NOT NULL,
    srn VARCHAR(15) NOT NULL,
    month VARCHAR(20) NOT NULL,
    year INT NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    status VARCHAR(20) CHECK(status IN ('Paid', 'Unpaid', 'Pending')) DEFAULT 'Pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (srn) REFERENCES students(srn) ON DELETE CASCADE,
    UNIQUE(srn, month, year)
);

-- ==========================
-- TRIGGERS
-- ==========================

DELIMITER //

-- Trigger 1: Auto-increment room occupied count when student is allocated
CREATE TRIGGER after_room_allocate
AFTER INSERT ON room_allocations
FOR EACH ROW
BEGIN
    UPDATE rooms
    SET occupied = occupied + 1
    WHERE room_no = NEW.room_no;
END;
//

-- Trigger 2: Auto-decrement room occupied count when student is deallocated
CREATE TRIGGER after_room_deallocate
AFTER DELETE ON room_allocations
FOR EACH ROW
BEGIN
    UPDATE rooms
    SET occupied = occupied - 1
    WHERE room_no = OLD.room_no;
END;
//

-- Trigger 3: Set absence alert when student is marked absent
CREATE TRIGGER before_attendance_insert
BEFORE INSERT ON attendance
FOR EACH ROW
BEGIN
    IF NEW.status = 'Absent' THEN
        SET NEW.absence_alert = 'Notify';
    ELSE
        SET NEW.absence_alert = 'None';
    END IF;
END;
//

-- Trigger 4: Update absence alert on attendance status update
CREATE TRIGGER before_attendance_update
BEFORE UPDATE ON attendance
FOR EACH ROW
BEGIN
    IF NEW.status = 'Absent' THEN
        SET NEW.absence_alert = 'Notify';
    ELSE
        SET NEW.absence_alert = 'None';
    END IF;
END;
//

-- Trigger 5: Prevent room over-allocation
CREATE TRIGGER before_room_allocate_check
BEFORE INSERT ON room_allocations
FOR EACH ROW
BEGIN
    DECLARE current_occupied INT;
    DECLARE max_capacity INT;
    
    SELECT occupied, capacity INTO current_occupied, max_capacity
    FROM rooms WHERE room_no = NEW.room_no;
    
    IF current_occupied >= max_capacity THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Room is at full capacity';
    END IF;
END;
//

-- Trigger 6: Auto-update bill status to Overdue if unpaid after 30 days
CREATE TRIGGER check_bill_overdue
BEFORE UPDATE ON mess_bills
FOR EACH ROW
BEGIN
    IF OLD.status = 'Pending' AND DATEDIFF(NOW(), OLD.created_at) > 30 THEN
        SET NEW.status = 'Unpaid';
    END IF;
END;
//

DELIMITER ;

-- ==========================
-- STORED PROCEDURES
-- ==========================

DELIMITER //

-- Procedure 1: Add new student with guardian and room allocation
CREATE PROCEDURE Add_New_Student(
    IN p_srn VARCHAR(15),
    IN p_name VARCHAR(100),
    IN p_batch VARCHAR(10),
    IN p_course VARCHAR(50),
    IN p_g_name VARCHAR(200),
    IN p_relation VARCHAR(50),
    IN p_address TEXT,
    IN p_contact VARCHAR(20),
    IN p_room_no VARCHAR(10)
)
BEGIN
    DECLARE lg_id_val VARCHAR(10);
    DECLARE alloc_id_val VARCHAR(10);
    DECLARE max_lg_id INT;
    DECLARE max_alloc_id INT;
    
    -- Start transaction
    START TRANSACTION;
    
    -- Insert student
    INSERT INTO students (srn, name, batch, course)
    VALUES (p_srn, p_name, p_batch, p_course);
    
    -- Generate LG ID
    SELECT COALESCE(MAX(CAST(SUBSTRING(lg_id, 3) AS UNSIGNED)), 0) INTO max_lg_id
    FROM local_guardians;
    SET lg_id_val = CONCAT('LG', LPAD(max_lg_id + 1, 4, '0'));
    
    -- Insert local guardian
    INSERT INTO local_guardians (lg_id, g_name, relation, address, contact_info, srn)
    VALUES (lg_id_val, p_g_name, p_relation, p_address, p_contact, p_srn);
    
    -- Generate Allocation ID
    SELECT COALESCE(MAX(CAST(SUBSTRING(allocation_id, 4) AS UNSIGNED)), 0) INTO max_alloc_id
    FROM room_allocations;
    SET alloc_id_val = CONCAT('ALL', LPAD(max_alloc_id + 1, 4, '0'));
    
    -- Allocate room (trigger will update occupied count)
    INSERT INTO room_allocations (allocation_id, srn, room_no)
    VALUES (alloc_id_val, p_srn, p_room_no);
    
    COMMIT;
    
    SELECT 'Student added successfully' AS message;
END;
//

-- Procedure 2: Generate mess bills for all students for a given month
CREATE PROCEDURE Generate_Mess_Bills(
    IN p_month VARCHAR(20),
    IN p_year INT,
    IN p_amount DECIMAL(10,2)
)
BEGIN
    DECLARE done INT DEFAULT FALSE;
    DECLARE v_srn VARCHAR(15);
    DECLARE bill_id_val VARCHAR(10);
    DECLARE max_bill_id INT;
    DECLARE bill_counter INT DEFAULT 0;
    
    DECLARE student_cursor CURSOR FOR
        SELECT srn FROM students
        WHERE srn NOT IN (
            SELECT srn FROM mess_bills WHERE month = p_month AND year = p_year
        );
    
    DECLARE CONTINUE HANDLER FOR NOT FOUND SET done = TRUE;
    
    -- Get max bill ID
    SELECT COALESCE(MAX(CAST(SUBSTRING(bill_id, 5) AS UNSIGNED)), 0) INTO max_bill_id
    FROM mess_bills;
    
    OPEN student_cursor;
    
    read_loop: LOOP
        FETCH student_cursor INTO v_srn;
        IF done THEN
            LEAVE read_loop;
        END IF;
        
        SET bill_counter = bill_counter + 1;
        SET bill_id_val = CONCAT('BILL', LPAD(max_bill_id + bill_counter, 4, '0'));
        
        INSERT INTO mess_bills (bill_id, srn, month, year, amount, status)
        VALUES (bill_id_val, v_srn, p_month, p_year, p_amount, 'Pending');
    END LOOP;
    
    CLOSE student_cursor;
    
    SELECT CONCAT(bill_counter, ' bills generated for ', p_month, ' ', p_year) AS message;
END;
//

-- Procedure 3: Mark bulk attendance
CREATE PROCEDURE Mark_Bulk_Attendance(
    IN p_date DATE,
    IN p_status VARCHAR(20)
)
BEGIN
    DECLARE done INT DEFAULT FALSE;
    DECLARE v_srn VARCHAR(15);
    DECLARE v_room_no VARCHAR(10);
    DECLARE att_id_val VARCHAR(10);
    DECLARE max_att_id INT;
    DECLARE att_counter INT DEFAULT 0;
    
    DECLARE student_cursor CURSOR FOR
        SELECT s.srn, r.room_no
        FROM students s
        LEFT JOIN room_allocations r ON s.srn = r.srn
        WHERE s.srn NOT IN (
            SELECT srn FROM attendance WHERE date = p_date
        );
    
    DECLARE CONTINUE HANDLER FOR NOT FOUND SET done = TRUE;
    
    -- Get max attendance ID
    SELECT COALESCE(MAX(CAST(SUBSTRING(attendance_id, 4) AS UNSIGNED)), 0) INTO max_att_id
    FROM attendance;
    
    OPEN student_cursor;
    
    read_loop: LOOP
        FETCH student_cursor INTO v_srn, v_room_no;
        IF done THEN
            LEAVE read_loop;
        END IF;
        
        SET att_counter = att_counter + 1;
        SET att_id_val = CONCAT('ATT', LPAD(max_att_id + att_counter, 4, '0'));
        
        INSERT INTO attendance (attendance_id, srn, date, status, room_no)
        VALUES (att_id_val, v_srn, p_date, p_status, v_room_no);
    END LOOP;
    
    CLOSE student_cursor;
    
    SELECT CONCAT(att_counter, ' students marked ', p_status) AS message;
END;
//

-- Procedure 4: Get student details with all related information
CREATE PROCEDURE Get_Student_Details(IN p_srn VARCHAR(15))
BEGIN
    -- Student basic info
    SELECT 
        s.srn,
        s.name,
        s.batch,
        s.course,
        r.room_no,
        rm.capacity,
        rm.occupied,
        m.mess_name,
        lg.g_name AS guardian_name,
        lg.contact_info AS guardian_contact
    FROM students s
    LEFT JOIN room_allocations r ON s.srn = r.srn
    LEFT JOIN rooms rm ON r.room_no = rm.room_no
    LEFT JOIN student_mess sm ON s.srn = sm.srn
    LEFT JOIN mess m ON sm.mess_id = m.mess_id
    LEFT JOIN local_guardians lg ON s.srn = lg.srn
    WHERE s.srn = p_srn;
    
    -- Pending bills
    SELECT bill_id, month, year, amount, status
    FROM mess_bills
    WHERE srn = p_srn AND status IN ('Pending', 'Unpaid')
    ORDER BY year DESC, 
        FIELD(month, 'January','February','March','April','May','June',
                     'July','August','September','October','November','December');
    
    -- Recent attendance (last 10 days)
    SELECT date, status, absence_alert
    FROM attendance
    WHERE srn = p_srn
    ORDER BY date DESC
    LIMIT 10;
END;
//

-- Procedure 5: Get room availability report
CREATE PROCEDURE Get_Room_Availability_Report()
BEGIN
    SELECT 
        room_no,
        capacity,
        occupied,
        (capacity - occupied) AS available,
        CASE 
            WHEN occupied = 0 THEN 'Empty'
            WHEN occupied < capacity THEN 'Partially Filled'
            WHEN occupied = capacity THEN 'Full'
        END AS status
    FROM rooms
    ORDER BY occupied DESC, room_no;
END;
//

DELIMITER ;

-- ==========================
-- USER-DEFINED FUNCTIONS
-- ==========================

DELIMITER //

-- Function 1: Get room status as text
CREATE FUNCTION Get_Room_Status(p_room_no VARCHAR(10))
RETURNS VARCHAR(100)
DETERMINISTIC
BEGIN
    DECLARE v_capacity INT;
    DECLARE v_occupied INT;
    DECLARE status_msg VARCHAR(100);
    
    SELECT capacity, occupied INTO v_capacity, v_occupied
    FROM rooms WHERE room_no = p_room_no;
    
    IF v_occupied IS NULL THEN
        RETURN 'Room not found';
    END IF;
    
    IF v_occupied = 0 THEN
        SET status_msg = CONCAT(p_room_no, ': Empty (0/', v_capacity, ')');
    ELSEIF v_occupied < v_capacity THEN
        SET status_msg = CONCAT(p_room_no, ': Partially Filled (', v_occupied, '/', v_capacity, ')');
    ELSE
        SET status_msg = CONCAT(p_room_no, ': Full (', v_occupied, '/', v_capacity, ')');
    END IF;
    
    RETURN status_msg;
END;
//

-- Function 2: Calculate total pending bills for a student
CREATE FUNCTION Total_Pending_Bills(p_srn VARCHAR(15))
RETURNS DECIMAL(10,2)
DETERMINISTIC
BEGIN
    DECLARE total DECIMAL(10,2);
    
    SELECT COALESCE(SUM(amount), 0.00) INTO total
    FROM mess_bills
    WHERE srn = p_srn AND status IN ('Pending', 'Unpaid');
    
    RETURN total;
END;
//

-- Function 3: Get student attendance percentage
CREATE FUNCTION Get_Attendance_Percentage(p_srn VARCHAR(15))
RETURNS DECIMAL(5,2)
DETERMINISTIC
BEGIN
    DECLARE total_days INT;
    DECLARE present_days INT;
    DECLARE percentage DECIMAL(5,2);
    
    SELECT COUNT(*) INTO total_days
    FROM attendance WHERE srn = p_srn;
    
    IF total_days = 0 THEN
        RETURN 0.00;
    END IF;
    
    SELECT COUNT(*) INTO present_days
    FROM attendance WHERE srn = p_srn AND status = 'Present';
    
    SET percentage = (present_days / total_days) * 100;
    
    RETURN percentage;
END;
//

-- Function 4: Check if room has vacancy
CREATE FUNCTION Has_Vacancy(p_room_no VARCHAR(10))
RETURNS BOOLEAN
DETERMINISTIC
BEGIN
    DECLARE v_capacity INT;
    DECLARE v_occupied INT;
    
    SELECT capacity, occupied INTO v_capacity, v_occupied
    FROM rooms WHERE room_no = p_room_no;
    
    IF v_occupied < v_capacity THEN
        RETURN TRUE;
    ELSE
        RETURN FALSE;
    END IF;
END;
//

-- Function 5: Count absent days for a student
CREATE FUNCTION Count_Absent_Days(p_srn VARCHAR(15))
RETURNS INT
DETERMINISTIC
BEGIN
    DECLARE absent_count INT;
    
    SELECT COUNT(*) INTO absent_count
    FROM attendance
    WHERE srn = p_srn AND status = 'Absent';
    
    RETURN absent_count;
END;
//

DELIMITER ;

-- ==========================
-- INDEXES FOR PERFORMANCE
-- ==========================

CREATE INDEX idx_attendance_date ON attendance(date);
CREATE INDEX idx_attendance_srn ON attendance(srn);
CREATE INDEX idx_mess_bills_status ON mess_bills(status);
CREATE INDEX idx_room_allocations_srn ON room_allocations(srn);
CREATE INDEX idx_student_mess_srn ON student_mess(srn);

-- ==========================
-- END OF SCHEMA
-- ==========================
