-- Add signature_base64 to profiles to store the user's digital signature for certificates
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS signature_base64 TEXT;
