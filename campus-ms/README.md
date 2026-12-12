# Smart AI Campus Management System (MERN)

## Run locally
```
cd server && cp .env.example .env && npm install && npm run dev
cd client && npm install && npm run dev
```
Client: http://localhost:5173  |  API: http://localhost:5000/api/health

## Structure
- server/ : Express + Mongoose, MVC (config, models, controllers, routes, middleware, services)
- client/ : React + Vite + Tailwind (layout, ui, pages per role, context, api)

Built phase by phase; see the 12-phase plan in the project brief.
