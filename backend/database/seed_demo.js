require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const bcrypt = require('bcryptjs');
const pool = require('../config/db');

const staffSeed = [
  ['Aarav Sharma','Admin','9876543210','aarav.sharma','aarav.sharma@bloodlink.demo'],
  ['Meera Iyer','Admin','9876543211','meera.iyer','meera.iyer@bloodlink.demo'],
  ['Rohan Gupta','Staff','9876543212','rohan.gupta','rohan.gupta@bloodlink.demo'],
  ['Kavya Nair','Staff','9876543213','kavya.nair','kavya.nair@bloodlink.demo'],
  ['Arjun Reddy','Staff','9876543214','arjun.reddy','arjun.reddy@bloodlink.demo'],
  ['Sneha Kapoor','Staff','9876543215','sneha.kapoor','sneha.kapoor@bloodlink.demo'],
  ['Vikram Singh','Staff','9876543216','vikram.singh','vikram.singh@bloodlink.demo'],
  ['Ananya Das','Staff','9876543217','ananya.das','ananya.das@bloodlink.demo'],
  ['Imran Khan','Staff','9876543218','imran.khan','imran.khan@bloodlink.demo'],
  ['Priya Menon','Staff','9876543219','priya.menon','priya.menon@bloodlink.demo']
];

const donors = [
  ['Aditi Joshi','1994-03-18','Female','A+','9845010001','12 Indiranagar, Bengaluru, Karnataka'],
  ['Rahul Verma','1988-07-24','Male','A-','9845010002','45 Lajpat Nagar, New Delhi'],
  ['Pooja Mishra','1997-11-09','Female','B+','9845010003','22 Gomti Nagar, Lucknow, Uttar Pradesh'],
  ['Vikas Patel','1991-02-14','Male','B-','9845010004','18 Satellite Road, Ahmedabad, Gujarat'],
  ['Nisha Rao','1995-09-30','Female','AB+','9845010005','8 Jubilee Hills, Hyderabad, Telangana'],
  ['Sanjay Iyer','1986-05-12','Male','AB-','9845010006','33 Adyar, Chennai, Tamil Nadu'],
  ['Lakshmi Pillai','1999-01-20','Female','O+','9845010007','51 MG Road, Kochi, Kerala'],
  ['Mohammed Faiz','1993-08-07','Male','O-','9845010008','14 Charminar Road, Hyderabad, Telangana'],
  ['Divya Sen','1996-12-03','Female','A+','9845010009','27 Salt Lake, Kolkata, West Bengal'],
  ['Karan Malhotra','1989-04-16','Male','B+','9845010010','63 Sector 17, Chandigarh'],
  ['Shweta Kulkarni','1992-06-28','Female','O+','9845010011','19 Kothrud, Pune, Maharashtra'],
  ['Naveen Choudhary','1990-10-11','Male','AB+','9845010012','40 Vaishali Nagar, Jaipur, Rajasthan']
];

const hospitals = [
  ['Apollo Hospitals','Bannerghatta Road, Bengaluru, Karnataka','08045670001','info.bangalore@apollo.demo'],
  ['AIIMS Delhi','Sri Aurobindo Marg, New Delhi','01126588001','care@aiims.demo'],
  ['Fortis Memorial','Sector 44, Gurugram, Haryana','01244700001','care.gurugram@fortis.demo'],
  ['KIMS Hospital','Minister Road, Secunderabad, Telangana','04044850001','care@kims.demo'],
  ['Manipal Hospital','HAL Airport Road, Bengaluru, Karnataka','08025024444','care.manipal@demo.in'],
  ['Ruby Hall Clinic','Dhole Patil Road, Pune, Maharashtra','02066010000','care@rubyhall.demo'],
  ['PGIMER Chandigarh','Sector 12, Chandigarh','01722754001','care@pgimer.demo'],
  ['Medical College Hospital','Kaloor, Kochi, Kerala','04842358001','care@medicalcollege.demo'],
  ['CMC Vellore','IDA Scudder Road, Vellore, Tamil Nadu','04162280200','care@cmcvellore.demo'],
  ['Max Super Speciality','Press Enclave Road, New Delhi','01171222000','care@max.demo'],
  ['Sahara Hospital','Viraj Khand, Gomti Nagar, Lucknow','05242791000','care@sahara.demo'],
  ['Narayana Health','OMBR Layout, Bengaluru, Karnataka','08071222222','care@narayana.demo']
];

const patients = [
  ['Harini Krishnan',34,'Female','A+','9001010001','Anna Nagar, Chennai'],
  ['Deepak Sharma',46,'Male','A-','9001010002','Dwarka, New Delhi'],
  ['Ishita Bose',29,'Female','B+','9001010003','Park Street, Kolkata'],
  ['Farhan Ali',52,'Male','B-','9001010004','Malakpet, Hyderabad'],
  ['Tanvi Shah',41,'Female','AB+','9001010005','Navrangpura, Ahmedabad'],
  ['Ramesh Naidu',67,'Male','AB-','9001010006','Gachibowli, Hyderabad'],
  ['Anjali Thomas',38,'Female','O+','9001010007','Ernakulam, Kochi'],
  ['Arvind Kumar',55,'Male','O-','9001010008','Patna, Bihar'],
  ['Muskan Jain',24,'Female','A+','9001010009','Malviya Nagar, Jaipur'],
  ['Vivek Bhat',62,'Male','B+','9001010010','Whitefield, Bengaluru'],
  ['Nandini Roy',31,'Female','O+','9001010011','Howrah, West Bengal'],
  ['Suresh Gowda',57,'Male','AB+','9001010012','Mysuru, Karnataka']
];

const donationSeed = [
  [0,450,'2026-09-05',13.8,'Passed','A+','Whole Blood'],
  [1,420,'2026-09-12',13.2,'Passed','A-','Red Cells'],
  [2,450,'2026-09-18',13.6,'Passed','B+','Platelets'],
  [3,400,'2026-10-02',14.1,'Passed','B-','Whole Blood'],
  [4,450,'2026-10-09',13.4,'Passed','AB+','Plasma'],
  [5,400,'2026-10-15',14.3,'Passed','AB-','Red Cells'],
  [6,450,'2026-10-21',12.9,'Passed','O+','Whole Blood'],
  [7,420,'2026-11-03',13.7,'Passed','O-','Red Cells'],
  [8,450,'2026-11-12',13.1,'Passed','A+','Platelets'],
  [9,400,'2026-11-19',14.0,'Passed','B+','Plasma'],
  [10,450,'2026-12-02',13.5,'Passed','O+','Whole Blood'],
  [11,420,'2026-12-08',13.9,'Passed','AB+','Red Cells']
];

const requestSeed = [
  [0,0,'O+',2,'Emergency','2026-12-10','Approved'],
  [1,1,'A+',1,'High','2026-12-11','Approved'],
  [2,2,'B+',2,'Emergency','2026-12-12','Approved'],
  [3,3,'B-',1,'High','2026-12-13','Approved'],
  [4,4,'AB+',1,'Normal','2026-12-14','Approved'],
  [5,5,'AB-',1,'High','2026-12-15','Approved'],
  [6,6,'O+ ',1,'Normal','2026-12-16','Pending'],
  [7,7,'O-',1,'Emergency','2026-12-17','Approved'],
  [8,8,'A+',1,'Low','2026-12-18','Pending'],
  [9,9,'B+',2,'Normal','2026-12-18','Rejected'],
  [10,10,'O+',2,'High','2026-12-19','Cancelled'],
  [11,11,'AB+',1,'Emergency','2026-12-20','Approved']
];

async function seed() {
  const connection = await pool.getConnection();
  const stats = { staff:0, donors:0, hospitals:0, patients:0, donations:0, blood_units:0, blood_requests:0, blood_issues:0 };
  try {
    await connection.beginTransaction();

    const staffIds = [];
    for (const [name,role,phone,username,email] of staffSeed) {
      const [rows] = await connection.query('SELECT * FROM staff WHERE username=? OR email=? LIMIT 1',[username,email]);
      if (rows.length) {
        staffIds.push(rows[0].staff_id);
      } else {
        const hash = await bcrypt.hash(process.env.SEED_STAFF_PASSWORD || 'BloodLink@123',12);
        const [result] = await connection.query(
          'INSERT INTO staff(name,role,phone,username,email,password_hash,active) VALUES(?,?,?,?,?,?,TRUE)',
          [name,role,phone,username,email,hash]
        );
        staffIds.push(result.insertId);
        stats.staff++;
      }
    }

    const donorIds = [];
    for (const [name,dob,gender,bloodGroup,phone,address] of donors) {
      const [rows] = await connection.query('SELECT * FROM donors WHERE phone=? LIMIT 1',[phone]);
      if (rows.length) donorIds.push(rows[0].donor_id);
      else {
        const [result] = await connection.query(
          'INSERT INTO donors(name,dob,gender,blood_group,phone,address,active) VALUES(?,?,?,?,?,?,TRUE)',
          [name,dob,gender,bloodGroup,phone,address]
        );
        donorIds.push(result.insertId);
        stats.donors++;
      }
    }

    const hospitalIds = [];
    for (const [name,address,phone,email] of hospitals) {
      const [rows] = await connection.query('SELECT * FROM hospitals WHERE name=? OR phone=? LIMIT 1',[name,phone]);
      if (rows.length) hospitalIds.push(rows[0].hospital_id);
      else {
        const [result] = await connection.query(
          'INSERT INTO hospitals(name,address,phone,email,active) VALUES(?,?,?,?,TRUE)',
          [name,address,phone,email]
        );
        hospitalIds.push(result.insertId);
        stats.hospitals++;
      }
    }

    const patientIds = [];
    for (const [name,age,gender,bloodGroup,phone,address] of patients) {
      const [rows] = await connection.query('SELECT * FROM patients WHERE phone=? LIMIT 1',[phone]);
      if (rows.length) patientIds.push(rows[0].patient_id);
      else {
        const [result] = await connection.query(
          'INSERT INTO patients(name,age,gender,blood_group,phone,address) VALUES(?,?,?,?,?,?)',
          [name,age,gender,bloodGroup,phone,address]
        );
        patientIds.push(result.insertId);
        stats.patients++;
      }
    }

    const donationIds = [];
    for (let i=0;i<donationSeed.length;i++) {
      const [donorIndex,quantity,date,hemoglobin,status,bloodGroup,component] = donationSeed[i];
      const donorId=donorIds[donorIndex];
      const staffId=staffIds[(i%staffIds.length)];
      const [rows]=await connection.query(
        'SELECT * FROM donations WHERE donor_id=? AND staff_id=? AND quantity_ml=? AND donation_date=? AND hemoglobin=? LIMIT 1',
        [donorId,staffId,quantity,date,hemoglobin]
      );
      if (rows.length) {
        donationIds.push(rows[0].donation_id);
      } else {
        const [result]=await connection.query(
          'INSERT INTO donations(donor_id,staff_id,quantity_ml,donation_date,hemoglobin,screening_status) VALUES(?,?,?,?,?,?)',
          [donorId,staffId,quantity,date,hemoglobin,status]
        );
        donationIds.push(result.insertId);
        stats.donations++;
      }
    }

    const unitSpecs = [];
    for (let i=0;i<donationSeed.length;i++) {
      const [,quantity,date,hemoglobin,status,bloodGroup,component] = donationSeed[i];
      const expiry = new Date(date); expiry.setDate(expiry.getDate()+42);
      unitSpecs.push({
        donationId:donationIds[i], bloodGroup, component, collectionDate:date,
        expiryDate:expiry.toISOString().slice(0,10), status:'Available'
      });
    }
    unitSpecs.push(
      {donationId:donationIds[0],bloodGroup:'A+',component:'Plasma',collectionDate:'2026-12-10',expiryDate:'2027-01-21',status:'Reserved'},
      {donationId:donationIds[2],bloodGroup:'B+',component:'Red Cells',collectionDate:'2026-12-12',expiryDate:'2027-01-23',status:'Reserved'},
      {donationId:donationIds[6],bloodGroup:'O+',component:'Cryoprecipitate',collectionDate:'2026-06-01',expiryDate:'2026-07-13',status:'Expired'},
      {donationId:donationIds[10],bloodGroup:'O+',component:'Plasma',collectionDate:'2026-12-08',expiryDate:'2027-01-19',status:'Quarantined'},
      {donationId:donationIds[6],bloodGroup:'O+',component:'Red Cells',collectionDate:'2026-12-10',expiryDate:'2027-01-21',status:'Available'},
      {donationId:donationIds[10],bloodGroup:'O+',component:'Platelets',collectionDate:'2026-12-11',expiryDate:'2027-01-22',status:'Available'},
      {donationId:donationIds[0],bloodGroup:'A+',component:'Red Cells',collectionDate:'2026-12-10',expiryDate:'2027-01-21',status:'Available'},
      {donationId:donationIds[2],bloodGroup:'B+',component:'Whole Blood',collectionDate:'2026-12-11',expiryDate:'2027-01-22',status:'Available'},
      {donationId:donationIds[9],bloodGroup:'B+',component:'Red Cells',collectionDate:'2026-12-12',expiryDate:'2027-01-23',status:'Available'},
      {donationId:donationIds[3],bloodGroup:'B-',component:'Whole Blood',collectionDate:'2026-12-12',expiryDate:'2027-01-23',status:'Available'},
      {donationId:donationIds[4],bloodGroup:'AB+',component:'Red Cells',collectionDate:'2026-12-13',expiryDate:'2027-01-24',status:'Available'},
      {donationId:donationIds[11],bloodGroup:'AB+',component:'Whole Blood',collectionDate:'2026-12-14',expiryDate:'2027-01-25',status:'Available'},
      {donationId:donationIds[5],bloodGroup:'AB-',component:'Red Cells',collectionDate:'2026-12-13',expiryDate:'2027-01-24',status:'Available'},
      {donationId:donationIds[7],bloodGroup:'O-',component:'Red Cells',collectionDate:'2026-12-15',expiryDate:'2027-01-26',status:'Available'}
    );

    const unitIdsByGroup={};
    for (const spec of unitSpecs) {
      const [rows]=await connection.query(
        'SELECT * FROM blood_units WHERE donation_id=? AND blood_group=? AND component=? AND collection_date=? AND expiry_date=? LIMIT 1',
        [spec.donationId,spec.bloodGroup,spec.component,spec.collectionDate,spec.expiryDate]
      );
      let unitId;
      if (rows.length) unitId=rows[0].unit_id;
      else {
        const [result]=await connection.query(
          'INSERT INTO blood_units(donation_id,blood_group,component,collection_date,expiry_date,status) VALUES(?,?,?,?,?,?)',
          [spec.donationId,spec.bloodGroup,spec.component,spec.collectionDate,spec.expiryDate,spec.status]
        );
        unitId=result.insertId;
        stats.blood_units++;
      }
      unitIdsByGroup[spec.bloodGroup] ||= [];
      unitIdsByGroup[spec.bloodGroup].push(unitId);
    }

    const requestIds = [];
    for (let i=0;i<requestSeed.length;i++) {
      const [hospitalIndex,patientIndex,bloodGroup,units,urgency,date,status] = requestSeed[i];
      const hospitalId=hospitalIds[hospitalIndex];
      const patientId=patientIds[patientIndex];
      const normalizedGroup=bloodGroup.trim();
      const approver=staffIds[(i%staffIds.length)];
      const [rows]=await connection.query(
        'SELECT * FROM blood_requests WHERE hospital_id=? AND patient_id=? AND blood_group=? AND units_required=? AND request_date=? LIMIT 1',
        [hospitalId,patientId,normalizedGroup,units,date]
      );
      let requestId;
      if (rows.length) requestId=rows[0].request_id;
      else {
        const [result]=await connection.query(
          'INSERT INTO blood_requests(hospital_id,patient_id,blood_group,units_required,urgency,request_date,status,approved_by) VALUES(?,?,?,?,?,?,?,?)',
          [hospitalId,patientId,normalizedGroup,units,urgency,date,status==='Pending'?status:status,approver]
        );
        requestId=result.insertId;
        stats.blood_requests++;
      }
      requestIds.push(requestId);
    }

    for (let i=0;i<requestSeed.length;i++) {
      const requestId=requestIds[i];
      if (requestSeed[i][6] !== 'Approved') continue;
      const bloodGroup=requestSeed[i][2].trim();
      const required=requestSeed[i][3];
      const [existingIssues]=await connection.query(
        'SELECT issue_id FROM blood_issues WHERE request_id=? LIMIT 1',[requestId]
      );
      if (existingIssues.length) continue;
      const [available]=await connection.query(
        `SELECT unit_id FROM blood_units
         WHERE blood_group=? AND status='Available' AND expiry_date>=CURRENT_DATE
         ORDER BY expiry_date LIMIT ?`,
        [bloodGroup,required]
      );
      if (available.length!==required) continue;
      const approver=staffIds[i%staffIds.length];
      const issueDate='2026-12-'+String(10+i).padStart(2,'0');
      const [issue]=await connection.query(
        'INSERT INTO blood_issues(request_id,approved_by,issue_date) VALUES(?,?,?)',
        [requestId,approver,issueDate]
      );
      for (const row of available) {
        await connection.query(
          'INSERT INTO blood_issue_units(issue_id,unit_id) VALUES(?,?)',
          [issue.insertId,row.unit_id]
        );
      }
      await connection.query(
        `UPDATE blood_requests SET status='Fulfilled',approved_by=? WHERE request_id=?`,
        [approver,requestId]
      );
      await connection.query(
        'INSERT INTO audit_logs(staff_id,entity_type,entity_id,action,new_value) VALUES(?,?,?,?,?)',
        [approver,'blood_request',requestId,'ISSUE',JSON.stringify({issue_id:issue.insertId,unit_ids:available.map(r=>r.unit_id)})]
      );
      stats.blood_issues++;
    }

    await connection.commit();
    console.log(JSON.stringify(stats));
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

seed()
  .then(()=>pool.end())
  .catch(error=>{
    console.error(error.message);
    pool.end();
    process.exitCode=1;
  });
