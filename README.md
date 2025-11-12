# EduMitra Backend

Backend API for EduMitra Tuition Management System built with Node.js, Express, and PostgreSQL.

## Features

- User authentication with JWT
- Password encryption using bcrypt
- Database migrations
- RESTful API structure
- Role-based access control (owner, staff, admin)

## Prerequisites

- Node.js (v14 or higher)
- PostgreSQL (v12 or higher)
- npm or yarn

## Setup Instructions

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Configure Environment Variables**
   ```bash
   cp .env.example .env
   ```
   Edit `.env` file with your database credentials and JWT secret.

3. **Set Up Database**
   - Create a PostgreSQL database named `edumitra` (or your preferred name)
   - Update the database credentials in `.env` file

4. **Grant Database Permissions** (if needed)
   
   If you encounter "permission denied" errors during migration, you need to grant permissions to your database user. 
   
   Connect to PostgreSQL as a superuser and run:
   ```sql
   -- Replace 'your_db_user' and 'your_db_name' with your actual values from .env
   GRANT ALL PRIVILEGES ON DATABASE your_db_name TO your_db_user;
   \c your_db_name
   GRANT ALL ON SCHEMA public TO your_db_user;
   GRANT ALL ON SCHEMA meta TO your_db_user;
   ```
   
   Or use the provided script:
   ```bash
   # Edit src/migrations/grant_permissions.sql with your username and database name
   psql -U postgres -f src/migrations/grant_permissions.sql
   ```

5. **Run Migrations**
   ```bash
   npm run migrate
   ```
   This will create all necessary tables and schema.
   
   **Note:** If you see warnings about the vector extension, that's normal if you don't have superuser privileges. The embeddings table will be skipped, but all other tables will be created successfully.

6. **Start the Server**
   ```bash
   # Development mode (with nodemon)
   npm run dev

   # Production mode
   npm start
   ```

## API Endpoints

### Authentication

- `POST /api/auth/register` - Register a new admin user
  ```json
  {
    "name": "Admin Name",
    "email": "admin@example.com",
    "password": "password123"
  }
  ```

- `POST /api/auth/login` - Login user
  ```json
  {
    "email": "admin@example.com",
    "password": "password123"
  }
  ```

- `GET /api/auth/profile` - Get current user profile (requires authentication)
  - Headers: `Authorization: Bearer <token>`

### Health Check

- `GET /health` - Server health check

## Project Structure

```
Backend/
├── src/
│   ├── config/
│   │   ├── database.js      # PostgreSQL connection pool
│   │   └── jwt.js           # JWT utilities
│   ├── controllers/
│   │   └── authController.js # Authentication controllers
│   ├── middleware/
│   │   └── auth.js          # Authentication middleware
│   ├── migrations/
│   │   ├── 001_initial_schema.sql
│   │   └── runMigrations.js
│   ├── models/
│   │   ├── User.js
│   │   ├── Batch.js
│   │   ├── Student.js
│   │   ├── Attendance.js
│   │   ├── Fee.js
│   │   ├── Test.js
│   │   ├── TestResult.js
│   │   └── HomeworkAnnouncement.js
│   ├── routes/
│   │   └── authRoutes.js    # Authentication routes
│   └── index.js             # Application entry point
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## Environment Variables

See `.env.example` for all required environment variables.

## Database Schema

The database includes the following main tables:
- `users` - System users (owner, staff, admin)
- `batches` - Tuition batches
- `students` - Student information
- `attendance` - Attendance records
- `fees` - Fee management
- `tests` - Test information
- `test_results` - Test results
- `homework_announcements` - Homework announcements

## Troubleshooting

### Permission Denied Errors

If you get "permission denied for database" errors:

1. **Check your database user permissions:**
   ```sql
   -- Connect as superuser
   psql -U postgres
   
   -- Grant permissions (replace with your actual username and database)
   GRANT ALL PRIVILEGES ON DATABASE edumitra TO your_username;
   \c edumitra
   GRANT ALL ON SCHEMA public TO your_username;
   GRANT ALL ON SCHEMA meta TO your_username;
   ```

2. **Or run migrations as superuser temporarily:**
   - Update your `.env` file to use the `postgres` superuser
   - Run migrations
   - Switch back to your regular user

### Vector Extension Warnings

If you see warnings about the vector extension, this is normal if:
- You don't have superuser privileges
- The pgvector extension is not installed

The embeddings table will be skipped, but all other functionality will work normally.

## Security

- Passwords are hashed using bcrypt
- JWT tokens for authentication
- Input validation using express-validator
- SQL injection protection via parameterized queries

## License

ISC

