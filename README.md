# WhatsApp Web Clone — Full-Stack

A WhatsApp Web–style messaging application built with **React 19 + Vite** on the
frontend and **Spring Boot 3 + PostgreSQL** on the backend, with real-time
messaging over **STOMP/WebSocket (SockJS)**.

> ## ⚠️ Read this first — what this package is
>
> This is a **comprehensive architecture + working scaffold**, not a finished,
> production-tested product. It gives you:
>
> - All design docs (`docs/`): architecture, DB schema, REST API, WebSocket
>   events, ER design, component hierarchy, and a development roadmap.
> - The complete enterprise folder structure for both apps.
> - A **runnable foundation**: Spring Boot config, JPA entities, JWT security,
>   WebSocket config, repositories, and representative controllers/services;
>   plus a Vite/React app shell with routing, Redux Toolkit store, an Axios
>   client, a socket service, and key WhatsApp-style UI components.
>
> Files are tagged so you know their state:
> - `[COMPLETE]` — implemented and intended to work as-is.
> - `[SCAFFOLD]` — structure/signatures present; business logic is stubbed and
>   marked with `// TODO:` for you to fill in.
>
> Nothing here has been compiled or run end-to-end in this environment, so treat
> the first `mvn`/`npm` run as the real integration step. The roadmap in
> `docs/ROADMAP.md` lists the order to build things in.

## Tech stack

| Layer      | Choice |
|------------|--------|
| Frontend   | React 19, Vite, React Router, Redux Toolkit, React Query, Axios, Socket via STOMP/SockJS, Tailwind CSS |
| Backend    | Spring Boot 3, Spring Security, JWT, Spring WebSocket (STOMP), JPA/Hibernate, Maven |
| Database   | PostgreSQL |
| Storage    | Local filesystem in dev; `StorageService` abstraction so Cloudinary drops in later |

## Repository layout

```
whatsapp-clone/
├── docs/            # Architecture, DB, API, WebSocket, roadmap (start here)
├── backend/         # Spring Boot service
└── frontend/        # React + Vite client
```

## Quick start

### Prerequisites
- Java 17+, Maven 3.9+
- Node.js 20+, npm
- PostgreSQL 14+

### 1. Database
```bash
createdb whatsapp_clone
# schema is created automatically by Flyway-style migration in
# backend/src/main/resources/db/schema.sql, or by Hibernate ddl-auto in dev.
```

### 2. Backend
```bash
cd backend
# set DB credentials + JWT secret as env vars (see application.yml)
export DB_USERNAME=postgres DB_PASSWORD=postgres
export JWT_SECRET="change-me-to-a-long-random-base64-string"
mvn spring-boot:run
# → http://localhost:8080
```

### 3. Frontend
```bash
cd frontend
npm install
npm run dev
# → http://localhost:5173
```

## Documentation index
1. [Architecture](docs/ARCHITECTURE.md)
2. [Database design & ER](docs/DATABASE.md)
3. [REST API reference](docs/API.md)
4. [WebSocket events & flow](docs/WEBSOCKET.md)
5. [Roadmap & implementation plan](docs/ROADMAP.md)
