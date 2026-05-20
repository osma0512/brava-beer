# Brava Beer

Aplicación web full stack para una cervecería artesanal profesional. Incluye autenticación con JWT, dashboard admin, catálogo de cervezas, inventario con logs y gráficos modernos.

## Tecnologías

- Frontend: React + Vite + TailwindCSS + Framer Motion + Recharts
- Backend: Node.js + Express + MySQL
- Autenticación: JWT

## Estructura

- `/frontend` - aplicación React
- `/backend` - servidor Express y conexión MySQL

## Instalación

1. Clona el repositorio.
2. Configura MySQL y crea la base de datos usando `backend/sql/init.sql`.
3. Copia `backend/.env.example` a `backend/.env`.
4. Instala dependencias:
   - `cd backend && npm install`
   - `cd frontend && npm install`
5. Ejecuta el backend:
   - `cd backend && npm run dev`
6. Ejecuta el frontend:
   - `cd frontend && npm run dev`

## Credenciales iniciales

- Email: `admin@bravabeer.com`
- Password: `Admin123*`

## Notas

- El backend usa `JWT_SECRET` y la conexión a MySQL debe estar configurada en `.env`.
- El frontend se comunica con la API a través de `VITE_API_BASE_URL`.
