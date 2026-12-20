CREATE DATABASE IF NOT EXISTS bloodlink
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE bloodlink;

CREATE TABLE IF NOT EXISTS donors (
  donor_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  dob DATE NOT NULL,
  gender ENUM('Male','Female','Other') NOT NULL,
  blood_group ENUM('A+','A-','B+','B-','AB+','AB-','O+','O-') NOT NULL,
  phone VARCHAR(20) NOT NULL,
  address VARCHAR(255) NOT NULL,
  last_donation_date DATE NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uq_donor_phone UNIQUE (phone),
  INDEX idx_donor_blood_group (blood_group),
  INDEX idx_donor_name (name)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS staff (
  staff_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  role ENUM('Admin','Staff') NOT NULL,
  phone VARCHAR(20) NOT NULL,
  username VARCHAR(50) NOT NULL,
  email VARCHAR(100) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uq_staff_username UNIQUE (username),
  CONSTRAINT uq_staff_email UNIQUE (email)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS donations (
  donation_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  donor_id INT UNSIGNED NOT NULL,
  staff_id INT UNSIGNED NULL,
  quantity_ml INT UNSIGNED NOT NULL,
  donation_date DATE NOT NULL,
  hemoglobin DECIMAL(4,1) NOT NULL,
  screening_status ENUM('Pending','Passed','Failed') NOT NULL DEFAULT 'Pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_donation_donor FOREIGN KEY (donor_id) REFERENCES donors(donor_id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_donation_staff FOREIGN KEY (staff_id) REFERENCES staff(staff_id) ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT chk_donation_quantity CHECK (quantity_ml BETWEEN 100 AND 1000),
  CONSTRAINT chk_hemoglobin CHECK (hemoglobin BETWEEN 5 AND 20),
  INDEX idx_donation_date (donation_date),
  INDEX idx_donation_donor (donor_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS blood_units (
  unit_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  donation_id INT UNSIGNED NULL,
  blood_group ENUM('A+','A-','B+','B-','AB+','AB-','O+','O-') NOT NULL,
  component ENUM('Whole Blood','Red Cells','Plasma','Platelets','Cryoprecipitate') NOT NULL,
  collection_date DATE NOT NULL,
  expiry_date DATE NOT NULL,
  status ENUM('Available','Reserved','Issued','Expired','Quarantined') NOT NULL DEFAULT 'Quarantined',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_unit_donation FOREIGN KEY (donation_id) REFERENCES donations(donation_id) ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT chk_unit_dates CHECK (expiry_date >= collection_date),
  INDEX idx_unit_group_status (blood_group,status),
  INDEX idx_unit_expiry (expiry_date)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS hospitals (
  hospital_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  address VARCHAR(255) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  email VARCHAR(100) NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uq_hospital_name UNIQUE (name),
  CONSTRAINT uq_hospital_phone UNIQUE (phone)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS patients (
  patient_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  age TINYINT UNSIGNED NOT NULL,
  gender ENUM('Male','Female','Other') NOT NULL,
  blood_group ENUM('A+','A-','B+','B-','AB+','AB-','O+','O-') NOT NULL,
  phone VARCHAR(20) NOT NULL,
  address VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT chk_patient_age CHECK (age BETWEEN 1 AND 120),
  INDEX idx_patient_name (name),
  INDEX idx_patient_blood_group (blood_group)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS blood_requests (
  request_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  hospital_id INT UNSIGNED NOT NULL,
  patient_id INT UNSIGNED NOT NULL,
  blood_group ENUM('A+','A-','B+','B-','AB+','AB-','O+','O-') NOT NULL,
  units_required TINYINT UNSIGNED NOT NULL,
  urgency ENUM('Low','Normal','High','Emergency') NOT NULL DEFAULT 'Normal',
  request_date DATE NOT NULL,
  status ENUM('Pending','Approved','Rejected','Partially Fulfilled','Fulfilled','Cancelled') NOT NULL DEFAULT 'Pending',
  approved_by INT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_request_hospital FOREIGN KEY (hospital_id) REFERENCES hospitals(hospital_id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_request_patient FOREIGN KEY (patient_id) REFERENCES patients(patient_id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_request_approver FOREIGN KEY (approved_by) REFERENCES staff(staff_id) ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT chk_request_units CHECK (units_required BETWEEN 1 AND 100),
  INDEX idx_request_status (status),
  INDEX idx_request_date (request_date)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS blood_issues (
  issue_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  request_id INT UNSIGNED NOT NULL,
  approved_by INT UNSIGNED NOT NULL,
  issue_date DATE NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_issue_request FOREIGN KEY (request_id) REFERENCES blood_requests(request_id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_issue_staff FOREIGN KEY (approved_by) REFERENCES staff(staff_id) ON UPDATE CASCADE ON DELETE RESTRICT,
  INDEX idx_issue_date (issue_date)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS blood_issue_units (
  issue_id INT UNSIGNED NOT NULL,
  unit_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (issue_id, unit_id),
  CONSTRAINT fk_issue_unit_issue FOREIGN KEY (issue_id) REFERENCES blood_issues(issue_id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_issue_unit_unit FOREIGN KEY (unit_id) REFERENCES blood_units(unit_id) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS audit_logs (
  audit_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  staff_id INT UNSIGNED NULL,
  entity_type VARCHAR(50) NOT NULL,
  entity_id INT UNSIGNED NOT NULL,
  action ENUM('INSERT','UPDATE','DELETE','ISSUE','APPROVE','REJECT','SCREEN') NOT NULL,
  old_value JSON NULL,
  new_value JSON NULL,
  ip_address VARCHAR(45) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_audit_staff FOREIGN KEY (staff_id) REFERENCES staff(staff_id) ON UPDATE CASCADE ON DELETE SET NULL,
  INDEX idx_audit_entity (entity_type, entity_id),
  INDEX idx_audit_created (created_at)
) ENGINE=InnoDB;
