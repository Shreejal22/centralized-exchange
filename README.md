# Centralized Exchange

A full-stack crypto exchange demo with a Java Spring Boot backend and a Vite + React frontend.

## Status

The backend core is now functionally validated for the exchange flow:
- wallet creation and balance initialization
- balance credit/debit logic
- matching engine settlement
- deposits and withdrawals
- Merkle proof generation and proof publication flow

## Quick Start

1. Copy `.env.example` to `.env` and fill in the required secrets.
2. Start the local dependencies with Docker Compose:
   `docker compose up -d`
3. Run the backend:
   `cd backend && ./mvnw spring-boot:run`
4. Run the frontend:
   `cd frontend && npm install && npm run dev`

## Configuration

The app uses environment variables with property placeholders in `backend/src/main/resources/application.properties`. This keeps secrets out of source control and makes the project easier to run in different environments.

## Important Note

This is still a showcase/exploration project, not a production exchange. The code is suitable for a serious resume project and technical demo, but it still needs hardening before real-money deployment.
