-- PT avatars are compressed data URLs saved through the authenticated profile API.
ALTER TABLE pt_profile
    ALTER COLUMN avatar TYPE TEXT;
