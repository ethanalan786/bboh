# Burn Box Operations Hub

A comprehensive operations management system for Burn Box, designed to handle inventory tracking, sales management, recipe management, employee time tracking, and financial reporting across multiple product categories including smoothies, drinks, apparel, and accessories.

## Recent Updates

### December 2026
- **Signup page dark mode** - The signup page now supports dark mode, adapting to system theme preferences
- **Signup email recipient** - Signup requests are now sent to `whitney@burnboxbelize.com`
- **New Clock Display component** - Added an on-page clock display with real-time timer, progress ring, and session history
- **Improved time tracking** - Enhanced employee time tracking with visual progress indicators and better UX
- **Memberships management** - Comprehensive gym membership system with member management, analytics, expiry alerts, and QR code generation
- **Cash count functionality** - Daily cash counting and reconciliation for financial tracking
- **Employee dashboard** - Dedicated dashboard for employees with clock in/out and quick actions
- **Burn Box & Apparel separation** - Separate inventory and sales management for Burn Box products and Apparel
- **Purchase management** - Supplier management and invoice tracking for purchases
- **GymMaster integration** - Reconciliation with GymMaster external sales data
- **Audit trail** - Complete system change tracking for compliance and debugging
- **Employee invites** - System for inviting new employees via email
- **Feedback system** - Centralized feedback collection and management

## Features

### 📊 Admin Dashboard

#### Overview & Analytics
- **Real-time dashboard** with key metrics (total sales, revenue, low stock items)
- **Date range filtering** for all reports and analytics
- **Quick stats cards** showing vital business KPIs at a glance
- **Financial breakdown** including COGS, gross profit, and net profit
- **Consolidated reports** - Unified view of sales, profit, and performance metrics

#### Sales Management
- **Burn Box sales** - Recipe-based product sales with automatic ingredient deduction
- **Apparel sales** - Clothing and accessories inventory management
- **Sales history** - View and filter all sales transactions
- **Customer tracking** - Sales linked to customer accounts
- **Payment method management** - Multiple payment options (Cash, Card, etc.)
- **Sales returns and adjustments** - Handle returns and inventory corrections
- **Recent sales feed** - Live view of latest transactions
- **Separate sales modules** - Dedicated sales pages for Burn Box and Apparel

#### Inventory Management
- **Burn Box inventory** - Smoothie and drink product inventory
- **Apparel inventory** - Clothing and accessories inventory
- **Multi-category inventory** - Burn Box, Apparel, Drinks, Accessories
- **Stock availability** - Real-time stock levels with visual indicators
- **Stock history** - Complete audit trail of inventory changes
- **Low stock alerts** - Automated notifications for reordering
- **Cost breakdown tracking** - Material, labor, shipping, and overhead costs
- **Stock adjustments** - Handle wastage, damage, expiry, and physical counts
- **Purchase management** - Track supplier purchases and invoices
- **Supplier management** - Track supplier information and relationships

#### Recipe & Ingredient Management
- **Recipe creation** - Build and manage smoothie/drink recipes
- **Ingredient tracking** - Monitor ingredient quantities and costs
- **Automatic cost calculation** - Recipe costs based on ingredient prices
- **Unit conversion** - Support for multiple measurement units
- **Recipe status management** - Active/Inactive recipe states
- **Ingredient availability checking** - Real-time stock validation before sales
- **Burn Box memberships** - Manage membership products and services

#### Membership Management
- **Membership dashboard** - Overview of all gym memberships
- **Member management** - Add, edit, and remove members
- **Membership analytics** - Detailed analytics and reporting
- **Expiry alerts** - Automated notifications for expiring memberships
- **QR code generation** - Generate QR codes for member check-in
- **Membership types** - Support for various membership tiers (VIP, Electro, Trainer Waiver)
- **Group memberships** - Manage group discounts and sizes
- **Active/Inactive status** - Track membership status

#### Cash Management
- **Daily cash count** - Record daily cash reconciliation
- **Cash count history** - View historical cash count records
- **Edit cash counts** - Correct errors in cash counts
- **Date-based tracking** - Track cash counts by date

#### Reporting
- **Sales reports** - Daily, weekly, and monthly sales analysis
- **Inventory reports** - Movement, on-hand, and retail value reports
- **Profitability reports** - Product and recipe profitability analysis
- **Employee sales reports** - Track individual staff performance
- **Employee time tracking reports** - Detailed attendance and hours worked
- **COGS reports** - Cost of goods sold analysis
- **Gross profit reports** - Profit margin analysis
- **Landed cost reports** - Total cost including shipping and overhead
- **Low stock reports** - Items needing reorder
- **Product profitability** - Per-product profit analysis
- **Recipe profitability** - Per-recipe profit analysis
- **Purchase history** - Track all purchases
- **Supplier purchases** - Purchases by supplier
- **Invoice log** - Track all invoices
- **Membership detailed reports** - Comprehensive membership analytics
- **Weekly reports** - Weekly performance summaries
- **GymMaster integration** - External sales data reconciliation
- **Export functionality** - Download reports in various formats

#### Employee & Attendance Management
- **Employee profiles** - Manage staff information, roles, and contact details
- **Time tracking** - Clock in/out functionality with real-time timer
- **Break management** - Start/end break tracking
- **Attendance timeline** - Visual view of employee attendance patterns with calendar integration
- **Working hours calculation** - Automatic calculation of total worked hours
- **Late arrival tracking** - Flag and track late clock-ins
- **Session history** - Complete record of all clock-in sessions with detailed notes
- **Attendance records** - Detailed attendance log
- **Attendance reports** - Filter by date range, employee, or status
- **Export attendance data** - Download attendance records for payroll
- **Employee invites** - Send invitation emails to new employees

#### Settings & Configuration
- **User management** - Create, edit, and deactivate user accounts
- **Role assignment** - Assign appropriate roles to users
- **Integrations** - Configure GymMaster API integration
- **System settings** - Configure application-wide preferences
- **Audit trail** - View complete system change history for compliance and debugging

#### Additional Features
- **Help system** - In-app help and documentation
- **Feedback collection** - Centralized feedback from users
- **GymMaster reconciliation** - Sync and reconcile external sales data

### 🕐 Front Desk Dashboard

#### Time Clock
- **Clock in/out** - Simple one-click clock in and clock out
- **Break management** - Start and end breaks with ease
- **Real-time timer** - Live display of current session duration with second-by-second updates
- **Daily summary** - View total worked time and break time for the day
- **Session history** - List of all clock-in sessions for the current day with time ranges
- **Note support** - Add notes to clock-in/out actions for record-keeping
- **Status indicators** - Visual feedback for current status (Working, On Break, Not Clocked In) with pulsing animations
- **Progress tracking** - Visual progress ring showing daily work goal (8 hours)
- **Auto-refresh** - Clock status refreshes every 30 seconds and when tab regains focus
- **Late arrival detection** - Flags late clock-ins for attendance tracking
- **Dark mode support** - Time clock adapts to system theme preference

#### Sales & Inventory
- **Record a Sale** - Record Burn Box and Apparel sales
- **Stock Availability** - View current stock levels
- **Stock History** - View historical stock changes
- **My Recent Sales** - View personal sales history
- **Adjustments** - Make inventory adjustments

#### Membership & Customer Management
- **Memberships** - View and manage gym memberships
- **Add Members** - Add new members to the system
- **Customer Management** - View and manage customer information

#### Financial Operations
- **Cash Count** - Daily cash counting and reconciliation

#### Additional Features
- **Profile Management** - Update personal profile information
- **Help & Guide** - Access help documentation and guides

### 👥 Employee Dashboard

#### Time Tracking
- **Clock in/out** - Simple clock in and clock out functionality
- **Active clock display** - Shows current clock-in time
- **Notes support** - Add notes to clock-in/out actions
- **Today's summary** - View total hours worked and clock-in count
- **Today's records** - List of all clock records for the day
- **Status indicators** - Visual feedback for active/inactive status

#### Quick Actions
- **Update Inventory** - Quick access to inventory management
- **Record Sales** - Quick access to sales recording

### 🔐 Authentication & Authorization

#### User Access
- **NextAuth.js integration** - Secure authentication system
- **Role-based access control** - Admin, Front Desk, Inventory, Employee, and Customer roles
- **Session management** - Secure session handling with automatic redirects
- **Login system** - Email and password authentication
- **Password reset** - Self-service password recovery via email

#### Signup & Access Requests
- **Public signup page** - Request access to the Operations Hub
- **Role selection** - Choose from Front Desk, Inventory Manager, or Customer roles
- **Email notifications** - Signup requests sent to admin (whitney@burnboxbelize.com)
- **Reason for access** - Users can explain why they need access
- **Dark mode support** - Signup page adapts to system theme preference

#### Employee Invites
- **Email invitations** - Send invitation emails to new employees
- **Setup flow** - Guided setup process for new employees
- **Password creation** - Secure password creation during setup

### 🎨 User Interface

#### Design Features
- **Dark mode support** - Full dark mode theme across all pages
- **Responsive design** - Works seamlessly on desktop, tablet, and mobile
- **Modern UI components** - Built with shadcn/ui and Radix UI
- **Smooth animations** - Subtle transitions and animations for better UX
- **Accessible design** - WCAG compliant with proper contrast ratios
- **Visual feedback** - Clear indicators for all user actions

#### Navigation
- **Admin sidebar** - Easy navigation to all admin features
- **Breadcrumbs** - Clear navigation path indicators
- **Quick search** - Global search functionality across products, recipes, sales, and customers
- **Mobile menu** - Responsive navigation for mobile devices

## Tech Stack

- **Framework**: Next.js 16.3.4 (App Router)
- **React**: 19.2.8
- **Database**: MongoDB with Prisma ORM
- **Authentication**: NextAuth.js 4.24.15
- **Styling**: Tailwind CSS 4
- **Theme**: next-themes for dark mode support
- **UI Components**: Radix UI, shadcn/ui
- **Charts**: Recharts
- **Icons**: Lucide React, Tabler Icons, HugeIcons
- **Forms**: React Day Picker, Framer Motion
- **Email**: Nodemailer
- **Date Handling**: date-fns

## Getting Started

### Prerequisites

- Node.js 18+ 
- MongoDB database (local or cloud)
- npm, yarn, pnpm, or bun

### Installation

1. Clone the repository:
```bash
git clone https://github.com/aimahusnain/Burn-Box-Operations-Hub.git
cd burn-box-operations-hub
```

2. Install dependencies:
```bash
npm install
# or
yarn install
# or
pnpm install
# or
bun install
```

3. Set up environment variables:
Create a `.env` file in the root directory with the following variables:
```env
DATABASE_URL="mongodb://localhost:27017/burn-box-operations"
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-secret-key-here"

# SMTP Configuration (for employee invite emails and signup requests)
SMTP_HOST="smtp.gmail.com"
SMTP_PORT="587"
SMTP_SECURE="false"
SMTP_USER="your-email@gmail.com"
SMTP_PASSWORD="your-app-password"
SMTP_FROM="your-email@gmail.com"

# Admin email for signup requests (default: notifications@burnboxbelize.com)
ADMIN_EMAIL="notifications@burnboxbelize.com"

# Mobile API Key for securing mobile app endpoints
MOBILE_API_KEY="your-mobile-api-key-change-this-in-production"
```

**Note for Gmail users:** If using Gmail for SMTP, you'll need to:
1. Enable 2-factor authentication on your Google account
2. Generate an App Password at https://myaccount.google.com/apppasswords
3. Use the App Password as `SMTP_PASSWORD` (not your regular password)

4. Initialize the database:
```bash
npm run seed
```

5. Run the development server:
```bash
npm run dev
```

6. Open [http://localhost:3000](http://localhost:3000) in your browser

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm run lint` - Run ESLint
- `npm run add-user` - Add a new user via CLI
- `npm run seed` - Seed database with initial data
- `npm run fix-orphaned-sales` - Fix orphaned sales records
- `npm run fix-orphaned-audit-logs` - Fix orphaned audit log records
- `npm run check-integrity` - Check data integrity
- `npm run update-product-images` - Update product images

## User Roles

### Admin
- Full access to all features
- Dashboard with comprehensive analytics and consolidated reports
- Sales management (Burn Box and Apparel)
- Complete inventory control and stock management
- Recipe and ingredient management
- Employee management and attendance tracking
- Membership management (create, edit, delete memberships)
- Cash count management
- Purchase and supplier management
- Access to all reports and analytics
- User and role management
- Employee invitations
- System settings and integrations
- Audit trail viewing
- GymMaster reconciliation

### Front Desk
- **Time clock functionality** - Clock in/out with break management
- Real-time session timer
- Daily attendance summary
- Sales recording (Burn Box and Apparel)
- Stock availability viewing
- Stock history
- My recent sales
- Inventory adjustments
- Membership viewing and member management
- Cash count
- Customer management
- Profile management
- Help & guide access

### Employee
- **Time clock functionality** - Clock in/out with notes
- Today's summary and records
- Quick access to inventory updates
- Quick access to sales recording
- Personal dashboard

### Inventory
- Stock management
- Inventory adjustments
- Supplier access
- Purchase management
- Stock history viewing

### Customer
- View personal purchase history
- Limited product viewing

## Database Schema

The application uses MongoDB with the following main models:

- **User** - User accounts with roles (ADMIN, FRONT_DESK, INVENTORY, EMPLOYEE, MEMBER), contact information, and profile settings
- **Product** - Inventory items with categories (BURN_BOX, APPAREL), cost breakdown, pricing, stock levels, and images
- **Sale** - Sales transactions linked to products, customers, payment methods, and employees
- **BurnBoxSale** - Specialized sales records for Burn Box recipe-based products
- **Ingredient** - Recipe ingredients with unit measurements, stock levels, and cost information
- **Recipe** - Product recipes with ingredient breakdowns, status (active/inactive), and automatic cost calculation
- **Supplier** - Supplier information, contact details, and relationships
- **Customer** - Customer profiles with contact information and purchase history
- **PaymentMethod** - Configurable payment options (Cash, Card, etc.)
- **AuditLog** - Complete system change tracking for compliance and debugging
- **EmployeeClock** - Employee time tracking records with clock-in/out times, breaks, and notes
- **GymMasterSale** - External sales integration for data reconciliation
- **Membership** - Gym membership records with type, pricing, duration, VIP status, and member associations
- **Member** - Individual member profiles linked to memberships with start/end dates and contact information
- **CashCount** - Daily cash count records with denomination breakdown and totals
- **Purchase** - Purchase orders linked to suppliers with items and costs
- **Invoice** - Supplier invoices with line items and payment tracking
- **Feedback** - User feedback and suggestions
- **EmployeeInvite** - Employee invitation records with email and status

## Project Structure

```
src/
├── app/
│   ├── auth/                      # Authentication pages
│   │   ├── login/                # Login page
│   │   ├── passwordreset/        # Password reset
│   │   └── employee-setup/       # Employee setup/invitation
│   ├── signup/                   # Public signup page with dark mode
│   ├── dashboard/                # Dashboard layouts
│   │   ├── admin/                # Admin dashboard
│   │   │   ├── attendance/       # Employee attendance & time tracking
│   │   │   │   ├── records/     # Attendance records
│   │   │   │   ├── timeline/    # Attendance timeline view
│   │   │   │   └── working-hours/ # Working hours calculation
│   │   │   ├── audit-trail/      # System audit log
│   │   │   ├── box-apparel/      # Apparel inventory & sales
│   │   │   │   ├── inventory/    # Apparel inventory
│   │   │   │   ├── products/     # Apparel products
│   │   │   │   ├── purchases/    # Apparel purchases
│   │   │   │   └── sales/        # Apparel sales
│   │   │   ├── burn-box/         # Burn Box inventory & sales
│   │   │   │   ├── adjustments/  # Inventory adjustments
│   │   │   │   ├── ingredients/  # Ingredient management
│   │   │   │   ├── inventory/    # Burn Box inventory
│   │   │   │   ├── memberships/  # Membership products
│   │   │   │   ├── purchases/    # Burn Box purchases
│   │   │   │   ├── recipes/      # Recipe management
│   │   │   │   └── sales/        # Burn Box sales
│   │   │   ├── cash-count/       # Cash count management
│   │   │   │   └── [date]/       # Date-specific cash counts
│   │   │   ├── employee-invites/ # Employee invitation management
│   │   │   ├── gymmaster-reconcilation/ # GymMaster integration
│   │   │   ├── help/             # Help documentation
│   │   │   ├── members/          # Member management
│   │   │   │   └── add/          # Add new member
│   │   │   ├── memberships/      # Membership management
│   │   │   │   ├── analytics/    # Membership analytics
│   │   │   │   ├── dashboard/    # Membership dashboard
│   │   │   │   ├── expiry-alerts/ # Expiry notifications
│   │   │   │   └── qr-code/      # QR code generation
│   │   │   ├── purchases/        # Purchase management
│   │   │   │   ├── invoices/     # Invoice management
│   │   │   │   │   ├── create/   # Create invoice
│   │   │   │   │   └── [id]/     # Invoice details
│   │   │   │   └── suppliers/    # Supplier management
│   │   │   ├── reports/          # Sales & financial reports
│   │   │   │   ├── cogs/         # Cost of goods sold
│   │   │   │   ├── employee-sales/ # Employee performance
│   │   │   │   ├── employee-time-tracking/ # Time tracking reports
│   │   │   │   ├── gross-profit/ # Gross profit analysis
│   │   │   │   ├── inventory-movement/ # Inventory movement
│   │   │   │   ├── inventory-on-hand/ # On-hand inventory
│   │   │   │   ├── inventory-retail/ # Retail value
│   │   │   │   ├── invoice-log/  # Invoice log
│   │   │   │   ├── landed-cost/  # Landed cost analysis
│   │   │   │   ├── low-stock/    # Low stock alerts
│   │   │   │   ├── membership-detailed/ # Membership reports
│   │   │   │   ├── product-profitability/ # Product profits
│   │   │   │   ├── purchase-history/ # Purchase history
│   │   │   │   ├── recipe-profitability/ # Recipe profits
│   │   │   │   ├── sales/        # Sales reports
│   │   │   │   ├── supplier-purchases/ # Supplier purchases
│   │   │   │   └── weekly/       # Weekly reports
│   │   │   ├── settings/         # System settings
│   │   │   └── users/            # User management
│   │   ├── employee/             # Employee dashboard
│   │   ├── feedback/             # Feedback collection
│   │   ├── front-desk-role/      # Front desk dashboard
│   │   │   ├── adjustments/      # Inventory adjustments
│   │   │   ├── cash-count/       # Cash count
│   │   │   ├── clock/            # Time clock
│   │   │   ├── customers/        # Customer management
│   │   │   ├── help/             # Help & guide
│   │   │   ├── members/          # Member management
│   │   │   │   └── add/          # Add new member
│   │   │   ├── memberships/      # Membership viewing
│   │   │   ├── profile/          # Profile management
│   │   │   ├── record-sale/      # Record sales
│   │   │   ├── sales/            # Recent sales
│   │   │   ├── stock/            # Stock availability
│   │   │   └── stock/history/    # Stock history
│   └── api/                      # API routes
│       ├── auth/                 # Authentication APIs
│       ├── employee-clock/       # Time clock API
│       ├── ingredients/          # Ingredient APIs
│       ├── inventory/             # Inventory APIs
│       ├── memberships/          # Membership APIs
│       ├── payment-methods/      # Payment method APIs
│       ├── products/             # Product APIs
│       ├── recipes/              # Recipe APIs
│       ├── sales/                # Sales APIs
│       ├── search/               # Global search API
│       └── suppliers/            # Supplier APIs
├── components/
│   ├── adjustments/              # Inventory adjustment components
│   ├── admin-role/               # Admin-specific components
│   ├── charts/                   # Chart components
│   ├── employee-role/            # Employee-specific components
│   ├── front-desk-role/          # Front desk components
│   │   ├── clock-display.tsx     # On-page time clock display
│   │   ├── clocking-sheet.tsx    # Sheet-based time clock
│   │   ├── fdr-sidebar.tsx       # Front desk sidebar
│   │   └── fdr-dashboard-header.tsx # Front desk header
│   ├── inventory/                # Inventory management components
│   ├── products/                 # Product management components
│   ├── recipes/                  # Recipe management components
│   ├── sales/                    # Sales components
│   ├── shared/                   # Shared components
│   └── ui/                       # UI components (shadcn/ui)
└── lib/                         # Utility functions and configurations
```

## Deployment

### Environment Variables for Production

Make sure to set these environment variables in your production environment:

```env
DATABASE_URL="mongodb://your-production-db"
NEXTAUTH_URL="https://your-domain.com"
NEXTAUTH_SECRET="your-production-secret"

# SMTP Configuration (for employee invite emails and signup requests)
SMTP_HOST="your-smtp-host"
SMTP_PORT="587"
SMTP_SECURE="false"
SMTP_USER="your-smtp-username"
SMTP_PASSWORD="your-smtp-password"
SMTP_FROM="your-from-email"

# Admin email for signup requests
ADMIN_EMAIL="notifications@burnboxbelize.com"

# Mobile API Key for securing mobile app endpoints
MOBILE_API_KEY="your-mobile-api-key-change-this-in-production"
```

### Mobile API

The mobile app endpoints (`/api/mobile/*`) are secured with an API key. To access these endpoints, include the API key in the request headers:

```bash
curl -X POST https://your-domain.com/api/mobile/signin \
  -H "Content-Type: application/json" \
  -H "x-api-key: your-mobile-api-key" \
  -d '{"email": "user@example.com", "password": "password"}'
```

**Available Mobile Endpoints:**
- `POST /api/mobile/signin` - User sign in
- `POST /api/mobile/signup` - User registration
- `POST /api/mobile/google` - Google OAuth sign in
- `GET /api/mobile/me` - Get current user info (requires JWT token)
- `POST /api/mobile/forgot-password` - Request password reset
- `POST /api/mobile/reset-password` - Reset password

The API key should be stored securely in your mobile app's configuration and transmitted over HTTPS.

### GymMaster Integration

GymMaster integration credentials (Client Name and API Key) should be configured through the **Admin Settings** page in the application UI, not via environment variables. Navigate to:
- Dashboard → Admin → Settings → Integrations → GymMaster

Enter your GymMaster client name and API key there to enable sales data synchronization.

### Build and Deploy

```bash
npm run build
npm start
```

For deployment, consider using:
- **Vercel** - Recommended for Next.js applications
- **Railway** - Good for MongoDB hosting
- **DigitalOcean** - Full control over infrastructure
- **AWS** - Enterprise-grade hosting

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## Support

For support and questions, please contact the development team or create an issue in the repository.

## License

This project is proprietary software. All rights reserved.

## Changelog

### Version History

#### v1.0 (December 2026)
- Initial release with core functionality
- Admin dashboard with sales, inventory, recipe, and reporting features
- Front desk time clock with break management
- Employee attendance tracking
- Signup page with dark mode support
- Role-based access control
- Dark mode support across all pages
- Membership management system
- Cash count functionality
- Employee dashboard
- Burn Box & Apparel inventory separation
- Purchase and supplier management
- GymMaster integration
- Audit trail system
- Employee invites
- Feedback system

## Known Limitations

None currently. All features are fully functional.
