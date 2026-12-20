const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

const bloodGroups = ['A+','A-','B+','B-','AB+','AB-','O+','O-'];
const asyncRoute = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

router.post('/auth/login', asyncRoute(async (req, res) => {
  const login = String(req.body.login || '').trim();
  const password = String(req.body.password || '');
  if (!login || !password) return res.status(400).json({ message: 'Login and password are required' });
  const [rows] = await pool.query(
    'SELECT staff_id,name,role,username,email,password_hash,active FROM staff WHERE (username=? OR email=?) LIMIT 1',
    [login, login]
  );
  if (!rows.length || !rows[0].active) return res.status(401).json({ message: 'Invalid login credentials' });
  if (!(await bcrypt.compare(password, rows[0].password_hash))) {
    return res.status(401).json({ message: 'Invalid login credentials' });
  }
  const user = { id: rows[0].staff_id, name: rows[0].name, role: rows[0].role, username: rows[0].username };
  const token = jwt.sign(user, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '8h' });
  res.json({ token, user });
}));

router.post('/auth/forgot-password', asyncRoute(async (req, res) => {
  res.json({ message: 'Password reset instructions will be sent to the registered email.' });
}));

router.use(authenticate);

router.get('/auth/me', (req, res) => res.json(req.user));

router.put('/auth/password', asyncRoute(async (req, res) => {
  const currentPassword = String(req.body.currentPassword || '');
  const newPassword = String(req.body.newPassword || '');
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ message: 'Current and new passwords are required' });
  }
  if (newPassword.length < 8) {
    return res.status(400).json({ message: 'New password must be at least 8 characters' });
  }
  const [rows] = await pool.query(
    'SELECT password_hash,active FROM staff WHERE staff_id=? LIMIT 1',
    [req.user.id]
  );
  if (!rows.length || !rows[0].active) {
    return res.status(404).json({ message: 'Staff account not found' });
  }
  if (!(await bcrypt.compare(currentPassword, rows[0].password_hash))) {
    return res.status(401).json({ message: 'Current password is incorrect' });
  }
  const passwordHash = await bcrypt.hash(newPassword, 12);
  await pool.query('UPDATE staff SET password_hash=? WHERE staff_id=?', [passwordHash, req.user.id]);
  await pool.query(
    'INSERT INTO audit_logs(staff_id,entity_type,entity_id,action,new_value) VALUES(?,?,?,?,?)',
    [req.user.id,'staff',req.user.id,'UPDATE',JSON.stringify({ action:'password_changed' })]
  );
  res.json({ message: 'Password changed successfully' });
}));

router.get('/dashboard', asyncRoute(async (req, res) => {
  const [summary] = await pool.query(`
    SELECT
      (SELECT COUNT(*) FROM donors WHERE active=TRUE) AS totalDonors,
      (SELECT COUNT(*) FROM donations) AS totalDonations,
      (SELECT COUNT(*) FROM blood_units WHERE status='Available' AND expiry_date>=CURRENT_DATE) AS availableUnits,
      (SELECT COUNT(*) FROM blood_requests WHERE status='Pending') AS pendingRequests,
      (SELECT COUNT(*) FROM hospitals WHERE active=TRUE) AS totalHospitals,
      (SELECT COUNT(*) FROM blood_issues) AS totalIssues
  `);
  const [inventory] = await pool.query(`
    SELECT blood_group,
      SUM(status='Available' AND expiry_date>=CURRENT_DATE) AS available,
      SUM(status='Reserved') AS reserved,
      SUM(status='Issued') AS issued,
      SUM(status='Expired' OR expiry_date<CURRENT_DATE) AS expired
    FROM blood_units GROUP BY blood_group
  `);
  const [monthlyDonations] = await pool.query(`
    SELECT DATE_FORMAT(donation_date,'%Y-%m') AS month, COUNT(*) AS donations
    FROM donations WHERE donation_date >= DATE_SUB(CURRENT_DATE,INTERVAL 12 MONTH)
    GROUP BY month ORDER BY month
  `);
  const [requestStats] = await pool.query(`
    SELECT status, COUNT(*) AS count FROM blood_requests GROUP BY status
  `);
  const [issueStats] = await pool.query(`
    SELECT DATE_FORMAT(issue_date,'%Y-%m') AS month, COUNT(*) AS issues
    FROM blood_issues WHERE issue_date>=DATE_SUB(CURRENT_DATE,INTERVAL 12 MONTH)
    GROUP BY month ORDER BY month
  `);
  const [recentDonations] = await pool.query(`
    SELECT dn.donation_id,dn.donation_date,dn.quantity_ml,dn.screening_status,d.name,d.blood_group
    FROM donations dn JOIN donors d ON d.donor_id=dn.donor_id
    ORDER BY dn.donation_date DESC,dn.donation_id DESC LIMIT 5
  `);
  const [recentRequests] = await pool.query(`
    SELECT r.request_id,r.request_date,r.blood_group,r.units_required,r.status,h.name AS hospital_name
    FROM blood_requests r JOIN hospitals h ON h.hospital_id=r.hospital_id
    ORDER BY r.request_date DESC,r.request_id DESC LIMIT 5
  `);
  const [recentIssues] = await pool.query(`
    SELECT bi.issue_id,bi.issue_date,r.request_id,r.blood_group
    FROM blood_issues bi JOIN blood_requests r ON r.request_id=bi.request_id
    ORDER BY bi.issue_date DESC,bi.issue_id DESC LIMIT 5
  `);
  const [lowStock] = await pool.query(`
    SELECT blood_group,COUNT(*) AS available
    FROM blood_units WHERE status='Available' AND expiry_date>=CURRENT_DATE
    GROUP BY blood_group HAVING available<5
  `);
  const [expiring] = await pool.query(`
    SELECT unit_id,blood_group,component,expiry_date
    FROM blood_units
    WHERE status='Available' AND expiry_date BETWEEN CURRENT_DATE AND DATE_ADD(CURRENT_DATE,INTERVAL 7 DAY)
    ORDER BY expiry_date LIMIT 10
  `);
  res.json({
    summary: summary[0], inventory,
    monthlyDonations, requestStats, issueStats,
    recentDonations, recentRequests, recentIssues, lowStock, expiring,
    activities: []
  });
}));

function crud(table, pk, allowed, searchable = []) {
  router.get(`/${table}`, asyncRoute(async (req,res) => {
    const where=[]; const params=[];
    if (req.query.search && searchable.length) {
      const terms=searchable.map(col=>`${col} LIKE ?`);
      where.push(`(${terms.join(' OR ')})`);
      searchable.forEach(()=>params.push(`%${req.query.search}%`));
    }
    for (const col of searchable) {
      if (req.query[col]) { where.push(`${col} LIKE ?`); params.push(`%${req.query[col]}%`); }
    }
    if (req.query.blood_group && ['A+','A-','B+','B-','AB+','AB-','O+','O-'].includes(req.query.blood_group)) {
      where.push('blood_group=?'); params.push(req.query.blood_group);
    }
    if (req.query.status) { where.push('status=?'); params.push(req.query.status); }
    const whereSql=where.length?'WHERE '+where.join(' AND '):'';
    const page=Math.max(1,Number(req.query.page)||1);
    const limit=Math.min(100,Math.max(10,Number(req.query.limit)||10));
    const offset=(page-1)*limit;
    const [count]=await pool.query(`SELECT COUNT(*) AS total FROM ${table} ${whereSql}`,params);
    const [rows]=await pool.query(`SELECT * FROM ${table} ${whereSql} ORDER BY ${pk} DESC LIMIT ? OFFSET ?`,[...params,limit,offset]);
    res.json({ data:rows,total:count[0].total,page,limit });
  }));
  router.get(`/${table}/:id`, asyncRoute(async (req,res) => {
    const [rows]=await pool.query(`SELECT * FROM ${table} WHERE ${pk}=?`,[req.params.id]);
    if (!rows.length) return res.status(404).json({message:'Record not found'});
    res.json(rows[0]);
  }));
  router.post(`/${table}`, authorize('Admin','Staff'), asyncRoute(async (req,res) => {
    const keys=allowed.filter(k=>Object.prototype.hasOwnProperty.call(req.body,k));
    if (!keys.length) return res.status(400).json({message:'No valid fields supplied'});
    const sql=`INSERT INTO ${table} (${keys.join(',')}) VALUES (${keys.map(()=>'?').join(',')})`;
    const [result]=await pool.query(sql,keys.map(k=>req.body[k]));
    res.status(201).json({[pk]:result.insertId});
  }));
  router.put(`/${table}/:id`, authorize('Admin','Staff'), asyncRoute(async (req,res) => {
    const keys=allowed.filter(k=>Object.prototype.hasOwnProperty.call(req.body,k));
    if (!keys.length) return res.status(400).json({message:'No valid fields supplied'});
    const [result]=await pool.query(`UPDATE ${table} SET ${keys.map(k=>`${k}=?`).join(',')} WHERE ${pk}=?`,[...keys.map(k=>req.body[k]),req.params.id]);
    if (!result.affectedRows) return res.status(404).json({message:'Record not found'});
    res.json({message:'Updated successfully'});
  }));
  router.delete(`/${table}/:id`, authorize('Admin'), asyncRoute(async (req,res) => {
    try {
      const [result]=await pool.query(`DELETE FROM ${table} WHERE ${pk}=?`,[req.params.id]);
      if (!result.affectedRows) return res.status(404).json({message:'Record not found'});
      res.json({message:'Deleted successfully'});
    } catch (err) {
      if (err.code==='ER_ROW_IS_REFERENCED_2') return res.status(409).json({message:'This record cannot be deleted because it is referenced by other records'});
      throw err;
    }
  }));
}

crud('donors','donor_id',['name','dob','gender','blood_group','phone','address','last_donation_date','active'],['name','phone','address']);
crud('hospitals','hospital_id',['name','address','phone','email','active'],['name','phone','address']);
crud('patients','patient_id',['name','age','gender','blood_group','phone','address'],['name','phone','address']);
crud('blood_units','unit_id',['donation_id','blood_group','component','collection_date','expiry_date','status']);
crud('blood_requests','request_id',['hospital_id','patient_id','blood_group','units_required','urgency','request_date']);
crud('blood_issues','issue_id',['request_id','approved_by','issue_date']);

router.get('/staff', authorize('Admin'), asyncRoute(async (req,res)=>{
  const [rows]=await pool.query('SELECT staff_id,name,role,phone,username,email,active,created_at FROM staff ORDER BY staff_id DESC');
  res.json({data:rows,total:rows.length,page:1,limit:rows.length});
}));
router.post('/staff', authorize('Admin'), asyncRoute(async (req,res)=>{
  const {name,role,phone,username,email,password,active=true}=req.body;
  if (!name||!role||!phone||!username||!email||!password) return res.status(400).json({message:'All staff fields are required'});
  const hash=await bcrypt.hash(password,12);
  const [result]=await pool.query('INSERT INTO staff(name,role,phone,username,email,password_hash,active) VALUES(?,?,?,?,?,?,?)',[name,role,phone,username,email,hash,active]);
  res.status(201).json({staff_id:result.insertId});
}));
router.put('/staff/:id', authorize('Admin'), asyncRoute(async (req,res)=>{
  const fields=[]; const params=[];
  for (const key of ['name','role','phone','username','email','active']) {
    if (Object.prototype.hasOwnProperty.call(req.body,key)) {fields.push(`${key}=?`);params.push(req.body[key]);}
  }
  if (req.body.password) {fields.push('password_hash=?');params.push(await bcrypt.hash(req.body.password,12));}
  if (!fields.length) return res.status(400).json({message:'No valid fields supplied'});
  params.push(req.params.id);
  await pool.query(`UPDATE staff SET ${fields.join(',')} WHERE staff_id=?`,params);
  res.json({message:'Staff updated'});
}));
router.delete('/staff/:id', authorize('Admin'), asyncRoute(async (req,res)=>{
  const [result]=await pool.query('UPDATE staff SET active=FALSE WHERE staff_id=?',[req.params.id]);
  if (!result.affectedRows) return res.status(404).json({message:'Staff not found'});
  res.json({message:'Staff account deactivated'});
}));

router.get('/donations', asyncRoute(async(req,res)=>{
  const [rows]=await pool.query(`
    SELECT dn.*,d.name AS donor_name,d.blood_group,s.name AS staff_name
    FROM donations dn JOIN donors d ON d.donor_id=dn.donor_id
    LEFT JOIN staff s ON s.staff_id=dn.staff_id
    ORDER BY dn.donation_date DESC,dn.donation_id DESC`);
  res.json({data:rows,total:rows.length,page:1,limit:rows.length});
}));
router.put('/donations/:id', authorize('Admin','Staff'), asyncRoute(async(req,res)=>{
  const connection=await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [existing]=await connection.query('SELECT * FROM donations WHERE donation_id=? FOR UPDATE',[req.params.id]);
    if (!existing.length) throw Object.assign(new Error('Donation not found'),{status:404});
    const allowed=['donor_id','staff_id','quantity_ml','donation_date','hemoglobin','screening_status'];
    const keys=allowed.filter(key=>Object.prototype.hasOwnProperty.call(req.body,key));
    if (!keys.length) throw Object.assign(new Error('No valid fields supplied'),{status:400});
    if (req.body.quantity_ml!==undefined&&(req.body.quantity_ml<100||req.body.quantity_ml>1000)) throw Object.assign(new Error('Quantity must be between 100 and 1000 ml'),{status:400});
    if (req.body.hemoglobin!==undefined&&(req.body.hemoglobin<5||req.body.hemoglobin>20)) throw Object.assign(new Error('Hemoglobin must be between 5 and 20 g/dL'),{status:400});
    await connection.query(
      `UPDATE donations SET ${keys.map(key=>`${key}=?`).join(',')} WHERE donation_id=?`,
      [...keys.map(key=>req.body[key]),req.params.id]
    );
    const screeningStatus=req.body.screening_status;
    if (screeningStatus) {
      const [donor]=await connection.query('SELECT blood_group FROM donors WHERE donor_id=?',[req.body.donor_id||existing[0].donor_id]);
      const [linkedUnits]=await connection.query('SELECT unit_id FROM blood_units WHERE donation_id=?',[req.params.id]);
      if (screeningStatus==='Passed') {
        if (!linkedUnits.length) {
          const collectionDate=req.body.donation_date||existing[0].donation_date;
          const expiry=new Date(collectionDate); expiry.setDate(expiry.getDate()+42);
          await connection.query(
            `INSERT INTO blood_units(donation_id,blood_group,component,collection_date,expiry_date,status)
             VALUES(?,?,?,?,?,?)`,
            [req.params.id,donor[0].blood_group,'Whole Blood',collectionDate,expiry.toISOString().slice(0,10),'Available']
          );
        }
      } else if (linkedUnits.length) {
        await connection.query(
          "UPDATE blood_units SET status='Quarantined' WHERE donation_id=?",
          [req.params.id]
        );
      }
    }
    await connection.query(
      'INSERT INTO audit_logs(staff_id,entity_type,entity_id,action,old_value,new_value) VALUES(?,?,?,?,?,?)',
      [req.user.id,'donation',req.params.id,'UPDATE',JSON.stringify(existing[0]),JSON.stringify(req.body)]
    );
    await connection.commit();
    res.json({message:'Donation corrected successfully'});
  } catch(err){await connection.rollback();throw err;} finally{connection.release();}
}));
router.post('/donations', authorize('Admin','Staff'), asyncRoute(async(req,res)=>{
  const {donor_id,staff_id,quantity_ml,donation_date,hemoglobin,screening_status='Pending'}=req.body;
  if (!donor_id||!quantity_ml||!donation_date||hemoglobin===undefined) return res.status(400).json({message:'Donor, quantity, date and hemoglobin are required'});
  if (quantity_ml<100||quantity_ml>1000) return res.status(400).json({message:'Quantity must be between 100 and 1000 ml'});
  if (hemoglobin<5||hemoglobin>20) return res.status(400).json({message:'Hemoglobin must be between 5 and 20 g/dL'});
  const connection=await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [result]=await connection.query(
      'INSERT INTO donations(donor_id,staff_id,quantity_ml,donation_date,hemoglobin,screening_status) VALUES(?,?,?,?,?,?)',
      [donor_id,staff_id||req.user.id,quantity_ml,donation_date,hemoglobin,screening_status]
    );
    await connection.query(
      'UPDATE donors SET last_donation_date=? WHERE donor_id=? AND (last_donation_date IS NULL OR last_donation_date<?)',
      [donation_date,donor_id,donation_date]
    );
    if (screening_status==='Passed') {
      const [donor]=await connection.query('SELECT blood_group FROM donors WHERE donor_id=?',[donor_id]);
      if (!donor.length) throw Object.assign(new Error('Donor not found'),{status:404});
      const expiry=new Date(donation_date); expiry.setDate(expiry.getDate()+42);
      await connection.query(
        `INSERT INTO blood_units(donation_id,blood_group,component,collection_date,expiry_date,status)
         VALUES(?,?,?,?,?,?)`,
        [result.insertId,donor[0].blood_group,'Whole Blood',donation_date,expiry.toISOString().slice(0,10),'Available']
      );
    }
    await connection.query(
      'INSERT INTO audit_logs(staff_id,entity_type,entity_id,action,new_value) VALUES(?,?,?,?,?)',
      [req.user.id,'donation',result.insertId,'INSERT',JSON.stringify(req.body)]
    );
    await connection.commit();
    res.status(201).json({donation_id:result.insertId});
  } catch(err) {await connection.rollback();throw err;} finally {connection.release();}
}));

router.put('/requests/:id/status', authorize('Admin','Staff'), asyncRoute(async(req,res)=>{
  const {status}=req.body;
  const allowed=['Pending','Approved','Rejected','Partially Fulfilled','Fulfilled','Cancelled'];
  if (!allowed.includes(status)) return res.status(400).json({message:'Invalid request status'});
  const [current]=await pool.query('SELECT status FROM blood_requests WHERE request_id=?',[req.params.id]);
  if (!current.length) return res.status(404).json({message:'Request not found'});
  const transitions={
    Pending:['Approved','Rejected','Cancelled'],
    Approved:['Rejected','Partially Fulfilled','Fulfilled','Cancelled'],
    'Partially Fulfilled':['Fulfilled','Cancelled'],
    Rejected:[],
    Fulfilled:[],
    Cancelled:[]
  };
  if (!transitions[current[0].status].includes(status)) {
    return res.status(400).json({message:`Cannot change request status from ${current[0].status} to ${status}`});
  }
  const [result]=await pool.query('UPDATE blood_requests SET status=?,approved_by=? WHERE request_id=?',[status,req.user.id,req.params.id]);
  if (!result.affectedRows) return res.status(404).json({message:'Request not found'});
  res.json({message:'Request status updated'});
}));

router.post('/blood-issues', authorize('Admin','Staff'), asyncRoute(async(req,res)=>{
  const {request_id,issue_date,unit_ids}=req.body;
  if (!request_id||!issue_date||!Array.isArray(unit_ids)||!unit_ids.length) {
    return res.status(400).json({message:'Request, issue date and at least one unit are required'});
  }
  const uniqueUnitIds=[...new Set(unit_ids.map(Number).filter(Number.isInteger))];
  if (uniqueUnitIds.length!==unit_ids.length) return res.status(400).json({message:'Duplicate blood unit IDs are not allowed'});
  unit_ids.splice(0,unit_ids.length,...uniqueUnitIds);
  const connection=await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [requests]=await connection.query('SELECT * FROM blood_requests WHERE request_id=? FOR UPDATE',[request_id]);
    if (!requests.length) throw Object.assign(new Error('Request not found'),{status:404});
    const request=requests[0];
    if (!['Approved','Partially Fulfilled'].includes(request.status)) throw Object.assign(new Error('Request must be approved before units can be issued'),{status:400});
    const [issued]=await connection.query('SELECT COUNT(*) AS count FROM blood_issue_units biu JOIN blood_issues bi ON bi.issue_id=biu.issue_id WHERE bi.request_id=?',[request_id]);
    const alreadyIssued=issued[0].count;
    if (alreadyIssued+unit_ids.length>request.units_required) throw Object.assign(new Error('Issue quantity exceeds requested units'),{status:400});
    const placeholders=unit_ids.map(()=>'?').join(',');
    const [units]=await connection.query(`SELECT * FROM blood_units WHERE unit_id IN (${placeholders}) FOR UPDATE`,unit_ids);
    if (units.length!==unit_ids.length) throw Object.assign(new Error('One or more blood units were not found'),{status:400});
    for(const unit of units){
      if(unit.status!=='Available') throw Object.assign(new Error(`Unit ${unit.unit_id} is not available`),{status:400});
      if(unit.expiry_date<issue_date) throw Object.assign(new Error(`Unit ${unit.unit_id} is expired`),{status:400});
      if(unit.blood_group!==request.blood_group) throw Object.assign(new Error(`Unit ${unit.unit_id} is incompatible with the request`),{status:400});
    }
    const [issue]=await connection.query('INSERT INTO blood_issues(request_id,approved_by,issue_date) VALUES(?,?,?)',[request_id,req.user.id,issue_date]);
    for(const unitId of unit_ids){
      await connection.query('INSERT INTO blood_issue_units(issue_id,unit_id) VALUES(?,?)',[issue.insertId,unitId]);
      await connection.query("UPDATE blood_units SET status='Issued' WHERE unit_id=? AND status='Available'",[unitId]);
    }
    const totalIssued=alreadyIssued+unit_ids.length;
    await connection.query('UPDATE blood_requests SET status=?,approved_by=? WHERE request_id=?',[totalIssued>=request.units_required?'Fulfilled':'Partially Fulfilled',req.user.id,request_id]);
    await connection.commit();
    res.status(201).json({issue_id:issue.insertId});
  }catch(err){await connection.rollback();throw err;}finally{connection.release();}
}));

router.get('/reports/:type', asyncRoute(async(req,res)=>{
  const from=req.query.from||'1900-01-01';
  const to=req.query.to||'2999-12-31';
  const bg=req.query.blood_group;
  let sql='',params=[];
  switch(req.params.type){
    case 'donors': sql='SELECT * FROM donors WHERE created_at BETWEEN ? AND ?'+(bg?' AND blood_group=?':'')+' ORDER BY name'; params=[from+' 00:00:00',to+' 23:59:59',...(bg?[bg]:[])]; break;
    case 'donations': sql='SELECT dn.*,d.name AS donor_name,d.blood_group FROM donations dn JOIN donors d ON d.donor_id=dn.donor_id WHERE dn.donation_date BETWEEN ? AND ?'+(bg?' AND d.blood_group=?':'')+' ORDER BY dn.donation_date DESC'; params=[from,to,...(bg?[bg]:[])]; break;
    case 'inventory': sql='SELECT * FROM blood_units WHERE 1=1'+(bg?' AND blood_group=?':'')+' ORDER BY blood_group,expiry_date'; params=bg?[bg]:[]; break;
    case 'expired': sql='SELECT * FROM blood_units WHERE expiry_date<CURRENT_DATE'+(bg?' AND blood_group=?':'')+' ORDER BY expiry_date'; params=bg?[bg]:[]; break;
    case 'requests': sql='SELECT r.*,h.name AS hospital_name,p.name AS patient_name FROM blood_requests r JOIN hospitals h ON h.hospital_id=r.hospital_id JOIN patients p ON p.patient_id=r.patient_id WHERE r.request_date BETWEEN ? AND ?'+(bg?' AND r.blood_group=?':'')+' ORDER BY r.request_date DESC'; params=[from,to,...(bg?[bg]:[])]; break;
    case 'issues': sql='SELECT bi.*,r.blood_group,h.name AS hospital_name FROM blood_issues bi JOIN blood_requests r ON r.request_id=bi.request_id JOIN hospitals h ON h.hospital_id=r.hospital_id WHERE bi.issue_date BETWEEN ? AND ?'+(bg?' AND r.blood_group=?':'')+' ORDER BY bi.issue_date DESC'; params=[from,to,...(bg?[bg]:[])]; break;
    case 'availability': sql='SELECT * FROM v_available_inventory'+(bg?' WHERE blood_group=?':'')+' ORDER BY blood_group,component'; params=bg?[bg]:[]; break;
    case 'monthly-donations': sql='SELECT DATE_FORMAT(donation_date,"%Y-%m") AS month,COUNT(*) AS total_donations,COALESCE(SUM(quantity_ml),0) AS total_quantity_ml FROM donations WHERE donation_date BETWEEN ? AND ? GROUP BY month ORDER BY month'; params=[from,to]; break;
    case 'hospital-requests': sql='SELECT * FROM v_hospital_request_summary ORDER BY total_requests DESC'; break;
    case 'staff-activity': sql='SELECT s.staff_id,s.name,s.role,COUNT(al.audit_id) AS activity_count,MAX(al.created_at) AS last_activity FROM staff s LEFT JOIN audit_logs al ON al.staff_id=s.staff_id WHERE s.created_at BETWEEN ? AND ? GROUP BY s.staff_id,s.name,s.role ORDER BY activity_count DESC'; params=[from+' 00:00:00',to+' 23:59:59']; break;
    default: return res.status(404).json({message:'Unknown report type'});
  }
  const [rows]=await pool.query(sql,params);
  res.json({data:rows,total:rows.length});
}));

router.get('/inventory/expiring', asyncRoute(async(req,res)=>{
  const [rows]=await pool.query(`SELECT * FROM blood_units WHERE status='Available' AND expiry_date BETWEEN CURRENT_DATE AND DATE_ADD(CURRENT_DATE,INTERVAL 30 DAY) ORDER BY expiry_date`);
  res.json({data:rows,total:rows.length});
}));
router.get('/inventory/low-stock', asyncRoute(async(req,res)=>{
  const [rows]=await pool.query(`SELECT blood_group,COUNT(*) AS available FROM blood_units WHERE status='Available' AND expiry_date>=CURRENT_DATE GROUP BY blood_group HAVING available<5`);
  res.json({data:bloodGroups.map(group=>({blood_group:group,available:rows.find(r=>r.blood_group===group)?.available||0})),total:8});
}));

module.exports = router;
