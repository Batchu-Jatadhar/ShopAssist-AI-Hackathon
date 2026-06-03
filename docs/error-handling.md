# Production-Grade Error Handling Architecture

## 1. Overview
ShopAssist now features a complete, resilient error-handling architecture designed to prevent application crashes and provide premium, user-friendly feedback. It eliminates the fragile "console.error and silent failure" pattern and replaces it with standard React and Axios best practices.

## 2. Error Boundary Flow (React Render Safety)
To guarantee the application never crashes due to a corrupt component render or bad state:
- **`ErrorBoundary.tsx`**: A custom React Error Boundary wraps the entire application (`app/layout.tsx`).
- **Flow**:
  1. If any child component throws an error during rendering, React triggers `getDerivedStateFromError`.
  2. The crash is caught locally, preventing the entire UI tree from unmounting.
  3. `componentDidCatch` logs the error for future telemetry/monitoring (e.g., Sentry or Datadog).
  4. The user is presented with a premium, glassmorphism-styled Fallback UI featuring an `AlertOctagon` icon and a safe "Try Again" recovery button.

## 3. API Interceptor Flow (Network Safety)
All network requests funnel through the central Axios instance in `src/lib/api.ts`.
- **Flow**:
  1. The API call fails (e.g., the backend goes offline or returns a 500).
  2. The Axios `response` interceptor immediately catches any non-2xx status code.
  3. The error is mapped to a standardized `customError` object with explicit, human-readable messages:
     - `401`: Authentication required
     - `403`: Access denied
     - `404`: Resource not found
     - `429`: Too many requests
     - `>= 500`: Server error
     - `ECONNABORTED / Timeout`: Request timed out
     - `Network Error`: Connection problem
  4. A structured `Promise.reject(customError)` is returned to the calling service, guaranteeing standard formatting.

## 4. User Notification Flow (UI Feedback)
Instead of forcing the user to open Chrome Developer Tools to see what went wrong, API errors are broadcasted via a lightweight, custom Toast context.
- **`ToastProvider.tsx`**: Manages a queue of transient, auto-dismissing notifications.
- **Flow**:
  1. A view (e.g., `ConversationsView`) initiates an API call via a service.
  2. The call fails and the interceptor throws the standardized `customError`.
  3. The `catch` block in the component calls `toast(err.message, "error")`.
  4. A smooth, animated notification slides into the bottom-right corner of the screen, alerting the user to the specific failure ("Connection problem", "Server error", etc.).
  5. The UI executes its safe fallback behavior (e.g., displaying "Error connecting to AI backend." in the chat window rather than crashing or freezing the input loader).

## 5. Recovery Strategy
- **Component Crashes**: The Error Boundary's "Try Again" button forces a local component state reset or full reload, allowing the user to cleanly restart the session.
- **Network Failures**: Transient toasts fade away after 4 seconds. The user can simply click the action button (e.g., "Send Message" or "Refresh") again to retry the operation without the UI locking up. All buttons reset their `isProcessing` / `isLoading` states in a `finally {}` block.
