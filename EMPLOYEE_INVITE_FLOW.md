# User Invite Flow - Testing Guide

## Overview
The user invite system allows admins to send invite emails to new users (including admins, front desk staff, inventory managers, and customers), who can then set up their accounts by verifying their email and choosing a password.

## Flow Steps

### 1. Admin Sends Invite
- **Endpoint**: `POST /api/employee-invites`
- **Authentication**: Required (ADMIN role only)
- **Request Body**:
  ```json
  {
    "email": "user@example.com",
    "role": "FRONT_DESK",
    "name": "John Doe"
  }
  ```
  - `email` (required): User's email address
  - `role` (optional): One of `ADMIN`, `FRONT_DESK`, `INVENTORY`, `CUSTOMER`. Defaults to `FRONT_DESK`
  - `name` (optional): User's name (can be set during account setup if not provided)
- **Response**:
  ```json
  {
    "message": "Employee invite sent successfully",
    "inviteLink": "http://localhost:3000/auth/employee-setup?token=abc123...",
    "invite": {
      "id": "...",
      "email": "user@example.com",
      "expiresAt": "2026-12-15T..."
    }
  }
  ```
- **Email**: An email is automatically sent to the user with the invite link

### 2. Admin UI
- Navigate to: `/dashboard/admin/users`
- Click "Employee Invites" tab
- Click "Send Invite" button
- Enter employee email
- Click "Send Invite"
- Email is automatically sent to the employee
- Invite link is also shown as backup

### 3. Admin Actions on Invites
Admins can perform the following actions on existing invites:
- **Resend Invite**: Regenerates the token and sends a new email (available for PENDING, EXPIRED, and REVOKED invites)
- **Revoke Invite**: Manually revoke a pending invite (available for PENDING invites)
- **Automatic Expiry**: Pending invites automatically expire after 5 days (handled by scheduled job)

### 3. Employee Accepts Invite
- **Endpoint**: `GET /api/employee-invites/accept?token=xxx`
- **Purpose**: Validate the invite token before showing the setup form
- **Response** (if valid):
  ```json
  {
    "valid": true,
    "email": "employee@example.com",
    "invitedBy": {
      "name": "Admin Name",
      "email": "admin@example.com"
    },### 2. Admin UI (Optional)
- Navigate to: `/dashboard/admin/employee-invites`
- Enter employee email
- Click "Send Invite"
- Copy the invite link
- Share with employee (via email, Slack, etc.)


Add this step in the http://localhost:3000/dashboard/admin/users new tab just like others: all, admin, frontdesk,e tc...



### 2. Admin UI (Optional)
- Navigate to: `/dashboard/admin/employee-invites`
- Enter employee email
- Click "Send Invite"
- Copy the invite link
- Share with employee (via email, Slack, etc.)


Add this step in the http://localhost:3000/dashboard/admin/users new tab just like others: all, admin, frontdesk,e tc...
    "expiresAt": "2026-12-15T..."
  }
  ```

### 4. Employee Sets Up Account
- **Page**: `/auth/employee-setup?token=xxx`
- **Steps**:
  1. Page validates the token automatically
  2. Shows who invited them
  3. Employee enters:
     - Full Name
     - Email (must match invite)
     - Password (min 6 characters)
  4. Submits form

- **Endpoint**: `POST /api/employee-invites/accept`
- **Request Body**:
  ```json
  {
    "token": "abc123...",
    "email": "employee@example.com",
    "password": "securePassword123",
    "name": "John Doe"
  }
  ```
- **Response**:
  ```json
  {
    "message": "Account created successfully",
    "user": {
      "id": "...",
      "email": "user@example.com",
      "name": "John Doe",
      "role": "FRONT_DESK"
    }
  }
  ```

### 5. User Logs In
- Navigate to: `/auth/login`
- Enter email and password
- After successful login, redirected based on role:
  - `ADMIN` → `/dashboard/admin`
  - `FRONT_DESK` → `/dashboard/front-desk-role`
  - `INVENTORY` → `/dashboard/front-desk-role`
  - `CUSTOMER` → `/dashboard/front-desk-role`

### 6. User Dashboard
- Users are redirected to their role-specific dashboard based on their assigned role
- The invite system works for all user roles including admins

## Database Schema

### EmployeeInvite Model
```prisma
model EmployeeInvite {
  id          String   @id @default(auto()) @map("_id") @db.ObjectId
  email       String   @unique
  token       String   @unique
  invitedBy   String   @db.ObjectId
  invitedByUser User?  @relation("InvitedBy", fields: [invitedBy], references: [id])
  status      InviteStatus @default(PENDING)
  expiresAt   DateTime
  acceptedAt  DateTime?
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}

enum InviteStatus {
  PENDING
  ACCEPTED
  EXPIRED
  REVOKED
}
```

### User Model (Updated)
```prisma
enum Role {
  ADMIN
  FRONT_DESK
  INVENTORY
  CUSTOMER
}
```

## Security Features

1. **Token-based invites**: Each invite has a unique, cryptographically secure token
2. **5-day expiry**: Invites expire after 5 days (automatically revoked by scheduled job)
3. **Email verification**: User must enter the same email that was invited
4. **One-time use**: Once accepted, the invite cannot be used again
5. **Role-based access**: Only admins can send invites
6. **Role validation**: Only valid roles (ADMIN, FRONT_DESK, INVENTORY, CUSTOMER) can be assigned
7. **Password requirements**: Minimum 6 characters
8. **Auth middleware**: Users are redirected to their role-specific dashboard
9. **Manual revocation**: Admins can manually revoke pending invites
10. **Resend capability**: Admins can resend invites with new tokens

## Testing Instructions

### Manual Testing via Browser

1. **Login as Admin**
   - Go to `http://localhost:3000/auth/login`
   - Login with admin credentials

2. **Send Invite**
   - Navigate to `http://localhost:3000/dashboard/admin/users`
   - Click "Employee Invites" tab
   - Click "Send Invite" button
   - Enter test email: `test.user@example.com`
   - Select role (e.g., ADMIN, FRONT_DESK, INVENTORY, or CUSTOMER)
   - Click "Send Invite"
   - Copy the invite link

3. **Accept Invite (Incognito/Private Window)**
   - Open incognito window
   - Paste the invite link
   - Verify the page loads and shows the invite details
   - Enter name, email (should auto-fill), and password
   - Click "Create Account"
   - Should see success message and redirect to login

4. **Login as New User**
   - Go to `http://localhost:3000/auth/login`
   - Login with the new user's credentials
   - Should be redirected to the appropriate dashboard based on role:
     - ADMIN → `/dashboard/admin`
     - FRONT_DESK → `/dashboard/front-desk-role`
     - INVENTORY → `/dashboard/front-desk-role`
     - CUSTOMER → `/dashboard/front-desk-role`

### API Testing via cURL

1. **Send Invite** (requires admin session cookie - use browser for easier testing)
   ```
   POST /api/employee-invites
   Content-Type: application/json

   {
     "email": "test@example.com",
     "role": "ADMIN",
     "name": "Test Admin"
   }
   ```

2. **Validate Invite**
   ```
   GET /api/employee-invites/accept?token=YOUR_TOKEN_HERE
   ```

3. **Accept Invite**
   ```
   POST /api/employee-invites/accept
   Content-Type: application/json

   {
     "token": "YOUR_TOKEN_HERE",
     "email": "test@example.com",
     "password": "password123",
     "name": "Test Employee"
   }
   ```

4. **Revoke Invite** (requires admin session cookie)
   ```
   PATCH /api/employee-invites
   Content-Type: application/json

   {
     "inviteId": "INVITE_ID_HERE",
     "action": "revoke"
   }
   ```

5. **Resend Invite** (requires admin session cookie)
   ```
   PATCH /api/employee-invites
   Content-Type: application/json

   {
     "inviteId": "INVITE_ID_HERE",
     "action": "resend"
   }
   ```

## Files Created/Modified

### Created Files
1. `src/app/api/employee-invites/route.ts` - Admin invite management API (POST, GET, PATCH)
2. `src/app/api/employee-invites/accept/route.ts` - Invite validation and acceptance API
3. `src/app/auth/employee-setup/page.tsx` - Employee account setup page
4. `src/lib/email.ts` - Email service for sending invite emails
5. `src/lib/invite-expiry-scheduler.ts` - Scheduled job to revoke expired invites
6. `src/app/dashboard/employee/page.tsx` - Employee dashboard (placeholder)

### Modified Files
1. `prisma/schema.prisma` - Removed EMPLOYEE role, EmployeeInvite defaults to FRONT_DESK
2. `middleware.ts` - Updated role routing logic for FRONT_DESK
3. `src/app/dashboard/page.tsx` - Updated redirect logic for FRONT_DESK
4. `src/lib/auth.ts` - No changes needed (already supports all roles)
5. `src/lib/server-init.ts` - Added invite expiry scheduler initialization
6. `src/app/dashboard/admin/users/page.tsx` - Added Employee Invites tab with actions
7. `src/app/api/employee-invites/route.ts` - Added role validation to support all roles

## Next Steps

The invite system now supports all user roles (ADMIN, FRONT_DESK, INVENTORY, CUSTOMER). When ready to expand:
1. Design role-specific dashboards with appropriate features
2. Create role-based navigation and permissions
3. Implement role-specific reports and data access

## Email Integration

The invite link is returned in the API response and can be shared manually. Email sending is already implemented in `src/lib/email.ts` - configure your email service provider in the environment variables to enable automatic email delivery.
