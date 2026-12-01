CREATE TABLE email_registration_otp (
    email          VARCHAR(254) PRIMARY KEY,
    phone          VARCHAR(20) NOT NULL,
    password_hash  VARCHAR(255) NOT NULL,
    full_name      VARCHAR(120) NOT NULL,
    otp_hash       VARCHAR(64) NOT NULL,
    expires_at     TIMESTAMPTZ NOT NULL,
    attempts       INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),
    sent_at        TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX ix_email_registration_otp_expires ON email_registration_otp (expires_at);
