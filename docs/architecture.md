# Architecture Overview

This document outlines the architectural decisions and patterns implemented in the ShopAssist AI frontend application to ensure maintainability, scalability, and type safety for enterprise deployments.

## Folder Structure

The project has been refactored into a feature-based, scalable architecture inside the `src/` directory. The structure strictly separates concerns:

```
src/
├── components/       # Reusable, stateless, and stateful UI elements
│   ├── landing/      # Landing page specific components
│   ├── layout/       # Structural components (Sidebar, Containers)
│   └── ui/           # Generic UI components (ChatWindow, InsightPanel)
│
├── views/            # Page-level containers handling business logic & state
├── services/         # API interaction and remote data fetching
├── hooks/            # Custom React hooks for shared logic
├── types/            # TypeScript interfaces and global type definitions
├── config/           # Application configurations and constants
├── utils/            # Helper functions and pure utilities
└── lib/              # Core library instantiations (e.g., Axios client)
```

## Separation of Concerns

We strictly adhere to the principle of Separation of Concerns (SoC):
1. **Views (`src/views/`)**: Act as "Smart Components". They connect to services, manage page-level state, and orchestrate layout.
2. **Components (`src/components/`)**: Act as "Dumb Components". They are purely presentational, accepting props and emitting events. They do not know about services or routing.
3. **Services (`src/services/`)**: The only layer permitted to interact with external APIs. 

## Service Layer Design & API Architecture

### Centralized Axios Client (`src/lib/api.ts`)
All outbound HTTP requests route through a single, configured Axios instance (`apiClient`). This centralizes:
- **Default Configurations**: Base URLs and 10s timeouts.
- **Interceptors**: 
  - *Request Interceptor*: Handles token injection securely.
  - *Response Interceptor*: Acts as a global error boundary. It maps HTTP errors (401, 403, 500) into predictable `ErrorResponse` objects.

### Encapsulation
UI views call asynchronous methods on Service classes (e.g., `conversationService.sendMessage()`). The components never handle raw `fetch` requests, `JSON.stringify`, or raw response parsing.

## Type Safety & Contract Enforcement

All API payloads are defined in `src/types/api.ts`.
- We use a generic `ApiResponse<T>` wrapper to ensure a consistent data model.
- Strong types like `ChatRequest` and `ChatResponse` serve as a contract between the frontend and the AI backend.

## Scalability Strategy

This architecture natively supports horizontal scaling of the codebase:
- As new features are added, new Views and Services can be created without bloating existing files.
- The `tsconfig.json` paths (`@/*` mapping to `./src/*`) ensure imports remain clean and uncoupled from deep relative paths (`../../..`).

## Future Expansion Approach

1. **State Management**: The clear boundary at the View layer allows for seamless integration of global state managers (like Zustand or Redux) if prop drilling becomes an issue.
2. **Caching & Optimistic UI**: The abstracted Service layer makes it trivial to wrap API calls in React Query or SWR in the future, providing automatic caching and background revalidation.
3. **Component Library**: The `src/components/ui/` directory can eventually be extracted into a standalone package or heavily integrated with a design system like Radix UI or shadcn/ui.
