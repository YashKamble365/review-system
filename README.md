# UniSach - College Review & Analytics Platform

UniSach is a comprehensive college review platform designed to provide prospective students with genuine, verified, and anonymous feedback about colleges across India, while giving educational institutions the tools to manage their departments, faculty, and student base.

---

## 🚀 Features

### 👨‍🎓 For Students
- **True Anonymity**: Share honest experiences without revealing identity.
- **Category-wise Ratings**: Rate colleges on Infrastructure, Academics, Placements, Campus Life, and Hostel/Food.
- **Department & Faculty Tagging**: Target reviews to specific departments or faculty members.
- **Search & Filter**: Search colleges by name or location to make informed decisions.
- **Student Profile**: Manage submitted reviews and update academic profiles.

### 🏫 For Institute Admins
- **Department Management**: Add, update, and delete academic departments.
- **Faculty Directory**: Manage the faculty directory for student review tagging.
- **Student Verification**: Approve or remove student accounts registered under the institute.
- **Reviews & Feedback**: Monitor and review feedback submitted for the institution.
- **Analytics Dashboard**: Visualize key performance metrics and overall review trends using interactive charts.

### 🛡️ For Super Admins (Platform Moderation)
- **Institute Approval**: Review pending institute registrations to verify and approve/reject them.
- **Global Overview**: Track overall platform analytics, user sign-ups, and review stats.

---

## 🛠️ Technology Stack

- **Frontend**: HTML5, Vanilla CSS3 (Custom animations & styling), JavaScript (ES6+), Chart.js (Data visualization), FontAwesome.
- **Backend**: Node.js, Express.js, MongoDB (Native MongoDB driver), JWT (Authentication), bcryptjs (Password hashing), Helmet (Security).

---

## 📂 Project Structure

```text
review_system/
├── backend/            # Express.js Server
│   ├── config/         # Database configurations
│   ├── controllers/    # API logic and route handlers
│   ├── jobs/           # Scheduled tasks
│   ├── middleware/     # Auth and role-based route protection
│   ├── routes/         # Express routing definitions
│   ├── services/       # Service layer abstractions
│   ├── .env            # Environment configurations (ignored by git)
│   └── server.js       # Main server entry point
├── frontend/           # Client-side static pages
│   ├── css/            # Custom CSS stylesheets
│   ├── js/             # Client-side routing, API integration, and charts
│   └── *.html          # HTML pages for all roles and landing page
└── er.html             # Interactive database ER diagram (Mermaid)
```

---

## 📊 Database Schema (ER Diagram)

This diagram visualizes the MongoDB document schemas and relationships.

```mermaid
erDiagram
    USERS ||--o{ REVIEWS : submits
    USERS {
        ObjectId _id PK
        string name
        string email UK
        string password
        string role "student|institute_admin|super_admin"
        ObjectId institute_id FK "null for super_admin"
        string department "for students"
        string year "for students"
        string semester "for students"
        boolean isVerified "for students"
        date createdAt
    }

    INSTITUTES ||--|{ DEPARTMENTS : has
    INSTITUTES ||--|{ FACULTY : has
    INSTITUTES ||--|{ USERS : employs
    INSTITUTES ||--o{ REVIEWS : receives
    INSTITUTES {
        ObjectId _id PK
        string name UK
        string location
        string website
        string description
        string logoUrl
        string status "pending|approved|rejected"
        number averageRating
        number totalReviews
        date createdAt
    }

    DEPARTMENTS ||--o{ REVIEWS : "categorized under"
    DEPARTMENTS ||--o{ FACULTY : "belongs to"
    DEPARTMENTS {
        ObjectId _id PK
        string name
        ObjectId institute_id FK
        date createdAt
    }

    FACULTY ||--o{ REVIEWS : "reviewed for"
    FACULTY {
        ObjectId _id PK
        string name
        string department
        string year
        string semester
        string subject
        ObjectId institute_id FK
        date createdAt
    }

    REVIEWS ||--o{ REVIEW_VOTES : "voted on"
    REVIEWS {
        ObjectId _id PK
        ObjectId studentId FK
        ObjectId instituteId FK
        string category
        object ratings
        number overallRating
        string studentStatus
        string reviewText
        ObjectId departmentId FK "optional"
        ObjectId facultyId FK "optional"
        boolean isAnonymous
        boolean isVerified
        string status "published|draft"
        number helpful
        number notHelpful
        date createdAt
        date updatedAt
    }

    REVIEW_VOTES {
        ObjectId _id PK
        ObjectId reviewId FK
        ObjectId userId FK
        string action "helpful|notHelpful"
        date createdAt
    }
```

---

## ⚡ Setup & Installation

### Prerequisites
- **Node.js** (v16.x or higher)
- **MongoDB** (Running locally or a MongoDB Atlas connection string)

### 1. Clone the Repository
```bash
git clone https://github.com/YashKamble365/review-system.git
cd review-system
```

### 2. Backend Setup
Navigate to the backend directory, install packages, and set up your variables:
```bash
cd backend
npm install
```

Create a `.env` file in the `backend/` directory:
```env
PORT=5005
MONGO_URI="mongodb://localhost:27017/unisach_db"
JWT_SECRET="your_jwt_secret_key"
```

### 3. Run the Application
Start the development server:
```bash
# Run server with live reloading
npm run dev
```

The server will spin up and connect to MongoDB.
- API endpoints: `http://localhost:5005/api`
- Frontend client: `http://localhost:5005` (served statically from `../frontend`)

---

## 🔐 API Reference

### Authentication
- `POST /api/auth/login` - Login for all roles (student, institute admin, super admin)
- `GET /api/auth/me` - Get logged-in user profile details

### Institutes
- `POST /api/institutes/register` - Register a new institute & create admin user
- `GET /api/institutes` - Fetch approved institutes
- `GET /api/institutes/:id` - Fetch details of an institute
- `GET /api/institutes/:id/departments` - Fetch departments for an institute

### Students
- `POST /api/students/register` - Register a student account
- `GET /api/students/stats` - Fetch student submission counts
- `PUT /api/students/profile` - Update student profile

### Reviews
- `POST /api/reviews/submit` - Write a college review (Students only)
- `GET /api/reviews/institute/:instituteId` - Get all reviews for a college
- `GET /api/reviews/institute/:instituteId/summary` - Get summary rating data
- `POST /api/reviews/:reviewId/:action` - Upvote/downvote reviews (helpful/notHelpful)

### Institute Admin
- `GET /api/admin/stats` - Dashboard analytics counts
- `GET /api/admin/reviews` - Reviews for their college
- `GET /api/admin/departments` - Fetch & manage departments
- `GET /api/admin/faculty` - Fetch & manage faculty list
- `GET /api/admin/students` - Manage students registered under the institute

### Super Admin
- `GET /api/super-admin/pending-institutes` - Fetch unapproved institutes
- `PUT /api/super-admin/approve/:instituteId` - Approve an institute
- `PUT /api/super-admin/reject/:instituteId` - Reject an institute
