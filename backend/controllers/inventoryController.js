const pool = require('../db');

const getDashboard = async (req, res, next) => {
  try {
    const [[{ totalModules }]] = await pool.query('SELECT COUNT(*) AS totalModules FROM modules');
    const [[{ totalProducts }]] = await pool.query('SELECT COUNT(DISTINCT beer_id) AS totalProducts FROM module_inventory');
    const [[{ lowStockItems }]] = await pool.query('SELECT COUNT(*) AS lowStockItems FROM module_inventory WHERE stock > 0 AND stock <= 5');
    const [[{ zeroStockItems }]] = await pool.query('SELECT COUNT(*) AS zeroStockItems FROM module_inventory WHERE stock = 0');
    const [[{ transfers }]] = await pool.query('SELECT COUNT(*) AS transfers FROM inventory_transfers');
    const [recentTransfers] = await pool.query(
      `SELECT t.id, t.beer_id, b.name AS beer_name, t.from_module, fm.name AS from_module_name, t.to_module, tm.name AS to_module_name, t.quantity, t.transfer_type, t.note, t.created_at
       FROM inventory_transfers t
       LEFT JOIN beers b ON t.beer_id = b.id
       LEFT JOIN modules fm ON t.from_module = fm.id
       LEFT JOIN modules tm ON t.to_module = tm.id
       ORDER BY t.created_at DESC
       LIMIT 6`
    );

    return res.json({ totalModules, totalProducts, lowStockItems, zeroStockItems, transfers, recentTransfers });
  } catch (error) {
    next(error);
  }
};

const getModules = async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT id, name, created_at FROM modules ORDER BY name');
    return res.json(rows);
  } catch (error) {
    next(error);
  }
};

const getModuleInventory = async (req, res, next) => {
  try {
    const filters = [];
    const params = [];
    if (req.query.moduleId) {
      filters.push('mi.module_id = ?');
      params.push(req.query.moduleId);
    }
    if (req.query.beerId) {
      filters.push('mi.beer_id = ?');
      params.push(req.query.beerId);
    }

    const where = filters.length ? 'WHERE ' + filters.join(' AND ') : '';
    const [rows] = await pool.query(
      `SELECT mi.id, mi.module_id, m.name AS module_name, mi.beer_id, b.name AS beer_name, b.type, b.abv, b.price, mi.stock, mi.updated_at
       FROM module_inventory mi
       JOIN modules m ON mi.module_id = m.id
       JOIN beers b ON mi.beer_id = b.id
       ${where}
       ORDER BY m.name, b.name`,
      params
    );
    return res.json(rows);
  } catch (error) {
    next(error);
  }
};

const getTransferHistory = async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT t.id, t.beer_id, b.name AS beer_name, t.from_module, fm.name AS from_module_name, t.to_module, tm.name AS to_module_name, t.quantity, t.transfer_type, t.note, t.created_at
       FROM inventory_transfers t
       LEFT JOIN beers b ON t.beer_id = b.id
       LEFT JOIN modules fm ON t.from_module = fm.id
       LEFT JOIN modules tm ON t.to_module = tm.id
       ORDER BY t.created_at DESC`);
    return res.json(rows);
  } catch (error) {
    next(error);
  }
};

const getAlerts = async (req, res, next) => {
  try {
    const threshold = Number(req.query.threshold) || 5;
    const [rows] = await pool.query(
      `SELECT mi.id, mi.module_id, m.name AS module_name, mi.beer_id, b.name AS beer_name, mi.stock
       FROM module_inventory mi
       JOIN modules m ON mi.module_id = m.id
       JOIN beers b ON mi.beer_id = b.id
       WHERE mi.stock <= ?
       ORDER BY mi.stock ASC`,
      [threshold]
    );
    return res.json(rows);
  } catch (error) {
    next(error);
  }
};

const updateBeerAvailability = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { available } = req.body;
    if (available === undefined) return res.status(400).json({ message: 'Disponible es requerido' });
    const [beerRows] = await pool.query('SELECT id FROM beers WHERE id = ?', [id]);
    if (!beerRows.length) return res.status(404).json({ message: 'Cerveza no encontrada' });

    await pool.query('UPDATE beers SET available = ? WHERE id = ?', [available ? 1 : 0, id]);
    const [rows] = await pool.query('SELECT * FROM beers WHERE id = ?', [id]);
    return res.json(rows[0]);
  } catch (error) {
    next(error);
  }
};

const receiveInventory = async (req, res, next) => {
  let connection;
  try {
    const { beerId, receivedQuantity, distributions, note } = req.body;
    if (!beerId || !receivedQuantity || !Array.isArray(distributions) || !distributions.length) {
      return res.status(400).json({ message: 'Datos de recepción incompletos' });
    }

    const totalDistributed = distributions.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
    if (Number(receivedQuantity) !== totalDistributed) {
      return res.status(400).json({ message: 'La suma de los módulos debe coincidir con la cantidad recibida' });
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [beerRows] = await connection.query('SELECT id FROM beers WHERE id = ? FOR UPDATE', [beerId]);
    if (!beerRows.length) {
      await connection.rollback();
      return res.status(404).json({ message: 'Cerveza no encontrada' });
    }

    for (const item of distributions) {
      const moduleId = Number(item.moduleId);
      const quantity = Number(item.quantity);
      if (!moduleId || quantity <= 0) {
        await connection.rollback();
        return res.status(400).json({ message: 'Módulo o cantidad inválida en la distribución' });
      }

      const [moduleRows] = await connection.query('SELECT id FROM modules WHERE id = ?', [moduleId]);
      if (!moduleRows.length) {
        await connection.rollback();
        return res.status(400).json({ message: `Módulo inválido: ${moduleId}` });
      }

      const [inventoryRows] = await connection.query('SELECT id, stock FROM module_inventory WHERE module_id = ? AND beer_id = ? FOR UPDATE', [moduleId, beerId]);
      if (inventoryRows.length) {
        await connection.query('UPDATE module_inventory SET stock = stock + ?, updated_at = NOW() WHERE id = ?', [quantity, inventoryRows[0].id]);
      } else {
        await connection.query('INSERT INTO module_inventory (module_id, beer_id, stock, updated_at) VALUES (?, ?, ?, NOW())', [moduleId, beerId, quantity]);
      }

      await connection.query(
        'INSERT INTO inventory_transfers (from_module, to_module, beer_id, quantity, transfer_type, note) VALUES (?, ?, ?, ?, ?, ?)',
        [null, moduleId, beerId, quantity, 'INCOMING', note || `Recepción de lote al módulo ${moduleId}`]
      );
    }

    const [[{ totalStock }]] = await connection.query('SELECT COALESCE(SUM(stock), 0) AS totalStock FROM module_inventory WHERE beer_id = ?', [beerId]);
    await connection.query('UPDATE beers SET stock = ?, available = ? WHERE id = ?', [totalStock, totalStock > 0 ? 1 : 0, beerId]);

    await connection.commit();
    connection.release();

    return res.json({ beerId, receivedQuantity, totalStock });
  } catch (error) {
    if (connection) {
      await connection.rollback();
      connection.release();
    }
    next(error);
  }
};

const transferStock = async (req, res, next) => {
  let connection;
  try {
    const { beerId, fromModuleId, toModuleId, quantity, note } = req.body;
    if (!beerId || !fromModuleId || !toModuleId || !quantity) {
      return res.status(400).json({ message: 'Datos de transferencia incompletos' });
    }
    if (Number(fromModuleId) === Number(toModuleId)) {
      return res.status(400).json({ message: 'El módulo de origen y destino no pueden ser el mismo' });
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [beerRows] = await connection.query('SELECT id FROM beers WHERE id = ? FOR UPDATE', [beerId]);
    if (!beerRows.length) {
      await connection.rollback();
      return res.status(404).json({ message: 'Cerveza no encontrada' });
    }

    const [fromModuleRows] = await connection.query('SELECT id FROM modules WHERE id = ?', [fromModuleId]);
    const [toModuleRows] = await connection.query('SELECT id FROM modules WHERE id = ?', [toModuleId]);
    if (!fromModuleRows.length || !toModuleRows.length) {
      await connection.rollback();
      return res.status(400).json({ message: 'Módulo origen o destino inválido' });
    }

    const [sourceInventory] = await connection.query('SELECT id, stock FROM module_inventory WHERE module_id = ? AND beer_id = ? FOR UPDATE', [fromModuleId, beerId]);
    if (!sourceInventory.length || sourceInventory[0].stock < Number(quantity)) {
      await connection.rollback();
      return res.status(400).json({ message: 'Stock insuficiente en el módulo de origen' });
    }

    const [destInventory] = await connection.query('SELECT id, stock FROM module_inventory WHERE module_id = ? AND beer_id = ? FOR UPDATE', [toModuleId, beerId]);
    await connection.query('UPDATE module_inventory SET stock = stock - ?, updated_at = NOW() WHERE id = ?', [quantity, sourceInventory[0].id]);
    if (destInventory.length) {
      await connection.query('UPDATE module_inventory SET stock = stock + ?, updated_at = NOW() WHERE id = ?', [quantity, destInventory[0].id]);
    } else {
      await connection.query('INSERT INTO module_inventory (module_id, beer_id, stock, updated_at) VALUES (?, ?, ?, NOW())', [toModuleId, beerId, quantity]);
    }

    await connection.query(
      'INSERT INTO inventory_transfers (from_module, to_module, beer_id, quantity, transfer_type, note) VALUES (?, ?, ?, ?, ?, ?)',
      [fromModuleId, toModuleId, beerId, quantity, 'TRANSFER', note || 'Transferencia entre módulos']
    );

    await connection.commit();
    connection.release();

    return res.json({ beerId, fromModuleId, toModuleId, quantity });
  } catch (error) {
    if (connection) {
      await connection.rollback();
      connection.release();
    }
    next(error);
  }
};

const registerLoss = async (req, res, next) => {
  let connection;
  try {
    const { beerId, moduleId, quantity, note } = req.body;
    if (!beerId || !moduleId || !quantity) {
      return res.status(400).json({ message: 'Datos de pérdida incompletos' });
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [beerRows] = await connection.query('SELECT id FROM beers WHERE id = ? FOR UPDATE', [beerId]);
    if (!beerRows.length) {
      await connection.rollback();
      return res.status(404).json({ message: 'Cerveza no encontrada' });
    }

    const [inventoryRows] = await connection.query('SELECT id, stock FROM module_inventory WHERE module_id = ? AND beer_id = ? FOR UPDATE', [moduleId, beerId]);
    if (!inventoryRows.length || inventoryRows[0].stock < Number(quantity)) {
      await connection.rollback();
      return res.status(400).json({ message: 'Stock insuficiente para registrar la pérdida' });
    }

    await connection.query('UPDATE module_inventory SET stock = stock - ?, updated_at = NOW() WHERE id = ?', [quantity, inventoryRows[0].id]);
    await connection.query(
      'INSERT INTO inventory_transfers (from_module, to_module, beer_id, quantity, transfer_type, note) VALUES (?, ?, ?, ?, ?, ?)',
      [moduleId, null, beerId, quantity, 'LOSS', note || 'Pérdida de inventario']
    );

    const [[{ totalStock }]] = await connection.query('SELECT COALESCE(SUM(stock), 0) AS totalStock FROM module_inventory WHERE beer_id = ?', [beerId]);
    await connection.query('UPDATE beers SET stock = ?, available = ? WHERE id = ?', [totalStock, totalStock > 0 ? 1 : 0, beerId]);

    await connection.commit();
    connection.release();

    return res.json({ beerId, moduleId, quantity, totalStock });
  } catch (error) {
    if (connection) {
      await connection.rollback();
      connection.release();
    }
    next(error);
  }
};

module.exports = {
  getDashboard,
  getModules,
  getModuleInventory,
  getTransferHistory,
  getAlerts,
  receiveInventory,
  transferStock,
  registerLoss,
  updateBeerAvailability,
};
