const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const authRoutes = require('./routes/auth');
const beerRoutes = require('./routes/beers');
const orderRoutes = require('./routes/orders');
const inventoryRoutes = require('./routes/inventory');

dotenv.config();
const app = express();
const PORT = parseInt(process.env.PORT, 10) || 4000;

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use('/api/auth', authRoutes);
app.use('/api/beers', beerRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/inventory', inventoryRoutes);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ message: err.message || 'Server error' });
});

const startServer = (port, attempts = 0) => {
  const server = app.listen(port, () => {
    console.log(`Brava Beer API corriendo en http://localhost:${port}`);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE' && attempts < 5) {
      const nextPort = port + 1;
      console.warn(`Puerto ${port} ocupado. Intentando en ${nextPort}...`);
      setTimeout(() => startServer(nextPort, attempts + 1), 200);
      return;
    }

    console.error('Error al iniciar servidor:', err.message);
    process.exit(1);
  });
};

startServer(PORT);
