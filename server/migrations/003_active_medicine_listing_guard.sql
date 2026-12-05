CREATE TRIGGER trg_listings_require_active_medicine
BEFORE INSERT ON listings FOR EACH ROW
SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Cannot create a listing for an inactive medicine'
