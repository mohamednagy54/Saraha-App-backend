# Saraha App API Documentation

This document contains a detailed list of all API endpoints available in the Saraha App project, including parameters, authentication requirements, and descriptions.

The base URL for all endpoints is `http://localhost:<PORT>` (Default: `http://localhost:3000`).

---

## 1. Auth Module (`/auth`)

These endpoints handle user authentication, registration, verification, and token management.

### a. Sign Up

- **Endpoint:** `POST /auth/signup`
- **Description:** Registers a new user and sends a 6-digit OTP to their email. The account will be automatically deleted if not verified within 24 hours.
- **Headers:** `Content-Type: application/json`
- **Body:**
  ```json
  {
    "name": "John Doe",        // Required, 3-50 characters
    "email": "user@example.com", // Required, valid email
    "password": "password123", // Required, min 6 characters
    "phone": "+20123456789",   // Required
    "age": 25                  // Optional, between 18 and 60
  }
  ```
- **Response:** `201 Created`

---

### b. Login

- **Endpoint:** `POST /auth/login`
- **Description:** Authenticates a verified user and returns tokens. If 5 consecutive failed attempts occur, the account is locked for 5 minutes. If 2FA is enabled, an OTP is sent to email instead of returning tokens directly.
- **Headers:** `Content-Type: application/json`
- **Body:**
  ```json
  {
    "email": "user@example.com", // Required
    "password": "password123"    // Required
  }
  ```
- **Response:**
  - `200 OK` — 2FA disabled: returns `accessToken` and `refreshToken`
  - `200 OK` — 2FA enabled: returns `{ require2FA: true, message: "OTP sent to email" }` (no tokens)
  - `423 Locked` — Account temporarily banned: `{ message: "Account banned. Try again in X minutes" }`

---

### c. Refresh Token

- **Endpoint:** `POST /auth/refresh`
- **Description:** Generates a new set of access and refresh tokens using a valid refresh token.
- **Headers:**
  - `refreshtoken`: `<your_refresh_token>` (Required)
- **Response:** `200 OK` (Returns `accessToken` and `refreshToken` objects)

---

### d. Verify OTP

- **Endpoint:** `POST /auth/verify-otp`
- **Description:** Verifies an email using the 6-digit OTP. Marks the user as verified and cancels the 24-hour auto-delete timer.
- **Headers:** `Content-Type: application/json`
- **Body:**
  ```json
  {
    "email": "user@example.com", // Required
    "otp": "123456"              // Required, exactly 6 digits
  }
  ```
- **Response:** `200 OK` (Returns `accessToken` and `refreshToken` objects)

---

### e. Resend OTP

- **Endpoint:** `POST /auth/resend-otp`
- **Description:** Sends a new 6-digit OTP to the user's email if the previous one expired or was lost.
- **Headers:** `Content-Type: application/json`
- **Body:**
  ```json
  {
    "email": "user@example.com" // Required
  }
  ```
- **Response:** `200 OK`

---

### f. Forgot Password

- **Endpoint:** `POST /auth/forgot-password`
- **Description:** Sends a 6-digit OTP to the provided email to initiate a password reset. Always returns success regardless of whether the email exists (security measure). OTP expires after 5 minutes.
- **Headers:** `Content-Type: application/json`
- **Body:**
  ```json
  {
    "email": "user@example.com" // Required
  }
  ```
- **Response:** `200 OK` — `{ message: "If this email exists, a reset OTP has been sent" }`

---

### g. Reset Password

- **Endpoint:** `POST /auth/reset-password`
- **Description:** Verifies the OTP sent to the user's email and sets a new password.
- **Headers:** `Content-Type: application/json`
- **Body:**
  ```json
  {
    "email": "user@example.com",     // Required
    "otp": "123456",                 // Required, 6-digit OTP from email
    "newPassword": "newpass123",     // Required, min 8 characters
    "confirmNewPassword": "newpass123" // Required, must match newPassword
  }
  ```
- **Response:** `200 OK` — `{ message: "Password reset successfully" }`
- **Errors:** `400` if OTP is invalid/expired; `400` if passwords don't match

---

### h. Update Password

- **Endpoint:** `PUT /auth/password`
- **Description:** Allows an authenticated user to change their password. All existing tokens are invalidated after a successful password change.
- **Headers:**
  - `Authorization: Bearer <accessToken>` (Required)
  - `Content-Type: application/json`
- **Body:**
  ```json
  {
    "currentPassword": "oldpass123",     // Required
    "newPassword": "newpass456",         // Required, min 8 characters
    "confirmNewPassword": "newpass456"   // Required, must match newPassword
  }
  ```
- **Response:** `200 OK` — `{ message: "Password updated successfully" }`
- **Errors:** `400` if current password is wrong; `400` if new password matches current; `400` if confirm doesn't match

---

### i. Enable 2FA — Step 1: Request OTP

- **Endpoint:** `POST /auth/2fa/enable`
- **Description:** Sends a 6-digit OTP to the authenticated user's email to begin 2FA setup.
- **Headers:**
  - `Authorization: Bearer <accessToken>` (Required)
- **Response:** `200 OK` — `{ message: "OTP sent to email" }`

---

### j. Enable 2FA — Step 2: Verify OTP

- **Endpoint:** `POST /auth/2fa/verify-enable`
- **Description:** Verifies the OTP and activates 2FA on the account.
- **Headers:**
  - `Authorization: Bearer <accessToken>` (Required)
  - `Content-Type: application/json`
- **Body:**
  ```json
  {
    "otp": "123456" // Required, 6-digit OTP from email
  }
  ```
- **Response:** `200 OK` — `{ message: "2FA enabled successfully" }`
- **Errors:** `400` if OTP is invalid or expired

---

### k. Disable 2FA

- **Endpoint:** `POST /auth/2fa/disable`
- **Description:** Deactivates 2-step verification on the authenticated user's account.
- **Headers:**
  - `Authorization: Bearer <accessToken>` (Required)
- **Response:** `200 OK` — `{ message: "2FA disabled successfully" }`

---

### l. 2FA Login Verify

- **Endpoint:** `POST /auth/2fa/login-verify`
- **Description:** Second step of the 2FA login flow. Verifies the OTP sent during login and returns access/refresh tokens.
- **Headers:** `Content-Type: application/json`
- **Body:**
  ```json
  {
    "email": "user@example.com", // Required
    "otp": "123456"              // Required, 6-digit OTP from email
  }
  ```
- **Response:** `200 OK` (Returns `accessToken` and `refreshToken` objects)
- **Errors:** `400` if OTP is invalid or expired

---

## 2. Users Module (`/users`)

These endpoints handle user profile management.

### a. Get My Profile

- **Endpoint:** `GET /users/profile`
- **Description:** Retrieves the profile information for the authenticated user.
- **Headers:**
  - `Authorization: Bearer <accessToken>` (Required)
- **Response:** `200 OK`

---

### b. Update Profile

- **Endpoint:** `PUT /users/profile`
- **Description:** Updates specific fields in the user's profile.
- **Headers:**
  - `Authorization: Bearer <accessToken>` (Required)
  - `Content-Type: application/json`
- **Body:** (All fields optional)
  ```json
  {
    "name": "Jane Doe",        // Optional, 3-50 characters
    "phone": "+20123456788",   // Optional
    "age": 28                  // Optional, between 18 and 60
  }
  ```
- **Response:** `200 OK`

---

### c. Upload Profile Image

- **Endpoint:** `PUT /users/profile/image`
- **Description:** Uploads or replaces the user's profile image. The previous profile image is automatically moved to the user's gallery.
- **Headers:**
  - `Authorization: Bearer <accessToken>` (Required)
  - `Content-Type: multipart/form-data`
- **FormData Parameters:**
  - `profileImage`: (File, required) JPEG, PNG, or GIF only. Max 5MB.
- **Response:** `200 OK`

---

### d. Remove Profile Image

- **Endpoint:** `DELETE /users/profile/image`
- **Description:** Deletes the user's current profile image from disk and clears it from the database.
- **Headers:**
  - `Authorization: Bearer <accessToken>` (Required)
- **Response:** `200 OK` — `{ message: "Profile image removed" }`
- **Errors:** `400` if the user has no profile image

---

### e. Upload Cover Images

- **Endpoint:** `PUT /users/profile/cover`
- **Description:** Uploads cover images. The total number of cover images (existing + newly uploaded) must equal exactly 2. If the user already has 1 cover image, upload 1 new file. If 0, upload 2 files. Remove an existing cover before replacing it.
- **Headers:**
  - `Authorization: Bearer <accessToken>` (Required)
  - `Content-Type: multipart/form-data`
- **FormData Parameters:**
  - `coverImages`: (File(s), required) JPEG, PNG, or GIF only. Max 5MB each.
- **Response:** `200 OK`
- **Errors:** `400` if `existingCount + uploadedCount !== 2`

---

### f. View Public Profile

- **Endpoint:** `GET /users/:userId/profile`
- **Description:** Retrieves a user's public profile and increments their visit counter. Self-visits do not increment the counter. The `visitCount` field is only included in the response for admin users.
- **Headers:**
  - `Authorization: Bearer <accessToken>` (Optional)
- **URL Parameters:**
  - `userId`: (string, required) The MongoDB ObjectId of the target user.
- **Response:** `200 OK`
  ```json
  {
    "name": "John Doe",
    "profileImage": "...",
    "coverImages": ["...", "..."],
    "gallery": ["..."],
    "visitCount": 42   // Included only if requester is admin
  }
  ```
- **Errors:** `404` if user not found

---

### g. Soft Delete Profile

- **Endpoint:** `DELETE /users/profile`
- **Description:** Soft-deletes the authenticated user's profile by setting `isDeleted` to `true`.
- **Headers:**
  - `Authorization: Bearer <accessToken>` (Required)
- **Response:** `200 OK`

---

## 3. Messages Module (`/messages`)

These endpoints handle the Saraha messaging system.

### a. Send Message

- **Endpoint:** `POST /messages/`
- **Description:** Sends a message to a specific user. Authentication is optional — if an access token is provided, the message records the `senderId`; otherwise it is anonymous.
- **Headers:**
  - `Authorization: Bearer <accessToken>` (Optional)
  - `Content-Type: application/json`
- **Body:**
  ```json
  {
    "content": "This is a test message.",          // Required, max 500 characters
    "receiverId": "64c5e3f5b0d452140a7a3abc"       // Required, valid MongoDB ObjectId
  }
  ```
- **Response:** `201 Created`

---

### b. Get Inbox

- **Endpoint:** `GET /messages/`
- **Description:** Retrieves all messages sent to the authenticated user.
- **Headers:**
  - `Authorization: Bearer <accessToken>` (Required)
- **Response:** `200 OK` (Returns an array of messages)
