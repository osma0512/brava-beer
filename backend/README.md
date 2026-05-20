# Brava Beer Backend

API REST para Brava Beer con autenticación JWT y gestión de inventario.

## Configuración

1. Copia `.env.example` como `.env`.
2. Ajusta los valores de MySQL.
3. Importa el archivo `sql/init.sql` en tu servidor MySQL.

## Scripts

- `npm install` - instalar dependencias.
- `npm run dev` - iniciar el servidor con nodemon.
- `npm start` - iniciar el servidor en producción.

## Rutas relevantes

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `GET /api/beers`
- `POST /api/beers`
- `PUT /api/beers/:id`
- `DELETE /api/beers/:id`
- `PUT /api/beers/:id/stock`
- `GET /api/beers/admin/stats`
- `GET /api/beers/admin/users`
- `GET /api/beers/admin/inventory-logs`
