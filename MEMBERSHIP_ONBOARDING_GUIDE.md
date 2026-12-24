# Membership Onboarding Guide

This guide explains the membership onboarding process for the Burn Box Operations Hub system.

## Overview

The system supports two methods for adding members:

1. **Direct Member Creation** - Front desk staff enter member details directly without requiring a password. These members are managed by staff and do not have portal access unless later enabled.

2. **Member Invitation (Optional)** - Front desk staff can send an invitation link to a member. The member opens the link, sets a password, and completes their profile to gain portal access.

3. **Portal Access Request** - Existing members without portal access can request it, and staff can enable it for them.

---

## Method 1: Direct Member Creation (Without Login Access)

### Process Flow

1. Front desk staff navigates to **Dashboard > Admin > Members > Add Member**
2. Staff enters the member's details:
   - **Required**: First name, Last name, Email, Membership plan, Joining date
   - **Optional**: Phone, Date of birth, Gender, Emergency contact, Medical conditions, Occupation, etc.
3. Staff selects whether to **Enable member portal access**:
   - **Unchecked** (default): Member record is created without a user account. The member cannot log in to the portal.
   - **Checked**: A user account with MEMBER role is created, allowing the member to log in to the portal.
4. Staff clicks "Create member" to save the record.

### Member Without Portal Access

- Members created without portal access:
  - Have a member record in the database
  - Can be managed by front desk staff (check-ins, smoothie orders, etc.)
  - Cannot log in to the member portal
  - Do not have a user account in the system

### Member With Portal Access

- Members created with portal access:
  - Have both a member record and a user account (role: MEMBER)
  - Can log in to the member portal using their email and password
  - Must set a password on first login if one wasn't provided during creation

---

## Method 2: Member Invitation (With Login Access)

### Process Flow

1. Front desk staff navigates to the membership invitation page
2. Staff enters:
   - Member's email address
   - Membership plan
   - Member's name (optional)
3. System generates a unique invitation link valid for 5 days
4. System sends the invitation link to the member's email
5. Member opens the link and is directed to the member setup page
6. Member completes their profile:
   - Sets a password
   - Provides phone number
   - Optionally provides emergency contact and medical conditions
7. System creates both the user account and member record
8. Member can log in to the portal using their email and password

### Invitation Features

- **Valid for 5 days** from creation
- **Single-use** - Once accepted, the link cannot be used again
- **Email notification** - Sent automatically to the member
- **Admin notification** - If enabled, admins are notified when an invitation is sent

---

## Method 3: Enabling Portal Access for Existing Members

### Requesting Portal Access

If a member was created without portal access but later requests it:

1. Front desk staff can call the API endpoint: `POST /api/members/request-portal-access`
2. Provide the member's email address
3. System will:
   - Check if member exists
   - If member already has a user account, enable `hasPortalAccess` flag
   - If member has no user account, create one with MEMBER role
   - Enable `hasPortalAccess` flag

### Setting Password

When a member gains portal access without having a password set:

1. Member logs in to `/auth/member-login`
2. System detects that no password is set
3. Member is redirected to `/member-setup-password`
4. Member sets their password
5. Member can then access the member portal

---

## Member Portal Features

Members with portal access can view:

### Check-In Status
- Current check-in/check-out status
- Check-in location (Main Gym or Fort George)
- Check-in history

### Membership Information
- Membership type and subtype
- Membership status (Active, Expired, Inactive)
- Start and end dates
- VIP status
- Key FOB/Token (if assigned)
- Registration fee and price paid

### Personal Information
- First name and last name
- Date of birth
- Gender
- Profile photo

### Contact Information
- Email address
- Cell phone
- Work phone

### Additional Information
- Joining date
- Trainer name
- Occupation
- Organization
- Involvement type
- Source promotion (how they heard about the gym)
- Referred by (if applicable)

### Emergency Contact
- Contact name
- Relationship
- Phone number
- Email address

### Medical Information
- Medical conditions

### Activity History
- Check-in history
- Smoothie orders and order history

---

## Recording Sales: Member vs Walk-in Customer

When recording a sale, the system offers two options:

### Member Selection
- Select from existing members in the system
- Member's name, email, and phone are automatically populated
- Sale is linked to the member's account

### Walk-in Customer
- Enter customer name (optional)
- **Required**: Enter email address OR phone number (or both)
- This ensures the invoice can be sent to the customer
- Sale is recorded without linking to a member account

---

## API Endpoints

### Member Management
- `GET /api/members` - Get all members (Admin only)
- `POST /api/members` - Create a new member (Admin only)
- `GET /api/members/profile` - Get current member's profile (Member only)
- `POST /api/members/request-portal-access` - Request portal access for existing member (Admin/Front Desk)

### Member Setup
- `GET /api/members/setup-password` - Check if member needs to set password (Member only)
- `POST /api/members/setup-password` - Set password for member (Member only)

### Membership Invitations
- `POST /api/memberships/invite` - Send a membership invitation (Admin/Front Desk)

---

## Database Schema Changes

### Member Model
- `userId` - Now optional (nullable). Allows members without user accounts
- `hasPortalAccess` - Boolean field indicating if member has portal access

### User Model
- `role` - Can be 'MEMBER' for portal access
- `password` - Nullable for members who haven't set a password yet

---

## Important Notes

1. **Email Uniqueness**: Email addresses must be unique across both members and staff accounts. A member cannot share an email with a staff member.

2. **Portal Access is Optional**: Not all members need portal access. The system is designed to work with members who are managed entirely by front desk staff.

3. **Password Security**: Members must set a password before accessing the portal. Accounts created without passwords are redirected to a password setup page.

4. **Invitation Expiry**: Membership invitations expire after 5 days. Staff can resend invitations if needed.

5. **Production Database**: **DO NOT DELETE THE ENTIRE DATABASE** as it contains production data.

---

## Troubleshooting

### Member Cannot Log In
- Check if `hasPortalAccess` is enabled for the member
- Verify the member has a user account with role 'MEMBER'
- Check if the member has set a password
- If not, direct them to `/member-setup-password`

### Member Not Found
- Verify the email address is correct
- Check if the member exists in the database
- Ensure the member has `hasPortalAccess` enabled

### Invitation Link Not Working
- Check if the invitation has expired (5-day limit)
- Verify the invitation hasn't already been accepted
- Staff can send a new invitation if needed

---

## Staff Roles

- **ADMIN**: Full access to all member management features
- **FRONT_DESK**: Can send invitations and enable portal access for existing members
- **MEMBER**: Can only access their own profile in the member portal

---

## Support

For questions or issues with the membership onboarding system, please contact the system administrator or refer to the technical documentation.
