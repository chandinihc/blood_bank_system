USE bloodlink;

DELIMITER //
DROP TRIGGER IF EXISTS trg_issue_unit_before_insert //
CREATE TRIGGER trg_issue_unit_before_insert
BEFORE INSERT ON blood_issue_units
FOR EACH ROW
BEGIN
  DECLARE unit_status VARCHAR(20);
  DECLARE unit_expiry DATE;
  SELECT status, expiry_date INTO unit_status, unit_expiry
  FROM blood_units WHERE unit_id=NEW.unit_id FOR UPDATE;
  IF unit_status IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Blood unit not found';
  END IF;
  IF unit_status <> 'Available' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Blood unit is not available';
  END IF;
  IF unit_expiry < CURRENT_DATE THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Blood unit is expired';
  END IF;
END //

DROP TRIGGER IF EXISTS trg_blood_unit_before_insert //
CREATE TRIGGER trg_blood_unit_before_insert
BEFORE INSERT ON blood_units
FOR EACH ROW
BEGIN
  IF NEW.expiry_date < NEW.collection_date THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Expiry date cannot precede collection date';
  END IF;
  IF NEW.expiry_date < CURRENT_DATE AND NEW.status='Available' THEN
    SET NEW.status='Expired';
  END IF;
END //

DROP TRIGGER IF EXISTS trg_blood_unit_before_update //
CREATE TRIGGER trg_blood_unit_before_update
BEFORE UPDATE ON blood_units
FOR EACH ROW
BEGIN
  IF NEW.expiry_date < NEW.collection_date THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Expiry date cannot precede collection date';
  END IF;
  IF NEW.expiry_date < CURRENT_DATE AND NEW.status='Available' THEN
    SET NEW.status='Expired';
  END IF;
END //

DROP TRIGGER IF EXISTS trg_donor_before_insert //
CREATE TRIGGER trg_donor_before_insert
BEFORE INSERT ON donors
FOR EACH ROW
BEGIN
  IF NEW.dob > CURRENT_DATE THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Donor date of birth cannot be in the future';
  END IF;
END //

DROP TRIGGER IF EXISTS trg_donor_before_update //
CREATE TRIGGER trg_donor_before_update
BEFORE UPDATE ON donors
FOR EACH ROW
BEGIN
  IF NEW.dob > CURRENT_DATE THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Donor date of birth cannot be in the future';
  END IF;
END //

DROP TRIGGER IF EXISTS trg_donation_after_insert //
CREATE TRIGGER trg_donation_after_insert
AFTER INSERT ON donations
FOR EACH ROW
BEGIN
  UPDATE donors
  SET last_donation_date=NEW.donation_date
  WHERE donor_id=NEW.donor_id
    AND (last_donation_date IS NULL OR NEW.donation_date > last_donation_date);
END //

DROP TRIGGER IF EXISTS trg_issue_unit_after_insert //
CREATE TRIGGER trg_issue_unit_after_insert
AFTER INSERT ON blood_issue_units
FOR EACH ROW
BEGIN
  UPDATE blood_units SET status='Issued' WHERE unit_id=NEW.unit_id;
END //
DELIMITER ;
