# Visa Application Management System

## Overview

A comprehensive visa application management system built as a full-stack web application. The system provides an admin panel interface for managing visa applications, clients, documents, and generating reports. It features a React-based frontend with a clean dashboard interface and an Express.js backend with RESTful API endpoints.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Technology Stack**: React with TypeScript, using Vite as the build tool and development server.

**UI Framework**: Built with shadcn/ui components based on Radix UI primitives, providing a consistent design system with Tailwind CSS for styling. The application uses the "new-york" style variant with neutral base colors and CSS variables for theming.

**State Management**: TanStack Query (React Query) for server state management, providing caching, synchronization, and background updates for API data.

**Routing**: Wouter for client-side routing, providing a lightweight routing solution.

**Form Handling**: React Hook Form with Zod validation for type-safe form management and validation.

**Component Architecture**: Modular component structure with reusable UI components, feature-specific components for applications and clients, and a layout system with sidebar navigation.

### Backend Architecture

**Framework**: Express.js with TypeScript, using ESM modules for modern JavaScript support.

**API Design**: RESTful API with structured endpoints for clients, applications, documents, and statistics. Error handling middleware and request logging for debugging and monitoring.

**Data Layer**: Currently using an in-memory storage implementation with a well-defined interface (`IStorage`) that abstracts data operations. The storage interface supports full CRUD operations for all entities and includes analytics methods.

**Request/Response Handling**: JSON-based communication with comprehensive error handling and validation using Zod schemas.

### Data Storage Solutions

**Database Configuration**: Configured for PostgreSQL using Drizzle ORM with the Neon serverless driver. Database configuration expects a `DATABASE_URL` environment variable.

**Schema Design**: Well-structured relational schema with three main entities:
- **Clients**: Personal information including names, contact details, nationality, and passport information
- **Applications**: Visa applications linked to clients with status tracking, document references, and review notes
- **Documents**: File metadata for application documents with references to applications

**ORM Integration**: Drizzle ORM provides type-safe database operations with automatic TypeScript type generation and validation schemas using drizzle-zod.

### Authentication and Authorization

**JWT-Based Authentication**: The system now implements JWT-based authentication with the following features:

- **Login/Logout Flow**: Real authentication against external API endpoints (`https://spring.rexhad.co/api/admin/login/` and `/logout/`)
- **Token Management**: Secure storage of access and refresh tokens in localStorage
- **Bearer Token Authentication**: All API requests automatically include Bearer tokens in Authorization headers
- **Token Refresh**: Automatic token refresh on 401 responses to maintain user sessions
- **Route Protection**: Protected routes redirect unauthenticated users to login page
- **User Context**: User information extracted from JWT tokens and displayed in sidebar

**Security Features**:
- Automatic logout on authentication failures
- Token cleanup on logout
- Protected route wrapper for admin pages
- Real-time user profile display with role information (superuser status)

### Development and Build System

**Development Setup**: Vite development server with hot module replacement, React Fast Refresh, and TypeScript checking. Custom Replit integration for development environment support.

**Build Process**: Vite handles frontend builds with TypeScript compilation, while esbuild bundles the Node.js backend for production deployment.

**Code Organization**: Monorepo structure with shared TypeScript definitions between frontend and backend, enabling type safety across the full stack.

## External Dependencies

### Database Services
- **Neon Database**: Serverless PostgreSQL database service (@neondatabase/serverless)
- **Drizzle ORM**: Type-safe database toolkit with PostgreSQL dialect support

### UI and Component Libraries
- **Radix UI**: Comprehensive collection of low-level UI primitives for building design systems
- **Tailwind CSS**: Utility-first CSS framework for styling
- **Lucide React**: Icon library providing consistent iconography

### State Management and Data Fetching
- **TanStack Query**: Powerful data synchronization library for React applications
- **React Hook Form**: Performant forms library with easy validation

### Development Tools
- **Vite**: Fast build tool and development server with React plugin support
- **TypeScript**: Static type checking for enhanced developer experience
- **ESBuild**: Fast JavaScript bundler for production builds

### Validation and Schema
- **Zod**: TypeScript-first schema validation library
- **Drizzle-Zod**: Integration between Drizzle ORM and Zod for schema validation

### Utilities and Helpers
- **date-fns**: Modern JavaScript date utility library
- **clsx & tailwind-merge**: Utility functions for conditional CSS class management
- **class-variance-authority**: Tool for creating component variant APIs