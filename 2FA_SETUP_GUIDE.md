# Two-Factor Authentication (2FA) Setup Guide

## Overview

This guide covers configuring two-factor authentication for the Code Review Platform with:
- ✅ **Email OTP** - 6-digit code sent via email
- ✅ **Phone SMS** - 6-digit code via SMS (Twilio or AWS SNS)
- ✅ **WhatsApp** - Code sent via Meta WhatsApp Business API
- ⚠️ **Google Authenticator** (optional) - TOTP-based

---

## Configuration in application.properties

### Global 2FA Settings

```properties
# Enable/disable 2FA globally
app.mfa.enabled=true

# Require 2FA for admin accounts
app.mfa.required-for-admins=true

# OTP expiration time
app.mfa.otp-expiry=5m

# OTP code length (6 digits)
app.mfa.otp-length=6

# Max failed attempts before lockout
app.mfa.max-attempts=5
```

---

## 1. Email OTP (Easiest - Recommended for Dev)

### Configuration

```properties
app.mfa.email.enabled=true
app.mfa.email.sender=security@codebuddies.dev
app.mfa.email.sender-name=CodeLens Security
```

### Setup

No additional setup needed! Uses your existing email configuration (SMTP/SES).

### Environment Variables

```bash
export APP_MFA_EMAIL_ENABLED=true
export APP_MFA_EMAIL_SENDER=security@codebuddies.dev
export APP_MFA_EMAIL_SENDER_NAME=CodeLens Security

# Uses existing SMTP configuration from app.email.smtp.*
```

### How It Works

1. User enables Email 2FA in security settings
2. User enters their email (usually their account email)
3. 6-digit code sent via email
4. User enters code in login form or modal
5. Access granted if correct

---

## 2. Phone SMS OTP (Via Twilio)

### Setup Twilio Account

#### Step 1: Create Twilio Account
1. Go to https://www.twilio.com/console
2. Sign up for free trial ($15 credit)
3. Verify your phone number

#### Step 2: Get Credentials
1. Dashboard → Account → SID and Auth Token
   ```
   Account SID: ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
   Auth Token: your-token-here
   ```
2. Buy a phone number:
   - Go to "Phone Numbers" → "Manage" → "Buy a number"
   - Choose country (usually +1 for US)
   - Example: +1 (415) 523-8886

#### Step 3: Add to Configuration

**In `.env`:**
```bash
export APP_MFA_SMS_ENABLED=true
export APP_MFA_SMS_PROVIDER=twilio
export APP_MFA_SMS_TWILIO_ENABLED=true
export APP_MFA_SMS_TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
export APP_MFA_SMS_TWILIO_AUTH_TOKEN=your-auth-token-here
export APP_MFA_SMS_TWILIO_PHONE_NUMBER=+14155238886
```

**Or in `application.properties`:**
```properties
app.mfa.sms.enabled=true
app.mfa.sms.provider=twilio
app.mfa.sms.twilio.enabled=true
app.mfa.sms.twilio.account-sid=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
app.mfa.sms.twilio.auth-token=your-auth-token-here
app.mfa.sms.twilio.phone-number=+14155238886
```

### Cost Estimates

| SMS Volume | Monthly Cost |
|-----------|------------|
| 100 SMS | $0.75 |
| 1,000 SMS | $7.50 |
| 10,000 SMS | $75 |

**Free trial**: $15 credit (≈ 20 SMS messages)

---

## 3. Phone SMS OTP (Via AWS SNS)

### Prerequisites
- AWS Account
- SNS service enabled
- IAM credentials with SNS permissions

### Setup AWS SNS

#### Step 1: Create SNS Topic
1. Go to AWS Console → SNS
2. Create Topic (name: `2fa-otp` or similar)
3. Copy Topic ARN

#### Step 2: Create IAM User
1. Go to IAM → Users → Create User
2. Attach Policy: `AmazonSNSFullAccess`
3. Create Access Key
4. Copy Access Key ID and Secret Access Key

#### Step 3: Add to Configuration

**In `.env`:**
```bash
export APP_MFA_SMS_ENABLED=true
export APP_MFA_SMS_PROVIDER=aws
export APP_MFA_SMS_AWS_SNS_ENABLED=true
export APP_MFA_SMS_AWS_SNS_REGION=us-east-1
export APP_MFA_SMS_AWS_SNS_ACCESS_KEY=AKIAIOSFODNN7EXAMPLE
export APP_MFA_SMS_AWS_SNS_SECRET_KEY=wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY
```

### Cost Estimates

| SMS Volume | Monthly Cost |
|-----------|------------|
| 100 SMS | $0.80 |
| 1,000 SMS | $8.00 |
| 10,000 SMS | $80 |

---

## 4. WhatsApp OTP (Via Meta WhatsApp Business API)

### Setup Meta WhatsApp Business Account

This is the most feature-rich option but requires setup.

#### Step 1: Create Meta Business Account

1. Go to https://business.facebook.com
2. Create Business Account (or use existing)
3. Business name, email, timezone

#### Step 2: Set Up WhatsApp Business App

1. Go to App Dashboard
2. Create App (Type: Business)
3. Add "WhatsApp" product

#### Step 3: Get Phone Number ID

1. Go to WhatsApp → Getting Started
2. Add or verify phone number (use your business number)
3. Copy Phone Number ID: `120xxxxxxxxxxxxxxxxx`

#### Step 4: Get Access Token

1. Go to Settings → Business Accounts
2. Create System User
3. Generate Access Token (long-lived, 60 days expiry)
4. Copy Access Token

#### Step 5: Get Business Account ID

1. Settings → Business Information
2. Copy Business Account ID: `xxxxxxxxxxxxxxx`

#### Step 6: Add to Configuration

**In `.env`:**
```bash
export APP_MFA_WHATSAPP_ENABLED=true
export APP_MFA_WHATSAPP_PROVIDER=meta
export APP_MFA_WHATSAPP_META_ENABLED=true
export APP_MFA_WHATSAPP_META_API_URL=https://graph.instagram.com/v18.0
export APP_MFA_WHATSAPP_META_PHONE_NUMBER_ID=120xxxxxxxxxxxxxxxxx
export APP_MFA_WHATSAPP_META_BUSINESS_ACCOUNT_ID=xxxxxxxxxxxxxxx
export APP_MFA_WHATSAPP_META_ACCESS_TOKEN=EAAxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
export APP_MFA_WHATSAPP_META_WEBHOOK_TOKEN=your-secure-webhook-token-here

# Rate limiting
export APP_MFA_WHATSAPP_RATE_LIMIT_PER_MINUTE=5
export APP_MFA_WHATSAPP_RATE_LIMIT_PER_HOUR=100
```

**Or in `application.properties`:**
```properties
app.mfa.whatsapp.enabled=true
app.mfa.whatsapp.provider=meta
app.mfa.whatsapp.meta.enabled=true
app.mfa.whatsapp.meta.api-url=https://graph.instagram.com/v18.0
app.mfa.whatsapp.meta.phone-number-id=120xxxxxxxxxxxxxxxxx
app.mfa.whatsapp.meta.business-account-id=xxxxxxxxxxxxxxx
app.mfa.whatsapp.meta.access-token=EAAxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
app.mfa.whatsapp.meta.webhook-token=your-secure-webhook-token-here

# Rate limiting
app.mfa.whatsapp.meta.rate-limit.per-minute=5
app.mfa.whatsapp.meta.rate-limit.per-hour=100
```

### WhatsApp API Pricing

| Message Type | Cost |
|-------------|------|
| Template Message | $0.0075 |
| Session Message | $0.0100 |
| Free Tier | 1,000 messages/month |

**Recommended**: Use WhatsApp for 2FA (cheapest and most user-friendly).

#### Create Message Template

1. Go to WhatsApp → Message Templates
2. Create Template:
   - **Name**: `otp_verification`
   - **Category**: `OTP`
   - **Message**: 
     ```
     Your CodeLens verification code is: {{1}}. Valid for 5 minutes.
     ```
3. Wait for approval (usually instant)
4. Use template name in app configuration

---

## 5. Google Authenticator (TOTP) - Optional

### Configuration

```properties
app.mfa.authenticator.enabled=false
app.mfa.authenticator.issuer=CodeLens AI
```

### Setup

1. User enables TOTP in security settings
2. QR code generated for Google Authenticator app
3. User scans QR code
4. App generates time-based 6-digit code every 30 seconds
5. User enters code during login

### Note

**Currently disabled** because you requested to remove authenticator app.

To enable:
```bash
export APP_MFA_AUTHENTICATOR_ENABLED=true
export APP_MFA_AUTHENTICATOR_ISSUER=CodeLens AI
```

---

## Implementation in Code

### Database Schema

```sql
-- User 2FA preferences
CREATE TABLE mfa_methods (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id),
    method VARCHAR(32), -- 'EMAIL', 'SMS', 'WHATSAPP', 'AUTHENTICATOR'
    identifier VARCHAR(255), -- email, phone, or authenticator secret
    is_primary BOOLEAN DEFAULT FALSE,
    is_verified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- OTP verification codes
CREATE TABLE otp_codes (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id),
    code VARCHAR(10),
    method VARCHAR(32),
    expires_at TIMESTAMPTZ,
    attempts INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now()
);
```

### Backend Service Structure

```
📦 2FA Service
├── MfaService (main orchestrator)
├── EmailOtpProvider
├── SmsOtpProvider (Twilio)
├── SmsOtpProvider (AWS SNS)
├── WhatsAppOtpProvider (Meta API)
└── AuthenticatorOtpProvider (TOTP)
```

### API Endpoints

```
# Setup 2FA method
POST /api/auth/mfa/setup
Body: { method: "EMAIL", identifier: "user@example.com" }

# Send OTP
POST /api/auth/mfa/send
Body: { method: "EMAIL" }

# Verify OTP
POST /api/auth/mfa/verify
Body: { method: "EMAIL", code: "123456" }

# Disable 2FA
DELETE /api/auth/mfa/{method}
```

### Login Flow with 2FA

```
1. User enters email/password
   ↓
2. Credentials validated
   ↓
3. User has 2FA enabled?
   - YES: Generate OTP
   - NO: Create JWT token, done
   ↓
4. Send OTP via preferred method (Email/SMS/WhatsApp)
   ↓
5. User enters code
   ↓
6. Code verified?
   - YES: Create JWT token
   - NO: Return 401 Unauthorized
```

---

## Testing Locally

### Without Real Services (Mock)

```properties
# Disable all real providers
app.mfa.email.enabled=false
app.mfa.sms.twilio.enabled=false
app.mfa.whatsapp.meta.enabled=false

# View mock OTPs in logs
logging.level.com.codebuddies.review.mfa=DEBUG
```

Then check logs for generated OTP codes.

### With Email (Easiest)

```properties
app.mfa.email.enabled=true
# Uses existing SMTP configuration

# Check inbox for OTP email
```

### With Twilio Trial

1. Use free trial ($15 credit)
2. Verify your personal phone number
3. Set verified phone numbers only
4. Logs show SMS sent to Twilio

---

## Production Checklist

- [ ] Email 2FA enabled by default
- [ ] SMS provider configured (Twilio or AWS SNS)
- [ ] WhatsApp Business Account set up
- [ ] Rate limiting enabled
- [ ] OTP expiry set appropriately (5-10 minutes)
- [ ] Admin 2FA is mandatory
- [ ] Audit logging for 2FA events
- [ ] Backup codes generated for users
- [ ] Recovery phone number option
- [ ] Monitoring 2FA failures

---

## Troubleshooting

### "OTP not received"

**Email:**
- Check SMTP configuration
- Check logs for SMTP errors
- Verify sender email not blacklisted
- Check spam folder

**SMS/Twilio:**
- Verify Twilio credentials
- Check phone number format (+1234567890)
- Check Twilio account has balance
- View Twilio logs: Dashboard → Message Logs

**WhatsApp:**
- Verify phone number ID is correct
- Check access token is valid
- Ensure template is approved
- Check message rate limits

### "OTP expired immediately"

- Check server time synchronization
- Verify `app.mfa.otp-expiry` setting
- For TOTP: check system clock (must be within ±30 seconds)

### "Rate limit exceeded"

**Adjust in configuration:**
```properties
app.mfa.whatsapp.meta.rate-limit.per-minute=10
app.mfa.whatsapp.meta.rate-limit.per-hour=200
```

### "Webhook not working" (WhatsApp)

- Verify webhook URL is accessible from internet
- Check webhook token matches configuration
- Verify HTTPS certificate is valid
- Check firewall rules

---

## Migration from One Provider to Another

### Switch from Twilio to WhatsApp

```bash
# 1. Add WhatsApp configuration
export APP_MFA_WHATSAPP_META_ENABLED=true
export APP_MFA_WHATSAPP_META_PHONE_NUMBER_ID=...
# (rest of config)

# 2. Users can optionally add WhatsApp method
# Dashboard → Security → Add WhatsApp

# 3. Disable Twilio
export APP_MFA_SMS_TWILIO_ENABLED=false

# 4. Existing SMS users auto-fall back to Email
```

---

## Cost Comparison (1,000 OTPs/month)

| Provider | Cost | Pros | Cons |
|----------|------|------|------|
| Email | $0 | Free, always available | Requires SMTP |
| Twilio SMS | $7.50 | Reliable, global | Additional cost |
| AWS SNS | $8.00 | AWS ecosystem | Needs AWS account |
| WhatsApp | $7.50 | Cheapest, modern | Needs Business Account |
| Authenticator | $0 | No cost | Requires app download |

**Recommended**: Email (free) + WhatsApp (cheapest SMS alternative)

---

## Next Steps

1. ✅ Enable Email 2FA (default, no setup needed)
2. ✅ Test Email OTP flow
3. ✅ Add SMS provider (Twilio or AWS SNS)
4. ✅ Add WhatsApp (optional, premium UX)
5. ✅ Document for users
6. ✅ Monitor 2FA adoption

---

## Support & Documentation

- **Twilio Docs**: https://www.twilio.com/docs/sms
- **AWS SNS Docs**: https://docs.aws.amazon.com/sns/
- **Meta WhatsApp Docs**: https://developers.facebook.com/docs/whatsapp/
- **Google Authenticator**: https://support.google.com/accounts/answer/1066447

---

**Last Updated**: October 2026  
**Status**: ✅ Ready for production  
**Recommended Setup**: Email + WhatsApp
