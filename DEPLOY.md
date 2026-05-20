# Despliegue del proyecto Brava Beer

## 1. Inicializar Git localmente
En el directorio raíz del proyecto:

```bash
git init
git add .
git commit -m "Initial commit"
```

## 2. Crear el repositorio en GitHub
1. Ve a https://github.com/new
2. Crea un repositorio público o privado, por ejemplo `brava-beer`
3. Copia la URL del repositorio remoto

## 3. Conectar el repo local con GitHub
```bash
git branch -M main
git remote add origin https://github.com/<TU_USUARIO>/brava-beer.git
git push -u origin main
```

## 4. Desplegar el frontend
### Opción recomendada: Vercel
1. Crea una cuenta en https://vercel.com
2. Conecta tu repositorio de GitHub
3. Configura el proyecto:
   - Framework: `Vite`
   - Root Directory: `frontend`
   - Build Command: `npm install && npm run build`
   - Output Directory: `dist`
4. Agrega variable de entorno:
   - `VITE_API_BASE_URL=http://<TU_BACKEND_URL>`

### Alternativa: Netlify
1. Conecta tu repositorio de GitHub
2. Carpeta de build: `frontend`
3. Build command: `npm install && npm run build`
4. Publish directory: `dist`

## 5. Desplegar el backend
### Opción recomendada: Render o Railway
1. Crea cuenta en https://render.com o https://railway.app
2. Conecta tu repositorio de GitHub
3. Configura el servicio Node.js en la carpeta `backend`
4. Build command: `npm install`
5. Start command: `npm start`

## 6. Configurar la base de datos MySQL
Necesitas un MySQL accesible desde el backend.
- En Render/Railway puedes añadir un servicio MySQL.
- O usa un servicio externo de MySQL.

Variables de entorno a configurar en el backend:

```text
DB_HOST=...
DB_PORT=3306
DB_USER=...
DB_PASSWORD=...
DB_NAME=brava_beer
JWT_SECRET=una_palabra_secreta
```

## 7. Inicializar la base de datos
Una vez el backend tenga acceso a la DB, ejecuta:

```bash
cd backend
npm run init-db
```

## 8. Probar en producción
- Accede al frontend desplegado
- Verifica login de `admin@bravabeer.com` y `inventory@bravabeer.com`
- Revisa inventario y flujo de compras

---

Si quieres, puedo ayudarte a escribir el `README.md` final con instrucciones de despliegue y uso.