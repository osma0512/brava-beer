const pool = require('../db');

const getBeers = async (req, res, next) => {
  try {
    const { type, available, search } = req.query;
    const filters = [];
    const params = [];

    if (type) {
      filters.push('type = ?');
      params.push(type);
    }
    if (available === 'true' || available === 'false') {
      filters.push('available = ?');
      params.push(available === 'true' ? 1 : 0);
    }
    if (search) {
      filters.push('(name LIKE ? OR description LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }

    const query = `SELECT id, name, description, type, abv, price, stock, image, available, created_at FROM beers ${filters.length ? 'WHERE ' + filters.join(' AND ') : ''} ORDER BY available DESC, created_at DESC`;
    const [rows] = await pool.query(query, params);
    return res.json(rows);
  } catch (error) {
    next(error);
  }
};

const getBeerById = async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT id, name, description, type, abv, price, stock, image, available, created_at FROM beers WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: 'Cerveza no encontrada' });
    return res.json(rows[0]);
  } catch (error) {
    next(error);
  }
};

const createBeer = async (req, res, next) => {
  try {
    const { name, description, type, abv, price, stock, image, available } = req.body;
    const [result] = await pool.query(
      'INSERT INTO beers (name, description, type, abv, price, stock, image, available) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [name, description, type, abv, price, stock, image, available ? 1 : 0]
    );
    await pool.query(
      'INSERT INTO inventory_logs (beer_id, action_type, action, change_amount, previous_stock, new_stock, quantity_sold, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [result.insertId, 'RESTOCK', 'Creación de producto', stock, 0, stock, stock, 'Stock inicial al crear una nueva cerveza']
    );
    const [rows] = await pool.query('SELECT * FROM beers WHERE id = ?', [result.insertId]);
    return res.status(201).json(rows[0]);
  } catch (error) {
    next(error);
  }
};

const updateBeer = async (req, res, next) => {
  try {
    const { id } = req.params;
    const fields = [];
    const params = [];

    for (const key of ['name', 'description', 'type', 'abv', 'price', 'stock', 'image']) {
      if (req.body[key] !== undefined) {
        fields.push(`${key} = ?`);
        params.push(req.body[key]);
      }
    }

    if (req.body.available !== undefined) {
      fields.push('available = ?');
      params.push(req.body.available ? 1 : 0);
    }

    if (!fields.length) return res.status(400).json({ message: 'No hay campos para actualizar' });

    params.push(id);
    await pool.query(`UPDATE beers SET ${fields.join(', ')} WHERE id = ?`, params);
    const [rows] = await pool.query('SELECT * FROM beers WHERE id = ?', [id]);
    return res.json(rows[0]);
  } catch (error) {
    next(error);
  }
};

const deleteBeer = async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT id FROM beers WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: 'Cerveza no encontrada' });
    await pool.query('DELETE FROM beers WHERE id = ?', [req.params.id]);
    return res.json({ message: 'Producto eliminado con éxito' });
  } catch (error) {
    next(error);
  }
};

const updateStock = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { stock, note } = req.body;
    const [beerRows] = await pool.query('SELECT stock FROM beers WHERE id = ?', [id]);
    if (!beerRows.length) return res.status(404).json({ message: 'Cerveza no encontrada' });

    const currentStock = beerRows[0].stock;
    const newStock = parseInt(stock, 10);
    if (Number.isNaN(newStock) || newStock < 0) return res.status(400).json({ message: 'Stock inválido' });

    await pool.query('UPDATE beers SET stock = ?, available = ? WHERE id = ?', [newStock, newStock > 0 ? 1 : 0, id]);
    await pool.query(
      'INSERT INTO inventory_logs (beer_id, action_type, action, change_amount, previous_stock, new_stock, quantity_sold, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [id, newStock > currentStock ? 'RESTOCK' : 'UPDATE', 'Actualización de stock', newStock - currentStock, currentStock, newStock, Math.abs(newStock - currentStock), note || 'Ajuste de inventario']
    );

    const [updatedRows] = await pool.query('SELECT * FROM beers WHERE id = ?', [id]);
    return res.json(updatedRows[0]);
  } catch (error) {
    next(error);
  }
};

const getStats = async (req, res, next) => {
  try {
    const [[{ total }]] = await pool.query('SELECT COUNT(*) AS total FROM beers');
    const [[{ outOfStock }]] = await pool.query('SELECT COUNT(*) AS outOfStock FROM beers WHERE stock = 0');
    const [[{ lowStock }]] = await pool.query('SELECT COUNT(*) AS lowStock FROM beers WHERE stock > 0 AND stock <= 5');
    const [[{ users }]] = await pool.query('SELECT COUNT(*) AS users FROM users');
    const [[{ simulatedSales }]] = await pool.query('SELECT COALESCE(SUM(CASE WHEN change_amount < 0 THEN -change_amount ELSE 0 END),0) AS simulatedSales FROM inventory_logs');
    return res.json({ totalProducts: total, productsOutOfStock: outOfStock, lowStockProducts: lowStock, registeredUsers: users, simulatedSales });
  } catch (error) {
    next(error);
  }
};

const getUsers = async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC');
    return res.json(rows);
  } catch (error) {
    next(error);
  }
};

const getInventoryLogs = async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT l.id, b.name as beer_name, l.action_type, l.action, l.change_amount, l.previous_stock, l.new_stock, l.quantity_sold, l.note, l.created_at
       FROM inventory_logs l
       JOIN beers b ON l.beer_id = b.id
       ORDER BY l.created_at DESC LIMIT 100`
    );
    return res.json(rows);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getBeers,
  getBeerById,
  createBeer,
  updateBeer,
  deleteBeer,
  updateStock,
  getStats,
  getUsers,
  getInventoryLogs,
};
