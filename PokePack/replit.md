# Overview

This is a Pokemon Trading Card Game (TCG) pack opening simulator web application. It allows users to browse available card sets, open digital packs to reveal cards, and manage their collection. The application integrates with the Pokemon TCG API to fetch real card data and provides an interactive experience for opening card packs and collecting cards.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React with TypeScript using Vite as the build tool
- **Routing**: Wouter for lightweight client-side routing with hash-based routing support
- **State Management**: TanStack Query for server state management and caching
- **UI Components**: Radix UI primitives with custom Tailwind CSS styling following the shadcn/ui design system
- **Styling**: Tailwind CSS with CSS custom properties for theming, supporting dark mode

## Backend Architecture
- **Framework**: Express.js with TypeScript running on Node.js
- **API Design**: RESTful API endpoints for sets, cards, collection management, and pack opening
- **Data Layer**: In-memory storage implementation with interface abstraction for future database integration
- **Pack Opening Logic**: Simulated pack opening with rarity-based card distribution

## Data Storage Solutions
- **Database ORM**: Drizzle ORM configured for PostgreSQL with schema definitions
- **Current Storage**: Memory-based storage for development/demo purposes
- **Schema Design**: Separate tables for sets, cards, user collections, and pack opening history
- **Session Management**: PostgreSQL session storage using connect-pg-simple

## Authentication and Authorization
- **Simplified Auth**: Uses default user ID for demo purposes
- **Session Storage**: PostgreSQL-backed session storage ready for implementation
- **Future-Ready**: Architecture supports proper user authentication integration

## External Service Integrations
- **Pokemon TCG API**: Primary data source for card sets and card information
- **Neon Database**: Serverless PostgreSQL database service for production data storage
- **Data Transformation**: Custom transformers to convert Pokemon TCG API data to internal schema format

## Key Design Patterns
- **Repository Pattern**: Storage interface abstraction allows switching between memory and database implementations
- **Component Composition**: Reusable UI components built on Radix primitives
- **Hook-based State**: Custom React hooks encapsulate business logic and state management
- **Type Safety**: Full TypeScript implementation with shared types between frontend and backend

## Performance Considerations
- **Lazy Loading**: Components and routes are code-split for optimal loading
- **Query Caching**: TanStack Query handles API response caching and invalidation
- **Image Optimization**: Card images loaded on-demand with proper aspect ratios
- **Batch Operations**: Card creation handled in batches to avoid API rate limits

# External Dependencies

## Core Services
- **Pokemon TCG API**: External API for fetching authentic Pokemon card data and set information
- **Neon Database**: Serverless PostgreSQL hosting for production data persistence

## UI and Styling
- **Radix UI**: Comprehensive component primitives for accessible, unstyled UI components
- **Tailwind CSS**: Utility-first CSS framework for styling and responsive design
- **Lucide React**: Icon library providing consistent iconography

## Development Tools
- **Vite**: Fast build tool and development server with HMR support
- **Drizzle Kit**: Database migration and schema management tool
- **ESBuild**: Fast JavaScript bundler for production builds

## Runtime Dependencies
- **TanStack Query**: Server state management and caching solution
- **Wouter**: Minimal router for single-page application navigation
- **React Hook Form**: Form state management with validation support
- **Date-fns**: Date manipulation and formatting utilities
- **Zod**: Runtime type validation and schema parsing