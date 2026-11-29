# Quick Checklist: What I traced

- `booking-security.ts`: clientIpHash, parseIpv4, parseIpv6Prefix, sourceAddressKey, beginBookingAttempt, finishBookingAttempt, cleanupOldRows, recordRateLimitStrike, activeRestriction, activeSourceRestriction, bookingRisk, issueBookingChallenge, consumeBookingChallenge
- `verification.ts`: createEmailVerification, lastEmailVerificationRequest, verifyEmailToken, isEmailVerified, EMAIL_VERIFICATION_TTL_SECONDS, EMAIL_VERIFICATION_RESEND_SECONDS
- `credentials.ts` routes: /auth/verify/request, /auth/verify, /auth/logout, /auth/password/forgot, /auth/password/reset; password-reset token create/consume
- `email.ts`: sendEmailVerification, sendPasswordResetEmail, EmailResult, smtp2go send path, HTML/Text bodies, link rendering
- `patient.ts` routes: requireVerifiedPatient, GET /booking/challenge, POST /appointments body parsing, honeypot, Idempotency-Key, SERVER_OWNED_FIELDS, requestHash, token_manipulation_attempt, verification_failed
- `auth.ts`: resolveSession, devUserForSub, devAuthConfigured, devAuthEnabled, DEV_USERS, credential/demo session cookies, isTrustedOrigin, isCanonicalSameOrigin, isDevSameOrigin
- `VerifyEmailPage.tsx`: useSearchParams, params.get('token'), useEffect verify + refresh
- `ResetPasswordPage.tsx`: useSearchParams, params.get('token'), submit
- `SignInPage.tsx`: useSearchParams, roleFromParam, navigation
- `api.ts`: verifyEmail, forgotPassword, forgotPassword schema, devResetUrl
- `validation.ts`: emailVerificationSchema, forgotPasswordSchema, resetPasswordSchema
- `http.ts`: isSecureUrl
- `auth-tokens.ts`: newSessionToken, hashSessionToken, SESSION_TTL_SECONDS
- `schema.ts`: emailVerificationTokens, bookingChallenges, bookingRestrictions, sourceRestrictions, securityEvents, bookingAttempts, bookingIdempotency, passwordResetTokens, users, authCredentials, authSessions, specialties, appointments, queueNotifications, consultations, prescriptions, ratings, doctorProfiles, doctorAvailability, hospitalDoctorSpecialties, specialties, hospitals
- `ddl.generated.ts`: DDL for email_verification_tokens, booking_challenges, booking_attempts, booking_idempotency, booking_restrictions, source_restrictions, security_events, password_reset_tokens, users, auth_credentials, auth_sessions, specialties, appointments, queue_notifications, consultations, prescription_items, doctor_ratings, doctor_profiles, doctor_availability, hospital_doctor_specialties
- `index.html`: Google Fonts preload links
- `capacity-test.ts`: source path, sharedSource, farm challenges, source rejection expectations
