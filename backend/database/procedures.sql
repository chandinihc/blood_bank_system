USE bloodlink;

DELIMITER //
DROP PROCEDURE IF EXISTS sp_register_donation //
CREATE PROCEDURE sp_register_donation(
  IN p_donor_id INT, IN p_staff_id INT, IN p_quantity_ml INT,
  IN p_donation_date DATE, IN p_hemoglobin DECIMAL(4,1),
  OUT p_donation_id INT
)
BEGIN
  START TRANSACTION;
  INSERT INTO donations(donor_id,staff_id,quantity_ml,donation_date,hemoglobin,screening_status)
  VALUES(p_donor_id,p_staff_id,p_quantity_ml,p_donation_date,p_hemoglobin,'Pending');
  SET p_donation_id=LAST_INSERT_ID();
  COMMIT;
END //

DROP PROCEDURE IF EXISTS sp_get_blood_availability //
CREATE PROCEDURE sp_get_blood_availability(IN p_blood_group VARCHAR(3))
BEGIN
  SELECT * FROM v_available_inventory
  WHERE blood_group=p_blood_group;
END //

DROP PROCEDURE IF EXISTS sp_request_summary //
CREATE PROCEDURE sp_request_summary(IN p_request_id INT)
BEGIN
  SELECT * FROM v_request_summary WHERE request_id=p_request_id;
END //

DROP PROCEDURE IF EXISTS sp_process_blood_issue //
CREATE PROCEDURE sp_process_blood_issue(
  IN p_request_id INT, IN p_staff_id INT, IN p_issue_date DATE,
  IN p_unit_ids TEXT, OUT p_issue_id INT
)
BEGIN
  DECLARE v_required INT;
  DECLARE v_already_issued INT;
  DECLARE v_request_status VARCHAR(20);
  DECLARE v_blood_group VARCHAR(3);
  DECLARE v_valid_units INT;
  DECLARE v_unit_count INT;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN ROLLBACK; RESIGNAL; END;
  START TRANSACTION;
  SELECT units_required,status,blood_group
  INTO v_required,v_request_status,v_blood_group
  FROM blood_requests
  WHERE request_id=p_request_id
  FOR UPDATE;
  IF v_required IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Request not found';
  END IF;
  IF v_request_status NOT IN ('Approved','Partially Fulfilled') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Request cannot be fulfilled';
  END IF;

  SELECT COUNT(*)
  INTO v_unit_count
  FROM JSON_TABLE(CAST(p_unit_ids AS JSON),'$[*]' COLUMNS(unit_id INT UNSIGNED PATH '$')) jt;
  IF v_unit_count=0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='At least one unit is required';
  END IF;

  SELECT COUNT(*)
  INTO v_already_issued
  FROM blood_issue_units biu
  JOIN blood_issues bi ON bi.issue_id=biu.issue_id
  WHERE bi.request_id=p_request_id;
  IF v_already_issued+v_unit_count>v_required THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Issue quantity exceeds requested units';
  END IF;

  SELECT COUNT(*)
  INTO v_valid_units
  FROM blood_units bu
  JOIN JSON_TABLE(CAST(p_unit_ids AS JSON),'$[*]' COLUMNS(unit_id INT UNSIGNED PATH '$')) jt
    ON jt.unit_id=bu.unit_id
  WHERE bu.status='Available'
    AND bu.expiry_date>=p_issue_date
    AND bu.blood_group=v_blood_group
  ;
  IF v_valid_units<>v_unit_count THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='One or more units are unavailable, expired, missing or incompatible';
  END IF;

  INSERT INTO blood_issues(request_id,approved_by,issue_date)
  VALUES(p_request_id,p_staff_id,p_issue_date);
  SET p_issue_id=LAST_INSERT_ID();

  INSERT INTO blood_issue_units(issue_id,unit_id)
  SELECT p_issue_id,jt.unit_id
  FROM JSON_TABLE(CAST(p_unit_ids AS JSON),'$[*]' COLUMNS(unit_id INT UNSIGNED PATH '$')) jt;

  UPDATE blood_requests
  SET status=IF(v_already_issued+v_unit_count>=v_required,'Fulfilled','Partially Fulfilled'),
      approved_by=p_staff_id
  WHERE request_id=p_request_id;

  COMMIT;
END //
DELIMITER ;
