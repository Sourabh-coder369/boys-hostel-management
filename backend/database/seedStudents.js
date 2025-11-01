const db = require('./schema');
const bcrypt = require('bcryptjs');

const dummyStudents = [
  {
    student_id: 'STU001',
    roll_no: '2024001',
    first_name: 'Rahul',
    last_name: 'Sharma',
    date_of_birth: '2003-05-15',
    gender: 'Male',
    blood_group: 'O+',
    phone: '9876543210',
    email: 'rahul.sharma@student.com',
    address: '123 MG Road',
    city: 'Mumbai',
    state: 'Maharashtra',
    pincode: '400001',
    course: 'B.Tech',
    branch: 'Computer Science',
    year: 2,
    semester: 3,
    admission_date: '2024-01-15',
    guardian_name: 'Mr. Vijay Sharma',
    guardian_phone: '9876543211',
    guardian_relation: 'Father',
    status: 'Active'
  },
  {
    student_id: 'STU002',
    roll_no: '2024002',
    first_name: 'Arjun',
    last_name: 'Patel',
    date_of_birth: '2003-08-22',
    gender: 'Male',
    blood_group: 'A+',
    phone: '9876543212',
    email: 'arjun.patel@student.com',
    address: '456 Ring Road',
    city: 'Ahmedabad',
    state: 'Gujarat',
    pincode: '380001',
    course: 'B.Tech',
    branch: 'Mechanical Engineering',
    year: 2,
    semester: 3,
    admission_date: '2024-01-15',
    guardian_name: 'Mr. Rakesh Patel',
    guardian_phone: '9876543213',
    guardian_relation: 'Father',
    status: 'Active'
  },
  {
    student_id: 'STU003',
    roll_no: '2024003',
    first_name: 'Vikram',
    last_name: 'Singh',
    date_of_birth: '2003-03-10',
    gender: 'Male',
    blood_group: 'B+',
    phone: '9876543214',
    email: 'vikram.singh@student.com',
    address: '789 Civil Lines',
    city: 'Delhi',
    state: 'Delhi',
    pincode: '110001',
    course: 'B.Tech',
    branch: 'Electrical Engineering',
    year: 2,
    semester: 4,
    admission_date: '2024-01-15',
    guardian_name: 'Mr. Rajesh Singh',
    guardian_phone: '9876543215',
    guardian_relation: 'Father',
    status: 'Active'
  },
  {
    student_id: 'STU004',
    roll_no: '2024004',
    first_name: 'Amit',
    last_name: 'Kumar',
    date_of_birth: '2003-11-28',
    gender: 'Male',
    blood_group: 'AB+',
    phone: '9876543216',
    email: 'amit.kumar@student.com',
    address: '321 Station Road',
    city: 'Bangalore',
    state: 'Karnataka',
    pincode: '560001',
    course: 'B.Tech',
    branch: 'Computer Science',
    year: 2,
    semester: 3,
    admission_date: '2024-01-15',
    guardian_name: 'Mr. Suresh Kumar',
    guardian_phone: '9876543217',
    guardian_relation: 'Father',
    status: 'Active'
  },
  {
    student_id: 'STU005',
    roll_no: '2024005',
    first_name: 'Rohan',
    last_name: 'Mehta',
    date_of_birth: '2003-07-05',
    gender: 'Male',
    blood_group: 'O-',
    phone: '9876543218',
    email: 'rohan.mehta@student.com',
    address: '654 Park Street',
    city: 'Kolkata',
    state: 'West Bengal',
    pincode: '700001',
    course: 'B.Tech',
    branch: 'Civil Engineering',
    year: 2,
    semester: 3,
    admission_date: '2024-01-15',
    guardian_name: 'Mr. Anil Mehta',
    guardian_phone: '9876543219',
    guardian_relation: 'Father',
    status: 'Active'
  },
  {
    student_id: 'STU006',
    roll_no: '2024006',
    first_name: 'Karan',
    last_name: 'Verma',
    date_of_birth: '2003-09-18',
    gender: 'Male',
    blood_group: 'A-',
    phone: '9876543220',
    email: 'karan.verma@student.com',
    address: '987 Lake Road',
    city: 'Pune',
    state: 'Maharashtra',
    pincode: '411001',
    course: 'B.Tech',
    branch: 'Electronics Engineering',
    year: 2,
    semester: 4,
    admission_date: '2024-01-15',
    guardian_name: 'Mr. Mahesh Verma',
    guardian_phone: '9876543221',
    guardian_relation: 'Father',
    status: 'Active'
  },
  {
    student_id: 'STU007',
    roll_no: '2024007',
    first_name: 'Aditya',
    last_name: 'Reddy',
    date_of_birth: '2003-12-25',
    gender: 'Male',
    blood_group: 'B-',
    phone: '9876543222',
    email: 'aditya.reddy@student.com',
    address: '147 Banjara Hills',
    city: 'Hyderabad',
    state: 'Telangana',
    pincode: '500001',
    course: 'B.Tech',
    branch: 'Computer Science',
    year: 2,
    semester: 3,
    admission_date: '2024-01-15',
    guardian_name: 'Mr. Venkat Reddy',
    guardian_phone: '9876543223',
    guardian_relation: 'Father',
    status: 'Active'
  },
  {
    student_id: 'STU008',
    roll_no: '2024008',
    first_name: 'Sanjay',
    last_name: 'Joshi',
    date_of_birth: '2003-04-30',
    gender: 'Male',
    blood_group: 'O+',
    phone: '9876543224',
    email: 'sanjay.joshi@student.com',
    address: '258 Sector 15',
    city: 'Noida',
    state: 'Uttar Pradesh',
    pincode: '201301',
    course: 'B.Tech',
    branch: 'Information Technology',
    year: 2,
    semester: 4,
    admission_date: '2024-01-15',
    guardian_name: 'Mr. Ramesh Joshi',
    guardian_phone: '9876543225',
    guardian_relation: 'Father',
    status: 'Active'
  },
  {
    student_id: 'STU009',
    roll_no: '2024009',
    first_name: 'Prateek',
    last_name: 'Gupta',
    date_of_birth: '2003-06-12',
    gender: 'Male',
    blood_group: 'A+',
    phone: '9876543226',
    email: 'prateek.gupta@student.com',
    address: '369 Mall Road',
    city: 'Chandigarh',
    state: 'Chandigarh',
    pincode: '160001',
    course: 'B.Tech',
    branch: 'Mechanical Engineering',
    year: 2,
    semester: 3,
    admission_date: '2024-01-15',
    guardian_name: 'Mr. Prakash Gupta',
    guardian_phone: '9876543227',
    guardian_relation: 'Father',
    status: 'Active'
  },
  {
    student_id: 'STU010',
    roll_no: '2024010',
    first_name: 'Nikhil',
    last_name: 'Desai',
    date_of_birth: '2003-02-08',
    gender: 'Male',
    blood_group: 'AB-',
    phone: '9876543228',
    email: 'nikhil.desai@student.com',
    address: '741 SG Highway',
    city: 'Surat',
    state: 'Gujarat',
    pincode: '395001',
    course: 'B.Tech',
    branch: 'Chemical Engineering',
    year: 2,
    semester: 4,
    admission_date: '2024-01-15',
    guardian_name: 'Mr. Jayesh Desai',
    guardian_phone: '9876543229',
    guardian_relation: 'Father',
    status: 'Active'
  },
  {
    student_id: 'STU011',
    roll_no: '2024011',
    first_name: 'Akash',
    last_name: 'Nair',
    date_of_birth: '2003-10-15',
    gender: 'Male',
    blood_group: 'O+',
    phone: '9876543230',
    email: 'akash.nair@student.com',
    address: '852 Marine Drive',
    city: 'Kochi',
    state: 'Kerala',
    pincode: '682001',
    course: 'B.Tech',
    branch: 'Computer Science',
    year: 2,
    semester: 3,
    admission_date: '2024-01-15',
    guardian_name: 'Mr. Sunil Nair',
    guardian_phone: '9876543231',
    guardian_relation: 'Father',
    status: 'Active'
  },
  {
    student_id: 'STU012',
    roll_no: '2024012',
    first_name: 'Varun',
    last_name: 'Iyer',
    date_of_birth: '2003-01-20',
    gender: 'Male',
    blood_group: 'B+',
    phone: '9876543232',
    email: 'varun.iyer@student.com',
    address: '963 Anna Nagar',
    city: 'Chennai',
    state: 'Tamil Nadu',
    pincode: '600001',
    course: 'B.Tech',
    branch: 'Electronics Engineering',
    year: 2,
    semester: 4,
    admission_date: '2024-01-15',
    guardian_name: 'Mr. Ravi Iyer',
    guardian_phone: '9876543233',
    guardian_relation: 'Father',
    status: 'Active'
  }
];

async function seedStudents() {
  return new Promise((resolve, reject) => {
    console.log('Starting to seed dummy students...');
    
    let completed = 0;
    const total = dummyStudents.length;
    
    dummyStudents.forEach((student, index) => {
      const insertQuery = `
        INSERT INTO students (
          student_id, roll_no, first_name, last_name, date_of_birth, 
          gender, blood_group, phone, email, address, city, state, pincode,
          course, department, year, admission_date,
          guardian_name, guardian_phone, guardian_relation,
          is_active
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
      `;
      
      const values = [
        student.student_id,
        student.roll_no,
        student.first_name,
        student.last_name,
        student.date_of_birth,
        student.gender,
        student.blood_group,
        student.phone,
        student.email,
        student.address,
        student.city,
        student.state,
        student.pincode,
        student.course,
        student.branch, // This will map to department
        student.year,
        student.admission_date,
        student.guardian_name,
        student.guardian_phone,
        student.guardian_relation
      ];
      
      db.run(insertQuery, values, function(err) {
        if (err) {
          console.error(`Error inserting student ${student.first_name} ${student.last_name}:`, err.message);
        } else {
          console.log(`✓ Added student: ${student.first_name} ${student.last_name} (${student.student_id})`);
        }
        
        completed++;
        if (completed === total) {
          console.log(`\n✅ Successfully added ${total} dummy students!`);
          resolve();
        }
      });
    });
  });
}

// Run if executed directly
if (require.main === module) {
  seedStudents()
    .then(() => {
      console.log('Seeding completed successfully!');
      db.close();
      process.exit(0);
    })
    .catch((error) => {
      console.error('Seeding failed:', error);
      db.close();
      process.exit(1);
    });
}

module.exports = seedStudents;
