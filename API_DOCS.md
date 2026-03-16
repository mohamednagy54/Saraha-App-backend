# Saraha App API Documentation

This document contains a detailed list of all API endpoints available in the Saraha App project, including parameters, authentication requirements, and descriptions.

The base URL for all endpoints is `http://localhost:<PORT>` (Default: `http://localhost:3000`).

---

## 1. Auth Module (`/auth`)

These endpoints handle user authentication, registration, verification, and token management.

### a. Sign Up

- **Endpoint:** `POST /auth/signup`
- **Description:** Registers a new user and sends a 6-digit OTP configuration code to their email.
- **Headers:** `Content-Type: application/json`
- **Body:**
  ```json
  {
    "name": "John Doe", // Required, 3-50 characters
    "email": "user@example.com", // Required, valid email
    "password": "password123", // Required, min 6 characters
    "phone": "+20123456789", // Required
    "age": 25 // Optional, between 18 and 60
  }
  ```
- **Response:** `201 Created`

### b. Login

- **Endpoint:** `POST /auth/login`
- **Description:** Authenticates a verified user and returns access and refresh tokens.
- **Headers:** `Content-Type: application/json`
- **Body:**
  ```json
  {
    "email": "user@example.com", // Required
    "password": "password123" // Required
  }
  ```
- **Response:** `200 OK` (Returns `accessToken` and `refreshToken` objects)

### c. Refresh Token

- **Endpoint:** `POST /auth/refresh`
- **Description:** Generates a new set of access and refresh tokens using a valid refresh token.
- **Headers:**
  - `refreshtoken`: `<your_refresh_token>` (Required)
- **Response:** `200 OK` (Returns `accessToken` and `refreshToken` objects)

### d. Verify OTP

- **Endpoint:** `POST /auth/verify-otp`
- **Description:** Verifies an email using the 6-digit OTP sent to the user's email. Marks the user as verified.
- **Headers:** `Content-Type: application/json`
- **Body:**
  ```json
  {
    "email": "user@example.com", // Required
    "otp": "123456" // Required, exactly 6 characters
  }
  ```
- **Response:** `200 OK` (Returns `accessToken` and `refreshToken` objects)

### e. Resend OTP

- **Endpoint:** `POST /auth/resend-otp`
- **Description:** Sends a new 6-digit OTP to the user's email (if the previous one expired or was lost) and the user isn't verified yet.
- **Headers:** `Content-Type: application/json`
- **Body:**
  ```json
  {
    "email": "user@example.com" // Required
  }
  ```
- **Response:** `200 OK`

---

## 2. Users Module (`/users`)

These endpoints handle user profile management. They all require an access token.

### a. Get Profile

- **Endpoint:** `GET /users/profile`
- **Description:** Retrieves the profile information for the authenticated user.
- **Headers:**
  - `Authorization: Bearer <accessToken>` (Required)
- **Response:** `200 OK`

### b. Update Profile

- **Endpoint:** `PUT /users/profile`
- **Description:** Updates specific fields in the user's profile.
- **Headers:**
  - `Authorization: Bearer <accessToken>` (Required)
  - `Content-Type: application/json`
- **Body:** (Any of the following fields are optional)
  ```json
  {
    "name": "Jane Doe", // Optional, 3-50 characters
    "phone": "+20123456788", // Optional
    "age": 28 // Optional, between 18 and 60
  }
  ```
- **Response:** `200 OK`

### c. Upload Profile Image

- **Endpoint:** `PUT /users/profile/image`
- **Description:** Uploads or updates the user profile image using Multer.
- **Headers:**
  - `Authorization: Bearer <accessToken>` (Required)
  - `Content-Type: multipart/form-data`
- **FormData Parameters:**
  - `profileImage`: (File, required) The image you want to upload.
- **Response:** `200 OK`

### d. Soft Delete Profile

- **Endpoint:** `DELETE /users/profile`
- **Description:** Soft-deletes the authenticated user's profile by setting `isDeleted` to `true`.
- **Headers:**
  - `Authorization: Bearer <accessToken>` (Required)
- **Response:** `200 OK`

---

## 3. Messages Module (`/messages`)

These endpoints handle the Saraha messaging system, allowing users to send and view messages.

### a. Send Message

- **Endpoint:** `POST /messages/`
- **Description:** Sends a message to a specific user. Supports optional authentication (if auth header is provided, the message will record the `senderId`).
- **Headers:**
  - `Authorization: Bearer <accessToken>` (Optional)
  - `Content-Type: application/json`
- **Body:**
  ```json
  {
    "content": "This is a test message.", // Required, max 500 characters
    "receiverId": "64c5e3f5b0d452140a7a3abc" // Required, valid MongoDB ObjectId (24 hex characters)
  }
  ```
- **Response:** `201 Created`

### b. Get Inbox

- **Endpoint:** `GET /messages/`
- **Description:** Retrieves all messages sent to the authenticated user.
- **Headers:**
  - `Authorization: Bearer <accessToken>` (Required)
- **Response:** `200 OK` (Returns an array of messages)

