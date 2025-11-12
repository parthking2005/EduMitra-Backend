-- Run this script as a PostgreSQL superuser (e.g., postgres user)
-- This will grant necessary permissions to your database user

-- Replace 'my_django_user' with your actual database username from .env file
-- Replace 'edumitra' with your actual database name from .env file

-- Grant database privileges
GRANT ALL PRIVILEGES ON DATABASE edumitra TO my_django_user;

-- Connect to the database first, then run these:
\c edumitra

-- Grant schema privileges
GRANT ALL ON SCHEMA public TO my_django_user;
GRANT ALL ON SCHEMA meta TO my_django_user;

-- Grant privileges on existing tables (if any)
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO my_django_user;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA meta TO my_django_user;

-- Grant privileges on sequences
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO my_django_user;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA meta TO my_django_user;

-- Set default privileges for future objects
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO my_django_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO my_django_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA meta GRANT ALL ON TABLES TO my_django_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA meta GRANT ALL ON SEQUENCES TO my_django_user;

