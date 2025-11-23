# Authentication and User Management Service

This service handles user authentication, authorization, and profile management for the Cosmic Explorer Platform.

## Features

### JWT-based Authentication System
- User registration and login endpoints
- JWT token generation and validation
- Refresh token mechanism with Redis storage
- Secure password hashing with bcrypt

### Role-based Access Control (RBAC)
- Four user roles: guest, registered, researcher, admin
- Comprehensive permission system for resources and actions
- Middleware for role verification and permission checking
- Flexible permission checking utilities

### User Profile Management
- User preference storage and retrieval (language, theme, notifications)
- Profile update functionality (personal info, research interests)
- Username management
- User statistics and account management

## API Endpoints

### Authentication Routes (`/api/auth`)
- `POST /register` - User registration
- `POST /login` - User login
- `POST /refresh` - Refresh access token
- `POST /logout` - User logout (requires auth)
- `GET /me` - Get current user info (requires auth)

### RBAC Routes (`/api/rbac`)
- `GET /permissions` - Get user permissions
- `POST /check-permission` - Check specific permission
- `POST /check-permissions` - Check multiple permissions
- `GET /check-role/:role` - Check role level
- `GET /roles` - Get all roles and permissions (admin only)

### Profile Routes (`/api/profile`)
- `GET /` - Get user profile (requires auth)
- `PUT /preferences` - Update user preferences (requires auth)
- `PUT /profile` - Update user profile (requires auth)
- `PUT /username` - Update username (requires auth)
- `GET /stats` - Get user statistics (requires auth)
- `POST /deactivate` - Deactivate account (requires auth)

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Copy environment configuration:
   ```bash
   cp .env.example .env
   ```

3. Configure environment variables in `.env`:
   - Database connections (Neo4j, Redis)
   - JWT secrets
   - Server configuration

4. Start the service:
   ```bash
   npm run dev
   ```

## Environment Variables

- `PORT` - Server port (default: 3001)
- `NODE_ENV` - Environment (development/production)
- `FRONTEND_URL` - Frontend URL for CORS
- `JWT_ACCESS_SECRET` - JWT access token secret
- `JWT_REFRESH_SECRET` - JWT refresh token secret
- `JWT_ACCESS_EXPIRY` - Access token expiry (default: 15m)
- `JWT_REFRESH_EXPIRY` - Refresh token expiry (default: 7d)
- `NEO4J_URI` - Neo4j database URI
- `NEO4J_USERNAME` - Neo4j username
- `NEO4J_PASSWORD` - Neo4j password
- `REDIS_URL` - Redis connection URL

## Database Schema

### Neo4j User Node
```cypher
CREATE (u:User {
  id: string,
  email: string,
  username: string,
  passwordHash: string,
  role: string,
  preferences: string, // JSON
  profile: string,     // JSON
  createdAt: datetime,
  lastLoginAt: datetime,
  isActive: boolean
})
```

### Redis Keys
- `refresh_token:{userId}` - Stores refresh tokens with TTL

## Security Features

- Password strength validation
- JWT token validation with issuer/audience checks
- Rate limiting ready (implement in API Gateway)
- Secure password hashing with bcrypt (12 rounds)
- Input validation with Zod schemas
- CORS configuration
- Helmet security headers