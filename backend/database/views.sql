USE bloodlink;

CREATE OR REPLACE VIEW v_available_inventory AS
SELECT blood_group, component, COUNT(*) AS available_units,
       MIN(expiry_date) AS earliest_expiry
FROM blood_units
WHERE status='Available' AND expiry_date >= CURRENT_DATE
GROUP BY blood_group, component;

CREATE OR REPLACE VIEW v_donor_donation_history AS
SELECT d.donor_id, d.name, d.blood_group, dn.donation_id,
       dn.donation_date, dn.quantity_ml, dn.hemoglobin, dn.screening_status
FROM donors d
LEFT JOIN donations dn ON dn.donor_id=d.donor_id;

CREATE OR REPLACE VIEW v_request_summary AS
SELECT r.request_id, r.request_date, r.blood_group, r.units_required,
       r.urgency, r.status, h.name AS hospital_name, p.name AS patient_name,
       COUNT(biu.unit_id) AS issued_units
FROM blood_requests r
JOIN hospitals h ON h.hospital_id=r.hospital_id
JOIN patients p ON p.patient_id=r.patient_id
LEFT JOIN blood_issues bi ON bi.request_id=r.request_id
LEFT JOIN blood_issue_units biu ON biu.issue_id=bi.issue_id
GROUP BY r.request_id,h.name,p.name;

CREATE OR REPLACE VIEW v_hospital_request_summary AS
SELECT h.hospital_id,h.name AS hospital_name,COUNT(r.request_id) AS total_requests,
       COALESCE(SUM(r.units_required),0) AS units_requested
FROM hospitals h
LEFT JOIN blood_requests r ON r.hospital_id=h.hospital_id
GROUP BY h.hospital_id,h.name;
