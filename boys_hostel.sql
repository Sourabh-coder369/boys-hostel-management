-- ==========================
-- Boys Hostel Management (Complete SQL Project)
-- ==========================

DROP DATABASE IF EXISTS BoysHostelManagement;
CREATE DATABASE BoysHostelManagement;
USE BoysHostelManagement;

-- ==========================
-- STUDENT TABLE
-- ==========================
CREATE TABLE Student (
    SRN VARCHAR(15) PRIMARY KEY,
    S_Name VARCHAR(100) NOT NULL,
    Batch ENUM('2022', '2023', '2024', '2025') NOT NULL,
    Course ENUM('CSE', 'ECE', 'IT', 'Mechanical', 'Civil', 'EEE') NOT NULL
);

-- ==========================
-- LOCAL GUARDIAN TABLE
-- ==========================
CREATE TABLE LG (
    LG_ID INT AUTO_INCREMENT PRIMARY KEY,
    G_Name VARCHAR(100) NOT NULL,
    Relation ENUM('Father', 'Brother', 'Uncle', 'Guardian', 'Other') DEFAULT 'Father',
    Address TEXT,
    Contact_Info VARCHAR(15),
    SRN VARCHAR(15),
    FOREIGN KEY (SRN) REFERENCES Student(SRN) ON DELETE CASCADE ON UPDATE CASCADE
);

-- ==========================
-- ROOM TABLE
-- ==========================
CREATE TABLE Room (
    Room_No VARCHAR(10) PRIMARY KEY,
    Capacity INT NOT NULL,
    Occupied INT DEFAULT 0,
    CHECK (Occupied <= Capacity)
);

-- ==========================
-- MESS TABLE
-- ==========================
CREATE TABLE Mess (
    Mess_ID VARCHAR(10) PRIMARY KEY,
    Mess_Name VARCHAR(100) NOT NULL
);

-- ==========================
-- ROOM ALLOCATION TABLE
-- ==========================
CREATE TABLE Room_Allocation (
    Allocation_ID INT AUTO_INCREMENT PRIMARY KEY,
    SRN VARCHAR(15) UNIQUE,
    Room_No VARCHAR(10),
    FOREIGN KEY (SRN) REFERENCES Student(SRN) ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (Room_No) REFERENCES Room(Room_No) ON DELETE CASCADE ON UPDATE CASCADE
);

-- ==========================
-- STUDENT - MESS RELATION TABLE
-- ==========================
CREATE TABLE Student_Mess (
    SRN VARCHAR(15),
    Mess_ID VARCHAR(10),
    PRIMARY KEY (SRN),
    FOREIGN KEY (SRN) REFERENCES Student(SRN) ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (Mess_ID) REFERENCES Mess(Mess_ID) ON DELETE CASCADE ON UPDATE CASCADE
);

-- ==========================
-- MESS BILL TABLE
-- ==========================
CREATE TABLE Mess_Bill (
    Bill_ID INT AUTO_INCREMENT PRIMARY KEY,
    SRN VARCHAR(15),
    Month ENUM('January','February','March','April','May','June','July','August','September','October','November','December'),
    Year INT,
    Amount DECIMAL(10,2),
    Status ENUM('Paid', 'Pending', 'Overdue') DEFAULT 'Pending',
    FOREIGN KEY (SRN) REFERENCES Student(SRN) ON DELETE CASCADE ON UPDATE CASCADE
);

-- ==========================
-- ATTENDANCE TABLE
-- ==========================
CREATE TABLE Attendance (
    Attendance_ID INT AUTO_INCREMENT PRIMARY KEY,
    SRN VARCHAR(15),
    Date DATE NOT NULL,
    Status ENUM('Present','Absent','Late','On Leave') DEFAULT 'Present',
    Absence_Alert ENUM('Notify Guardian', 'None') DEFAULT 'None',
    Room_No VARCHAR(10),
    FOREIGN KEY (SRN) REFERENCES Student(SRN) ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (Room_No) REFERENCES Room(Room_No) ON DELETE CASCADE ON UPDATE CASCADE
);

-- ==========================
-- SAMPLE DATA (10 STUDENTS)
-- ==========================

INSERT INTO Student VALUES 
('S001', 'Amit Verma', '2023', 'CSE'),
('S002', 'Rahul Singh', '2023', 'ECE'),
('S003', 'Karan Mehta', '2023', 'IT'),
('S004', 'Rohit Yadav', '2022', 'Mechanical'),
('S005', 'Aditya Jain', '2023', 'Civil'),
('S006', 'Arjun Patel', '2022', 'CSE'),
('S007', 'Sahil Gupta', '2023', 'IT'),
('S008', 'Manish Sharma', '2023', 'EEE'),
('S009', 'Nikhil Tiwari', '2022', 'CSE'),
('S010', 'Deepak Chauhan', '2023', 'Mechanical');

INSERT INTO LG (G_Name, Relation, Address, Contact_Info, SRN) VALUES
('Prakash Verma', 'Father', 'Delhi', '9999999991', 'S001'),
('Vijay Singh', 'Father', 'Mumbai', '9999999992', 'S002'),
('Rajesh Mehta', 'Father', 'Ahmedabad', '9999999993', 'S003'),
('Sanjay Yadav', 'Father', 'Lucknow', '9999999994', 'S004'),
('Manoj Jain', 'Father', 'Indore', '9999999995', 'S005'),
('Ramesh Patel', 'Father', 'Surat', '9999999996', 'S006'),
('Arun Gupta', 'Father', 'Pune', '9999999997', 'S007'),
('Mahesh Sharma', 'Father', 'Jaipur', '9999999998', 'S008'),
('Naveen Tiwari', 'Father', 'Kanpur', '9999999999', 'S009'),
('Dinesh Chauhan', 'Father', 'Bhopal', '8888888880', 'S010');

INSERT INTO Room VALUES
('R101', 2, 2),
('R102', 2, 2),
('R103', 2, 2),
('R104', 2, 2),
('R105', 2, 2);

INSERT INTO Mess VALUES
('M001', 'Food Court'),
('M002', 'SKM Mess');

INSERT INTO Room_Allocation (SRN, Room_No) VALUES
('S001', 'R101'),
('S002', 'R101'),
('S003', 'R102'),
('S004', 'R102'),
('S005', 'R103'),
('S006', 'R103'),
('S007', 'R104'),
('S008', 'R104'),
('S009', 'R105'),
('S010', 'R105');

INSERT INTO Student_Mess VALUES
('S001', 'M001'),
('S002', 'M002'),
('S003', 'M001'),
('S004', 'M001'),
('S005', 'M002'),
('S006', 'M001'),
('S007', 'M002'),
('S008', 'M001'),
('S009', 'M002'),
('S010', 'M001');

INSERT INTO Mess_Bill (SRN, Month, Year, Amount, Status) VALUES
('S001', 'September', 2024, 3500.00, 'Paid'),
('S002', 'September', 2024, 3200.00, 'Pending'),
('S003', 'September', 2024, 3500.00, 'Paid'),
('S004', 'September', 2024, 3500.00, 'Paid'),
('S005', 'September', 2024, 3200.00, 'Pending'),
('S006', 'September', 2024, 3500.00, 'Paid'),
('S007', 'September', 2024, 3200.00, 'Pending'),
('S008', 'September', 2024, 3500.00, 'Paid'),
('S009', 'September', 2024, 3200.00, 'Pending'),
('S010', 'September', 2024, 3500.00, 'Paid');

INSERT INTO Attendance (SRN, Date, Status, Absence_Alert, Room_No) VALUES
('S001', '2024-10-01', 'Present', 'None', 'R101'),
('S002', '2024-10-01', 'Absent', 'Notify Guardian', 'R101'),
('S003', '2024-10-01', 'Present', 'None', 'R102'),
('S004', '2024-10-01', 'Late', 'None', 'R102'),
('S005', '2024-10-01', 'Present', 'None', 'R103'),
('S006', '2024-10-01', 'Absent', 'Notify Guardian', 'R103'),
('S007', '2024-10-01', 'Present', 'None', 'R104'),
('S008', '2024-10-01', 'Present', 'None', 'R104'),
('S009', '2024-10-01', 'Late', 'None', 'R105'),
('S010', '2024-10-01', 'Present', 'None', 'R105');

-- ==========================
-- TRIGGERS
-- ==========================

DELIMITER //

CREATE TRIGGER after_room_allocate
AFTER INSERT ON Room_Allocation
FOR EACH ROW
BEGIN
    UPDATE Room
    SET Occupied = Occupied + 1
    WHERE Room_No = NEW.Room_No;
END;
//

CREATE TRIGGER after_room_deallocate
AFTER DELETE ON Room_Allocation
FOR EACH ROW
BEGIN
    UPDATE Room
    SET Occupied = Occupied - 1
    WHERE Room_No = OLD.Room_No;
END;
//

CREATE TRIGGER before_attendance_insert
BEFORE INSERT ON Attendance
FOR EACH ROW
BEGIN
    IF NEW.Status = 'Absent' THEN
        SET NEW.Absence_Alert = 'Notify Guardian';
    END IF;
END;
//

DELIMITER ;

-- ==========================
-- STORED PROCEDURES
-- ==========================

DELIMITER //

CREATE PROCEDURE Add_New_Student(
    IN p_SRN VARCHAR(15),
    IN p_Name VARCHAR(100),
    IN p_Batch ENUM('2022','2023','2024','2025'),
    IN p_Course ENUM('CSE','ECE','IT','Mechanical','Civil','EEE'),
    IN p_GName VARCHAR(100),
    IN p_Relation ENUM('Father','Brother','Uncle','Guardian','Other'),
    IN p_Address TEXT,
    IN p_Contact VARCHAR(15),
    IN p_Room VARCHAR(10)
)
BEGIN
    INSERT INTO Student VALUES (p_SRN, p_Name, p_Batch, p_Course);
    INSERT INTO LG (G_Name, Relation, Address, Contact_Info, SRN)
    VALUES (p_GName, p_Relation, p_Address, p_Contact, p_SRN);
    INSERT INTO Room_Allocation (SRN, Room_No) VALUES (p_SRN, p_Room);
END;
//

CREATE PROCEDURE Generate_Mess_Bills(
    IN p_Month ENUM('January','February','March','April','May','June','July','August','September','October','November','December'),
    IN p_Year INT
)
BEGIN
    INSERT INTO Mess_Bill (SRN, Month, Year, Amount, Status)
    SELECT SRN, p_Month, p_Year, 3500.00, 'Pending'
    FROM Student
    WHERE SRN NOT IN (
        SELECT SRN FROM Mess_Bill WHERE Month = p_Month AND Year = p_Year
    );
END;
//

DELIMITER ;

-- ==========================
-- USER-DEFINED FUNCTIONS
-- ==========================

DELIMITER //

CREATE FUNCTION Get_Room_Status(p_RoomNo VARCHAR(10))
RETURNS VARCHAR(50)
DETERMINISTIC
BEGIN
    DECLARE total INT;
    DECLARE occupied INT;
    DECLARE msg VARCHAR(50);

    SELECT Capacity, Occupied INTO total, occupied FROM Room WHERE Room_No = p_RoomNo;
    SET msg = CONCAT('Room ', p_RoomNo, ': ', occupied, '/', total, ' occupied');
    RETURN msg;
END;
//

CREATE FUNCTION Total_Pending_Bill(p_SRN VARCHAR(15))
RETURNS DECIMAL(10,2)
DETERMINISTIC
BEGIN
    DECLARE total DECIMAL(10,2);
    SELECT SUM(Amount) INTO total FROM Mess_Bill WHERE SRN = p_SRN AND Status = 'Pending';
    RETURN IFNULL(total, 0.00);
END;
//

DELIMITER ;

-- ==========================
-- SAMPLE TEST CALLS
-- ==========================
-- CALL Add_New_Student('S011','Harsh Kumar','2024','CSE','Ravi Kumar','Father','Patna','7777777777','R101');
-- CALL Generate_Mess_Bills('October',2024);
-- SELECT Get_Room_Status('R101');
-- SELECT Total_Pending_Bill('S002');
