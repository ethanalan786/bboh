# Burn Box Operations Hub

A comprehensive operations management system for Burn Box, designed to handle inventory tracking, sales management, recipe management, employee time tracking, and financial reporting across multiple product categories including smoothies, drinks, apparel, and accessories.

## Recent Updates

### December 2026
- **Signup page dark mode** - The signup page now supports dark mode, adapting to system theme preferences
- **Signup email recipient** - Signup requests are now sent to `whitney@burnboxbelize.com`
- **Front Desk simplification** - Front Desk staff now have access only to the time clock functionality. Other features (Sales, Stock, Customers, etc.) are temporarily disabled
- **New Clock Display component** - Added an on-page clock display with real-time timer, progress ring, and session history
- **Improved time tracking** - Enhanced employee time tracking with visual progress indicators and better UX

## Features

### 📊 Admin Dashboard

#### Overview & Analytics
- **Real-time dashboard** with key metrics (total sales, revenue, low stock items)
- **Date range filtering** for all reports and analytics
- **Quick stats cards** showing vital business KPIs at a glance
- **Financial breakdown** including COGS, gross profit, and net profit

#### Sales Management
- **Record Burn Box sales** - Recipe-based product sales with automatic ingredient deduction
- **Record Apparel sales** - Clothing and accessories inventory management
- **Sales history** - View and filter all sales transactions
- **Customer tracking** - Sales linked to customer accounts
- **Payment method management** - Multiple payment options (Cash, Card, etc.)
- **Sales returns and adjustments** - Handle returns and inventory corrections
- **Recent sales feed** - Live view of latest transactions

#### Inventory Management
- **Multi-category inventory** - Burn Box, Apparel, Drinks, Accessories
- **Stock availability** - Real-time stock levels with visual indicators
- **Stock history** - Complete audit trail of inventory changes
- **Low stock alerts** - Automated notifications for reordering
- **Cost breakdown tracking** - Material, labor, shipping, and overhead costs
- **Stock adjustments** - Handle wastage, damage, expiry, and physical counts
- **Supplier management** - Track supplier information and relationships

#### Recipe & Ingredient Management
- **Recipe creation** - Build and manage smoothie/drink recipes
- **Ingredient tracking** - Monitor ingredient quantities and costs
- **Automatic cost calculation** - Recipe costs based on ingredient prices
- **Unit conversion** - Support for multiple measurement units
- **Recipe status management** - Active/Inactive recipe states
- **Ingredient availability checking** - Real-time stock validation before sales

#### Reporting
- **Sales reports** - Daily, weekly, and monthly sales analysis
- **Inventory reports** - Movement, on-hand, and retail value reports
- **Profitability reports** - Product and recipe profitability analysis
- **Employee sales reports** - Track individual staff performance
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
- **Attendance reports** - Filter by date range, employee, or status
- **Export attendance data** - Download attendance records for payroll

#### Settings & Configuration
- **User management** - Create, edit, and deactivate user accounts
- **Role assignment** - Assign appropriate roles to users
- **Integrations** - Configure GymMaster API integration
- **System settings** - Configure application-wide preferences

### 🕐 Front Desk Dashboard

#### Time Clock (Currently Active)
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

*Note: Other Front Desk features (Sales, Stock, Customers, etc.) are temporarily disabled. Staff currently have access only to the time clock functionality.*

### 🔐 Authentication & Authorization

#### User Access
- **NextAuth.js integration** - Secure authentication system
- **Role-based access control** - Admin, Front Desk, Inventory, and Customer roles
- **Session management** - Secure session handling with automatic redirects
- **Login system** - Email and password authentication
- **Password reset** - Self-service password recovery via email

#### Signup & Access Requests
- **Public signup page** - Request access to the Operations Hub
- **Role selection** - Choose from Front Desk, Inventory Manager, or Customer roles
- **Email notifications** - Signup requests sent to admin (whitney@burnboxbelize.com)
- **Reason for access** - Users can explain why they need access
- **Dark mode support** - Signup page adapts to system theme preference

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
- Dashboard with comprehensive analytics
- Sales management (Burn Box and Apparel)
- Complete inventory control and stock management
- Recipe and ingredient management
- Employee management and attendance tracking
- Access to all reports and analytics
- User and role management
- Supplier management
- System settings and integrations
- Audit trail viewing

### Front Desk
- **Time clock functionality** - Clock in/out with break management
- Real-time session timer
- Daily attendance summary
- *Note: Other features (Sales, Stock, Customers) are temporarily disabled*
- Profile management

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

- **User** - User accounts with roles (ADMIN, FRONT_DESK, INVENTORY, CUSTOMER), contact information, and profile settings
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
│   │   │   ├── adjustments/      # Inventory adjustments
│   │   │   ├── customers/        # Customer management
│   │   │   ├── employees/        # Employee management
│   │   │   ├── ingredients/      # Ingredient management
│   │   │   ├── inventory/        # Inventory management
│   │   │   ├── products/         # Product management
│   │   │   ├── recipes/          # Recipe management
│   │   │   ├── reports/          # Sales & financial reports
│   │   │   ├── sales/            # Sales management
│   │   │   ├── settings/         # System settings
│   │   │   └── suppliers/       # Supplier management
│   │   └── front-desk-role/      # Front desk dashboard
│   │       ├── adjustments/      # (Temporarily disabled)
│   │       ├── customers/        # (Temporarily disabled)
│   │       ├── help/             # (Temporarily disabled)
│   │       ├── record-sale/      # (Temporarily disabled)
│   │       ├── sales/            # (Temporarily disabled)
│   │       ├── stock/            # (Temporarily disabled)
│   │       └── stock/history/    # (Temporarily disabled)
│   └── api/                      # API routes
│       ├── auth/                 # Authentication APIs
│       ├── employee-clock/       # Time clock API
│       ├── ingredients/          # Ingredient APIs
│       ├── inventory/             # Inventory APIs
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
│   ├── front-desk-role/          # Front desk components
│   │   ├── clock-display.tsx     # On-page time clock display
│   │   ├── clocking-sheet.tsx    # Sheet-based time clock
│   │   ├── fdr-sidebar.tsx       # Front desk sidebar
│   │   └── feature-disabled.tsx  # Disabled feature placeholder
│   ├── inventory/                # Inventory management components
│   ├── products/                 # Product management components
│   ├── recipes/                  # Recipe management components
│   ├── sales/                    # Sales components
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

## Known Limitations

### Temporarily Disabled Features
The following Front Desk features are currently disabled and will show a "Feature Temporarily Disabled" message:
- Record a Sale (Burn Box and Apparel sales)
- Stock Availability viewing
- Stock History
- My Recent Sales
- Adjustments
- Customer Management
- Help & Guide

These features can be re-enabled by restoring the original page components when needed.
