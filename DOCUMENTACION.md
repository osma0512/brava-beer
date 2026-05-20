#  Documentación Completa - Brava Beer

##  Tabla de Contenidos
1. [Descripción General](#descripción-general)
2. [Ejecución en Localhost](#ejecución-en-localhost)
3. [Estructura del Proyecto](#estructura-del-proyecto)
4. [Base de Datos](#base-de-datos)
5. [Autenticación y Seguridad](#autenticación-y-seguridad)
6. [Guía de Uso](#guía-de-uso)
7. [Funcionalidades Detalladas](#funcionalidades-detalladas)
8. [API Endpoints](#api-endpoints)
9. [Diagramas del Sistema](#diagramas-del-sistema)
10. [Troubleshooting](#troubleshooting)

---

##  Descripción General

**Brava Beer** es una aplicación web full-stack para la gestión de inventario de una cervecería artesanal. Permite a administradores gestionar productos, usuarios y ver estadísticas, mientras que los usuarios regulares pueden ver el catálogo de cervezas disponibles.

### Stack Tecnológico:
- **Frontend:** React 18 + Vite + TailwindCSS + Framer Motion
- **Backend:** Node.js + Express.js
- **Base de Datos:** MySQL 8.0
- **Autenticación:** JWT (JSON Web Tokens)
- **Protección de Contraseñas:** Bcryptjs

---

## Arquitectura y Modelo
- Se usa una arquitectura **cliente-servidor**.
- El frontend es una **SPA** con React + Vite y consume una API remota.
- El backend es una **API RESTful** construida con Express que responde JSON.
- El flujo principal es: `Frontend -> API /api -> Base de Datos`.
- Las rutas principales son:
  - `/api/auth` para login/registro/perfil
  - `/api/beers` para inventario y datos de cervezas
  - `/api/orders` para pedidos
  - `/api/inventory` para gestión de módulos, recepción, transferencias y pérdidas (disponible para `INVENTORY_MANAGER` y `ADMIN`)
- El backend sigue un patrón en capas:
  1. **Rutas** (`routes/`)
  2. **Controladores** (`controllers/`)
  3. **Middleware** (`middleware/`)
  4. **Datos** (MySQL vía `db.js`)
- La autenticación se hace con **JWT** y los tokens se envían en el header `Authorization: Bearer <token>`.
- Hay control de acceso adicional para administradores con el middleware `authorizeAdmin()`.

### Modelo de Autenticación
- Los usuarios se registran con email y contraseña.
- La contraseña se guarda como hash con `bcryptjs`.
- El backend genera un token JWT firmado con `JWT_SECRET`.
- El frontend guarda el token en `localStorage` y lo reusa en cada petición.

### Roles y gestión de inventario
- El sistema soporta tres roles: `ADMIN`, `USER` e `INVENTORY_MANAGER`.
- `ADMIN` controla usuarios, productos y pedidos.
- `USER` puede navegar el catálogo, crear pedidos y ver su historial.
- `INVENTORY_MANAGER` gestiona recepción, transferencias, stock por módulo y pérdidas.
- El inventario se mantiene a nivel global en `beers.stock` y a nivel de módulo en `module_inventory`.
- Los movimientos se registran en `inventory_transfers` para auditar recepción, transferencia, venta y pérdida.

### Diagramas del Sistema
#### 1. Diagrama de Componentes
```mermaid
classDiagram
    class Frontend {
        +React
        +Vite
        +Tailwind
        +React Router
        +axios
    }
    class Backend {
        +Express
        +JWT
        +Routes
        +Controllers
    }
    class Database {
        +MySQL
        +users
        +beers
        +orders
    }

    Frontend --> Backend : "Llama a API REST"
    Backend --> Database : "Lee/Escribe datos"
```

#### 2. Diagrama de Secuencia (Login + Petición de Cervezas)
```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant Backend
    participant Database

    User->>Frontend: ingresa email/password
    Frontend->>Backend: POST /api/auth/login
    Backend->>Database: SELECT user by email
    Database-->>Backend: devuelve usuario hash
    Backend->>Backend: verifica contraseña y genera JWT
    Backend-->>Frontend: token + datos de usuario
    Frontend->>Frontend: guarda token en localStorage
    Frontend->>Backend: GET /api/beers (Bearer token)
    Backend->>Database: SELECT beers
    Database-->>Backend: devuelve lista de cervezas
    Backend-->>Frontend: JSON con cervezas
```

#### 3. Diagrama de Despliegue
```mermaid
flowchart LR
    Browser[Frontend React]
    Backend[API Express]
    Database[MySQL]
    Storage[Uploads / Static Files]

    Browser -->|HTTP/HTTPS| Backend
    Backend -->|SQL| Database
    Backend -->|Serves| Storage
```

#### 4. Diagrama ER de la Base de Datos
```mermaid
erDiagram
    USERS {
        INT id PK
        VARCHAR name
        VARCHAR email
        VARCHAR password
        ENUM role
        TIMESTAMP created_at
    }
    BEERS {
        INT id PK
        VARCHAR name
        TEXT description
        VARCHAR type
        FLOAT abv
        DECIMAL price
        INT stock
        BOOLEAN available
    }
    ORDERS {
        INT id PK
        INT user_id FK
        DECIMAL total
        TIMESTAMP created_at
    }
    ORDER_ITEMS {
        INT id PK
        INT order_id FK
        INT beer_id FK
        INT quantity
        DECIMAL price
    }

    USERS ||--o{ ORDERS : "realiza"
    ORDERS ||--o{ ORDER_ITEMS : "contiene"
    BEERS ||--o{ ORDER_ITEMS : "incluye"
```

---

##  Por qué se usa Node.js y qué hace cada carpeta

### ¿Por qué Node.js?
Node.js se utilizó porque permite escribir el backend en el mismo lenguaje que el frontend: JavaScript. Esto hace el proyecto más coherente y acelera el desarrollo al reducir la cantidad de contextos de programación necesarios.

Además, Node.js ofrece:
- un motor rápido y liviano para manejar muchas conexiones simultáneas,
- un modelo de E/S asíncrono que evita bloqueos en el servidor,
- un ecosistema muy maduro de paquetes (`express`, `mysql2`, `jsonwebtoken`, `bcryptjs`).

### ¿Para qué se usa Node.js en este proyecto?
- Servir la API REST que atiende las solicitudes del frontend.
- Gestionar autenticación con JWT y autorización de usuarios.
- Validar datos de entrada y manejar respuestas JSON.
- Conectarse a MySQL y ejecutar consultas SQL.
- Procesar middleware y rutas de forma modular.

### Por qué existen estas carpetas
- `backend/`: aloja el servidor, la API y la lógica de negocio.
- `backend/routes/`: define las rutas y los endpoints disponibles.
- `backend/controllers/`: contiene la lógica que ejecuta cada ruta.
- `backend/middleware/`: agrupa la seguridad, autenticación y autorización.
- `backend/sql/`: guarda el esquema y scripts para crear/inicializar la base de datos.
- `backend/uploads/`: sirve como repositorio de archivos estáticos subidos.
- `frontend/`: contiene la aplicación React que interactúa con la API.
- `frontend/src/`: incluye el código fuente principal de la aplicación.
- `frontend/src/utils/`: organiza utilidades compartidas como el cliente HTTP y el estado de autenticación.
- `frontend/src/components/`: componentes reutilizables y elementos de interfaz.
- `frontend/src/pages/`: páginas completas asociadas a cada ruta.

Esta estructura permite que el frontend y el backend crezcan de forma ordenada, facilita el mantenimiento y separa claramente las responsabilidades entre interfaz, lógica de negocio y acceso a datos.

---

##  Ejecución en Localhost

### Requisitos Previos:
- **Node.js 18+** instalado ([descargar](https://nodejs.org))
- **MySQL 8.0+** instalado y ejecutándose ([descargar](https://dev.mysql.com/downloads/mysql/))
- **npm** (incluido con Node.js)
- Puerto **3306** disponible (MySQL)
- Puerto **4000** disponible (Backend)
- Puerto **5173** disponible (Frontend)

### Paso 1: Clonar/Descargar el Proyecto
```bash
cd "ruta/del/proyecto"
```

### Paso 2: Instalar Dependencias del Backend
```bash
cd backend
npm install
```

### Paso 3: Configurar Variables de Entorno (Backend)

Crear archivo `backend/.env`:
```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=brava_beer
JWT_SECRET=SuperSecret123!
NODE_ENV=development
```

**Notas:**
- `DB_PASSWORD` vacío significa acceso sin contraseña (MySQL por defecto)
- Si tu MySQL tiene contraseña, reemplaza con tu contraseña
- `JWT_SECRET` es la clave para firmar tokens

### Paso 4: Inicializar Base de Datos

Desde la carpeta `backend`, ejecutar:
```bash
node init-db.js
```

Este comando:
- Crea la base de datos `brava_beer` si no existe
- Crea todas las tablas (users, beers, inventory_logs)
- Inserta datos de prueba (1 admin + 10 cervezas)

### Paso 5: Iniciar Backend

Desde la carpeta `backend`:
```bash
npm start
```

Verás:
```
nodemon ./server.js
Server running on http://localhost:4000
```

### Paso 6: Configurar Frontend

En carpeta `frontend`, crear `frontend/.env.local`:
```env
VITE_API_BASE_URL=http://localhost:4000
```

### Paso 7: Instalar Dependencias del Frontend
```bash
cd ../frontend
npm install
```

### Paso 8: Iniciar Frontend

```bash
npm run dev
```

Verás:
```
VITE v5.4.21 ready in XXX ms

➜  Local:   http://localhost:5173/
```

### Paso 9: Abrir en Navegador

Abre **http://localhost:5173** en tu navegador

---

##  Estructura del Proyecto

```
Inventario Beer/
├── backend/
│   ├── .env                          # Variables de entorno (crear)
│   ├── package.json                  # Dependencias backend
│   ├── server.js                     # Servidor Express principal
│   ├── db.js                         # Pool de conexiones MySQL
│   ├── init-db.js                    # Script para inicializar BD
│   │
│   ├── middleware/
│   │   └── auth.js                   # Middleware de JWT
│   │
│   ├── controllers/
│   │   ├── authController.js         # Lógica de login/registro
│   │   └── beerController.js         # Lógica de cervezas
│   │
│   ├── routes/
│   │   ├── auth.js                   # Rutas de autenticación
│   │   └── beers.js                  # Rutas de cervezas
│   │
│   └── sql/
│       └── init.sql                  # Schema y datos iniciales
│
├── frontend/
│   ├── .env.local                    # Variables de entorno (crear)
│   ├── package.json                  # Dependencias frontend
│   ├── vite.config.js                # Configuración Vite
│   ├── tailwind.config.js            # Configuración TailwindCSS
│   ├── index.html                    # Punto de entrada HTML
│   │
│   ├── src/
│   │   ├── App.jsx                   # Router principal
│   │   ├── main.jsx                  # Entrada React
│   │   ├── index.css                 # Estilos globales
│   │   │
│   │   ├── utils/
│   │   │   ├── api.js                # Cliente Axios configurado
│   │   │   └── auth.jsx              # Context de autenticación
│   │   │
│   │   ├── components/
│   │   │   ├── ProtectedRoute.jsx    # Guard de rutas protegidas
│   │   │   └── AdminLayout.jsx       # Layout del panel admin
│   │   │
│   │   └── pages/
│   │       ├── LoginPage.jsx         # Página de login
│   │       ├── RegisterPage.jsx      # Página de registro
│   │       ├── CatalogPage.jsx       # Catálogo público
│   │       ├── AdminDashboardPage.jsx# Dashboard con estadísticas
│   │       ├── AdminProductsPage.jsx # Gestión de inventario
│   │       ├── AdminUsersPage.jsx    # Listado de usuarios
│   │       └── NotFoundPage.jsx      # Página 404
│   │
│   └── public/                       # Archivos estáticos

```

---

##  Base de Datos

### Esquema de Tablas

#### Tabla: `users`
```sql
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,        -- Hash bcrypt
  role ENUM('ADMIN', 'USER', 'INVENTORY_MANAGER') DEFAULT 'USER',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**Campos:**
- `id`: Identificador único
- `name`: Nombre completo del usuario
- `email`: Correo único (usado para login)
- `password`: Contraseña hasheada con bcryptjs
- `role`: Rol del usuario (ADMIN, USER o INVENTORY_MANAGER)
- `created_at`: Fecha de creación automática

**Datos Iniciales:**
```
Usuario Admin:
- Email: admin@bravabeer.com
- Contraseña: Admin123*
- Rol: ADMIN

Usuario Inventario:
- Email: inventory@bravabeer.com
- Contraseña: Admin123*
- Rol: INVENTORY_MANAGER

Usuarios de Prueba:
- Otros usuarios registrados por ti
```

#### Tabla: `beers`
```sql
CREATE TABLE beers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  type VARCHAR(50),                      -- Ej: Lager, IPA, Stout
  abv DECIMAL(4, 2),                     -- Alcohol by Volume
  price DECIMAL(10, 2),
  stock INT DEFAULT 0,
  image VARCHAR(255),                    -- URL de imagen
  available TINYINT(1) DEFAULT 1,        -- 1 = disponible, 0 = no disponible
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

#### Tabla: `modules`
```sql
CREATE TABLE modules (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

#### Tabla: `module_inventory`
```sql
CREATE TABLE module_inventory (
  id INT AUTO_INCREMENT PRIMARY KEY,
  module_id INT NOT NULL,
  beer_id INT NOT NULL,
  stock INT DEFAULT 0,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

#### Tabla: `inventory_transfers`
```sql
CREATE TABLE inventory_transfers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  from_module INT DEFAULT NULL,
  to_module INT DEFAULT NULL,
  beer_id INT NOT NULL,
  quantity INT NOT NULL,
  transfer_type ENUM('INCOMING', 'TRANSFER', 'SALE', 'LOSS', 'RESTOCK') NOT NULL,
  note VARCHAR(255) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**Campos:**
- `id`: Identificador único
- `name`: Nombre de la cerveza
- `description`: Descripción y notas de sabor
- `type`: Estilo (Lager, IPA, Stout, etc.)
- `abv`: Porcentaje de alcohol (Ej: 4.8%)
- `price`: Precio en dólares (Ej: 4.90)
- `stock`: Cantidad disponible en inventario
- `image`: URL de imagen (Unsplash)
- `available`: Disponibilidad pública (1=sí, 0=no)
- `created_at`: Fecha de creación

**Cervezas Iniciales (10 productos):**
1. Golden Lager - 4.8% ABV - $4.90 - Stock: 24
2. Brava IPA - 6.8% ABV - $6.50 - Stock: 12
3. Stout Noche - 7.2% ABV - $7.20 - Stock: 8
4. Pale Ale - 5.5% ABV - $5.50 - Stock: 15
5. Pilsner Premium - 4.9% ABV - $5.20 - Stock: 20
6. Sour Berry - 4.2% ABV - $6.00 - Stock: 10
7. Porter Oscuro - 6.5% ABV - $6.80 - Stock: 5
8. NE IPA New England - 6.2% ABV - $7.00 - Stock: 8
9. Blonde Ale - 4.5% ABV - $4.70 - Stock: 18
10. Barley Wine - 10.0% ABV - $12.00 - Stock: 3

#### Tabla: `inventory_logs`
```sql
CREATE TABLE inventory_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  beer_id INT NOT NULL,
  action VARCHAR(50),                    -- 'ENTRADA', 'SALIDA', 'AJUSTE'
  change_amount INT,                     -- Cantidad agregada/restada
  note VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (beer_id) REFERENCES beers(id)
);
```

**Campos:**
- `id`: Identificador único
- `beer_id`: Referencia a la cerveza
- `action`: Tipo de movimiento (ENTRADA/SALIDA/AJUSTE)
- `change_amount`: Cantidad del movimiento
- `note`: Nota adicional
- `created_at`: Fecha del movimiento

**Propósito:** Llevar historial de cambios en inventario

### Relaciones
```
users (1) ←→ (N) inventory_logs [No directo, pero a través de beers]
beers (1) ←→ (N) inventory_logs
```

### Acceso a Base de Datos

**Línea de Comandos (MySQL CLI):**
```bash
mysql -u root
# Si tiene contraseña:
mysql -u root -p
```

**Dentro de MySQL:**
```sql
USE brava_beer;
SELECT * FROM users;
SELECT * FROM beers;
SELECT * FROM inventory_logs;
```

---

##  Autenticación y Seguridad

### Sistema de Autenticación (JWT)

**Flujo de Login:**
1. Usuario ingresa email y contraseña
2. Backend verifica email existe en base de datos
3. Backend compara contraseña con hash bcryptjs
4. Si es correcto, genera JWT token con payload: `{id, role}`
5. Token se envía al frontend y guarda en `localStorage` como `brava_token`
6. Token expira en 12 horas
7. En cada petición, el frontend envía: `Authorization: Bearer {token}`

**Estructura del Token JWT:**
```
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.
{
  "id": 1,
  "role": "ADMIN",
  "iat": 1715497200,
  "exp": 1715540400
}.
[firma_criptografica]
```

### Protección de Contraseñas

- Las contraseñas se hashean con **bcryptjs** (salt rounds: 10)
- Nunca se guardan en texto plano
- Mínimo requerido: 8 caracteres

### Roles y Permisos

| Acción | USER | ADMIN |
|--------|------|-------|
| Ver catálogo | ✅ | ✅ |
| Ver perfil | ✅ | ✅ |
| Crear cerveza | ❌ | ✅ |
| Editar cerveza | ❌ | ✅ |
| Eliminar cerveza | ❌ | ✅ |
| Ajustar stock | ❌ | ✅ |
| Ver dashboard | ❌ | ✅ |
| Ver usuarios | ❌ | ✅ |
| Ver logs | ❌ | ✅ |

### Middleware de Autenticación

**archivo: `backend/middleware/auth.js`**

```javascript
authenticate(req, res, next)
// Valida que exista token Bearer válido
// Extrae usuario del JWT
// Continúa si es válido

authorizeAdmin(req, res, next)
// Verifica que req.user.role === 'ADMIN'
// Rechaza si no es admin
```

---

## Guía de Uso

### Flujo 1: Registro de Nuevo Usuario

1. **Abre http://localhost:5173**
2. **Haz clic en "Registrarse"** (si no hay login automático)
3. **Completa el formulario:**
   - Nombre: Tu nombre completo (mín. 3 caracteres)
   - Email: Tu correo (formato válido)
   - Contraseña: Mín. 8 caracteres
4. **Haz clic en "Crear Cuenta"**
5. **Verás "Registro exitoso"** y serás redirigido al catálogo

**La contraseña se hashea automáticamente** antes de guardar en BD

### Flujo 2: Login con Cuenta Existente

1. **Abre http://localhost:5173/login**
2. **Ingresa credenciales:**
   - Admin: `admin@bravabeer.com` / `Admin123*`
   - Usuario normal: Tu email y contraseña registrada
3. **Haz clic en "Iniciar sesión"**
4. Si es **ADMIN**: Irá al dashboard del panel
5. Si es **USER**: Irá al catálogo público

**El token se guarda automáticamente** para mantener sesión abierta

### Flujo 3: Explorar Catálogo (Usuario)

1. Desde el catálogo en http://localhost:5173/catalog
2. **Busca** cervezas por nombre (campo de búsqueda)
3. **Filtra** por estilo (Lager, IPA, Stout, etc.)
4. Ve **stock disponible** y **precio** de cada cerveza
5. Haz clic en **"Cerrar sesión"** para logout

### Flujo 4: Panel de Admin

**Acceso:** Solo con email/contraseña admin

#### 4.1 Dashboard (Estadísticas)
- Abre http://localhost:5173/admin/dashboard
- Ve gráfico de inventario por cerveza
- Estadísticas: Total productos, agotados, bajo stock, usuarios

#### 4.2 Gestión de Inventario
- Abre http://localhost:5173/admin/products
- **Ve tabla** de todas las cervezas

**Crear Nueva Cerveza:**
1. Rellena formulario en la tabla
2. Campos: Nombre, Descripción, Tipo, ABV, Precio, Stock, URL Imagen
3. Haz clic en "Agregar"

**Editar Cerveza:**
1. Haz clic en botón "Editar"
2. Modifica los datos
3. Haz clic en "Guardar"

**Eliminar Cerveza:**
1. Haz clic en botón "Eliminar"
2. Confirma eliminación

**Ajustar Stock:**
1. Usa formulario "Ajustar Stock"
2. Selecciona cerveza
3. Ingresa cantidad a agregar/restar
4. Haz clic en "Actualizar"

#### 4.3 Usuarios
- Ve lista de todos los usuarios registrados
- Email, nombre, rol, fecha de registro

#### 4.4 Logs de Inventario
- Historial de todos los cambios de stock
- Qué cerveza se modificó, cuándo y por cuánto

---

##  Funcionalidades Detalladas

### Backend

#### 1. Autenticación
**Archivo:** `backend/controllers/authController.js`

**register()**
- Valida datos: nombre (3+ chars), email (formato), password (8+ chars)
- Hashea contraseña con bcryptjs
- Crea usuario nuevo con rol "USER"
- Retorna token JWT y datos del usuario

**login()**
- Verifica email existe en BD
- Compara contraseña ingresada vs hash guardado
- Genera token JWT válido 12 horas
- Retorna token y datos del usuario

**profile()**
- Retorna datos del usuario autenticado
- Usado para verificar sesión

#### 2. Gestión de Cervezas
**Archivo:** `backend/controllers/beerController.js`

**getBeers()**
- Lista todas las cervezas
- Filtros opcionales: type, search (nombre/descripción), available
- Retorna array con todas las cervezas

**getBeerById()**
- Retorna detalles de una cerveza específica
- Por ID

**createBeer()**
- Crea nueva cerveza
- Solo admin
- Valida todos los campos
- Inserta en tabla `beers`

**updateBeer()**
- Modifica datos de cerveza existente
- Solo admin
- Crea entrada en `inventory_logs` si stock cambia

**deleteBeer()**
- Elimina cerveza de inventario
- Solo admin
- Elimina también sus logs

**updateStock()**
- Modifica cantidad en stock
- Crea entrada en `inventory_logs` con detalles
- Solo admin
- Calcula automáticamente "disponible"

**getStats()**
- Retorna estadísticas del dashboard:
  - Cantidad total de productos
  - Productos agotados (stock = 0)
  - Productos con bajo stock (stock ≤ 5)
  - Cantidad de usuarios registrados
  - Ventas simuladas

**getUsers()**
- Lista todos los usuarios
- Solo admin

**getInventoryLogs()**
- Lista historial completo de cambios
- Solo admin

### Frontend

#### 1. Autenticación (Context React)
**Archivo:** `frontend/src/utils/auth.jsx`

**AuthProvider**
- Envuelve toda la app
- Mantiene estado global: usuario, token, loading

**useAuth() Hook**
- Usado en cualquier componente para acceder a:
  - `user`: Datos del usuario autenticado
  - `login()`: Función para iniciar sesión
  - `logout()`: Función para cerrar sesión
  - `register()`: Función para registrarse
  - `loading`: Boolean indicando si se está cargando

**Auto-login en Carga:**
- Al recargar página, verifica si hay token en localStorage
- Si existe, restaura sesión automáticamente

#### 2. Rutas Protegidas
**Archivo:** `frontend/src/components/ProtectedRoute.jsx`

- Valida que usuario esté autenticado
- Valida rol requerido (si aplica)
- Redirige a login si no está autenticado
- Redirige a catálogo si no tiene permisos

#### 3. Cliente HTTP
**Archivo:** `frontend/src/utils/api.js`

- Usa Axios para peticiones HTTP
- Automáticamente agrega `Authorization: Bearer {token}` a headers
- Apunta a http://localhost:4000/api
- Maneja errores globales

#### 4. Componentes Principales

**LoginPage.jsx**
- Formulario de inicio de sesión
- Valida email y contraseña
- Muestra credenciales admin como ayuda
- Redirige a dashboard (admin) o catálogo (user)

**RegisterPage.jsx**
- Formulario de registro
- Valida: nombre, email, contraseña
- Crea nuevo usuario automáticamente
- Realiza login automático después de registro

**CatalogPage.jsx**
- Listado públi con búsqueda y filtros
- Permite usuarios ver disponibilidad
- Botón para cerrar sesión

**AdminDashboardPage.jsx**
- Gráfico de inventario (Recharts)
- Estadísticas clave
- Solo accesible por admin

**AdminProductsPage.jsx**
- Tabla de todas las cervezas
- Formularios para CRUD (Crear, Leer, Actualizar, Eliminar)
- Ajuste rápido de stock
- Solo accesible por admin

**AdminUsersPage.jsx**
- Listado de usuarios registrados
- Información: nombre, email, rol, fecha
- Solo accesible por admin

**AdminLayout.jsx**
- Sidebar con menú de navegación
- Links a: Dashboard, Inventario, Usuarios
- Información del usuario actual
- Botón logout

---

## 🔌 API Endpoints

### Base URL
```
http://localhost:4000/api
```

### Autenticación

#### POST `/auth/register`
**Registrar nuevo usuario**

Request:
```json
{
  "name": "Juan Pérez",
  "email": "juan@example.com",
  "password": "Segura123*"
}
```

Response (201):
```json
{
  "user": {
    "id": 3,
    "name": "Juan Pérez",
    "email": "juan@example.com",
    "role": "USER"
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

#### POST `/auth/login`
**Iniciar sesión**

Request:
```json
{
  "email": "admin@bravabeer.com",
  "password": "Admin123*"
}
```

Response (200):
```json
{
  "user": {
    "id": 1,
    "name": "Brava Admin",
    "email": "admin@bravabeer.com",
    "role": "ADMIN"
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

#### GET `/auth/me`
**Obtener perfil del usuario actual**

Header: `Authorization: Bearer {token}`

Response (200):
```json
{
  "id": 1,
  "name": "Brava Admin",
  "email": "admin@bravabeer.com",
  "role": "ADMIN"
}
```

### Cervezas (Públicas)

#### GET `/beers`
**Listar todas las cervezas**

Query Parameters:
- `search`: Buscar por nombre/descripción (opcional)
- `type`: Filtrar por tipo (opcional)
- `available`: true/false (opcional)

Response (200):
```json
[
  {
    "id": 1,
    "name": "Golden Lager",
    "description": "Cerveza clara, refrescante",
    "type": "Lager",
    "abv": 4.8,
    "price": "4.90",
    "stock": 24,
    "image": "https://images.unsplash.com/...",
    "available": 1
  },
  ...
]
```

#### GET `/beers/:id`
**Obtener detalles de una cerveza**

Response (200):
```json
{
  "id": 1,
  "name": "Golden Lager",
  ...
}
```

### Cervezas (Admin Only)

#### POST `/beers`
**Crear nueva cerveza**

Headers: `Authorization: Bearer {admin_token}`

Request:
```json
{
  "name": "Nueva IPA",
  "description": "Sabor intenso a lúpulo",
  "type": "IPA",
  "abv": 6.5,
  "price": 6.50,
  "stock": 15,
  "image": "https://images.unsplash.com/...",
  "available": 1
}
```

Response (201):
```json
{
  "id": 11,
  "name": "Nueva IPA",
  ...
}
```

#### PUT `/beers/:id`
**Actualizar cerveza**

Headers: `Authorization: Bearer {admin_token}`

Request:
```json
{
  "name": "Nueva IPA",
  "price": 7.00,
  "stock": 12
}
```

Response (200):
```json
{ "message": "Cerveza actualizada" }
```

#### DELETE `/beers/:id`
**Eliminar cerveza**

Headers: `Authorization: Bearer {admin_token}`

Response (200):
```json
{ "message": "Cerveza eliminada" }
```

#### PUT `/beers/:id/stock`
**Ajustar stock de una cerveza**

Headers: `Authorization: Bearer {admin_token}`

Request:
```json
{
  "change": 5,
  "note": "Reabastecimiento"
}
```

Response (200):
```json
{ "message": "Stock actualizado", "newStock": 20 }
```

### Admin Dashboard

#### GET `/beers/admin/stats`
**Obtener estadísticas**

Headers: `Authorization: Bearer {admin_token}`

Response (200):
```json
{
  "totalProducts": 10,
  "outOfStock": 0,
  "lowStock": 2,
  "totalUsers": 5,
  "simulatedSales": 0
}
```

#### GET `/beers/admin/users`
**Listar todos los usuarios**

Headers: `Authorization: Bearer {admin_token}`

Response (200):
```json
[
  {
    "id": 1,
    "name": "Brava Admin",
    "email": "admin@bravabeer.com",
    "role": "ADMIN",
    "created_at": "2026-05-12T00:00:00Z"
  },
  ...
]
```

#### GET `/beers/admin/inventory-logs`
**Obtener historial de cambios de inventario**

Headers: `Authorization: Bearer {admin_token}`

Response (200):
```json
[
  {
    "id": 1,
    "beer_id": 2,
    "action": "AJUSTE",
    "change_amount": 5,
    "note": "Reabastecimiento",
    "created_at": "2026-05-12T06:30:00Z"
  },
  ...
]
```

---

## 🐛 Troubleshooting

### Error: "Unknown database 'brava_beer'"

**Causa:** Base de datos no existe

**Solución:**
```bash
cd backend
node init-db.js
```

### Error: "connect ECONNREFUSED 127.0.0.1:3306"

**Causa:** MySQL no está ejecutándose

**Solución:**
```bash
# Windows
net start MySQL80
# o abre Services y busca MySQL80
```

### Error: "secretOrPrivateKey must have a value"

**Causa:** Variable `JWT_SECRET` no está definida en `.env`

**Solución:**
```env
# backend/.env
JWT_SECRET=SuperSecret123!
```

### Error: "Credenciales incorrectas" al login

**Causa:** Email o contraseña incorrectos

**Solución:**
```
Admin:
- Email: admin@bravabeer.com
- Contraseña: Admin123*
```

### Error: "Cannot find module 'express'"

**Causa:** Dependencias no instaladas

**Solución:**
```bash
cd backend
npm install
```

### Error: "VITE_API_BASE_URL is not defined"

**Causa:** Variable de entorno no configurada

**Solución:**
```env
# frontend/.env.local
VITE_API_BASE_URL=http://localhost:4000
```

### Error: "JSX syntax extension is not currently enabled"

**Causa:** Archivo `.jsx` no puede contener JSX

**Solución:** Renombra archivo a `.jsx`

### Error: "beer.price.toFixed is not a function"

**Causa:** MySQL retorna precio como string

**Solución:** Usa `Number(beer.price).toFixed(2)`

### Error: "Token expired" después de 12 horas

**Causa:** Tokens JWT expiran después de 12 horas

**Solución:** Vuelve a iniciar sesión

### Puerto ya en uso

Si puerto 5173, 4000 ó 3306 está en uso:

```bash
# Ver qué programa usa el puerto (Windows)
netstat -ano | findstr :5173

# Cambiar puerto en .env o vite.config.js
```

### CORS Error en Frontend

**Causa:** Backend no permite requests desde frontend

**Solución:** Verifica `backend/server.js`:
```javascript
app.use(cors({
  origin: true,
  credentials: true
}));
```

---

##  Ejemplos de Uso Práctico

### Ejemplo 1: Crear Admin Manualmente

```sql
USE brava_beer;

-- Generar hash bcrypt para contraseña "Admin123*"
-- (Usa: bcryptjs en node)

INSERT INTO users (name, email, password, role) VALUES (
  'Nuevo Admin',
  'neoadmin@bravabeer.com',
  '$2a$10$...',  -- hash bcrypt aquí
  'ADMIN'
);
```

### Ejemplo 2: Ver Cervezas con Bajo Stock

```sql
SELECT * FROM beers WHERE stock <= 5 ORDER BY stock ASC;
```

### Ejemplo 3: Historial de Cambios de Stock

```sql
SELECT 
  b.name,
  il.action,
  il.change_amount,
  il.note,
  il.created_at
FROM inventory_logs il
JOIN beers b ON il.beer_id = b.id
ORDER BY il.created_at DESC
LIMIT 20;
```

### Ejemplo 4: Crear Cerveza Vía API

```bash
curl -X POST http://localhost:4000/api/beers \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Cerveza Nueva",
    "description": "Nueva cerveza",
    "type": "IPA",
    "abv": 6.8,
    "price": 7.50,
    "stock": 20,
    "image": "https://...",
    "available": 1
  }'
```

---

## Checklist de Verificación

- [ ] Node.js 18+ instalado
- [ ] MySQL ejecutándose
- [ ] Base de datos inicializada (`node init-db.js`)
- [ ] Variables de entorno configuradas (`.env` y `.env.local`)
- [ ] Backend ejecutándose en puerto 4000
- [ ] Frontend ejecutándose en puerto 5173
- [ ] Puedes acceder a http://localhost:5173
- [ ] Login funciona con admin@bravabeer.com
- [ ] Dashboard muestra 10 cervezas
- [ ] Puedes crear un nuevo usuario
- [ ] Puedes ver catálogo como usuario regular

---

## Resumen Rápido

| Componente | Responsabilidad | Tecnología |
|-----------|-----------------|-----------|
| Frontend | Interfaz de usuario | React + Vite |
| Backend | Lógica de negocio y API | Express.js |
| Base de Datos | Almacenamiento persistente | MySQL |
| Autenticación | Control de acceso | JWT |
| Seguridad | Protección de contraseñas | Bcryptjs |

**Con esta documentación ya tienes todo lo que necesitas para ejecutar, usar y entender completamente Brava Beer.** 
