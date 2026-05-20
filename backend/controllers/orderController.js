const path = require('path');
const pool = require('../db');

const buildOrderNumber = () => {
  const timestamp = Date.now().toString().slice(-8);
  const random = Math.floor(100 + Math.random() * 900);
  return `BRV-${timestamp}-${random}`;
};

const buildUploadUrl = (req, relativePath) => {
  if (!relativePath) return null;
  return `${req.protocol}://${req.get('host')}${relativePath}`;
};

const insertInventoryLog = async (connection, beerId, actionType, previousStock, newStock, quantitySold = 0, note = null) => {
  const changeAmount = newStock - previousStock;
  await connection.query(
    'INSERT INTO inventory_logs (beer_id, action_type, action, change_amount, previous_stock, new_stock, quantity_sold, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [beerId, actionType, actionType, changeAmount, previousStock, newStock, quantitySold, note]
  );
};

const getDefaultModuleId = async (connection) => {
  const [rows] = await connection.query('SELECT id FROM modules WHERE name = ? LIMIT 1', ['Punto de venta']);
  if (rows.length) return rows[0].id;
  const [fallback] = await connection.query('SELECT id FROM modules LIMIT 1');
  return fallback.length ? fallback[0].id : null;
};

const reduceOrderStock = async (connection, orderId) => {
  const [orderRows] = await connection.query('SELECT module_id FROM orders WHERE id = ? FOR UPDATE', [orderId]);
  const moduleId = orderRows.length ? orderRows[0].module_id : null;
  const [items] = await connection.query(
    `SELECT oi.beer_id, oi.quantity, b.stock, b.available, b.name
     FROM order_items oi
     JOIN beers b ON oi.beer_id = b.id
     WHERE oi.order_id = ?`,
    [orderId]
  );

  if (!items.length) {
    throw new Error('No hay artículos asociados al pedido');
  }

  for (const item of items) {
    if (!item.available) {
      throw new Error(`La cerveza ${item.name} ya no está disponible`);
    }
    if (item.quantity > item.stock) {
      throw new Error(`Stock insuficiente para ${item.name}`);
    }
  }

  if (moduleId) {
    for (const item of items) {
      const [inventoryRows] = await connection.query(
        'SELECT id, stock FROM module_inventory WHERE module_id = ? AND beer_id = ? FOR UPDATE',
        [moduleId, item.beer_id]
      );
      if (!inventoryRows.length || inventoryRows[0].stock < item.quantity) {
        throw new Error(`No hay suficiente stock en el módulo seleccionado para ${item.name}`);
      }
    }

    for (const item of items) {
      const [inventoryRows] = await connection.query(
        'SELECT id, stock FROM module_inventory WHERE module_id = ? AND beer_id = ? FOR UPDATE',
        [moduleId, item.beer_id]
      );

      const moduleStock = inventoryRows[0].stock;
      await connection.query('UPDATE module_inventory SET stock = ?, updated_at = NOW() WHERE id = ?', [moduleStock - item.quantity, inventoryRows[0].id]);

      const newStock = item.stock - item.quantity;
      await connection.query('UPDATE beers SET stock = ?, available = ? WHERE id = ?', [newStock, newStock > 0 ? 1 : 0, item.beer_id]);
      await insertInventoryLog(
        connection,
        item.beer_id,
        'SALE',
        item.stock,
        newStock,
        item.quantity,
        `Venta confirmada para el pedido ${orderId}`
      );
      await connection.query(
        'INSERT INTO inventory_transfers (from_module, to_module, beer_id, quantity, transfer_type, note) VALUES (?, ?, ?, ?, ?, ?)',
        [moduleId, null, item.beer_id, item.quantity, 'SALE', `Venta confirmada para el pedido ${orderId}`]
      );
    }
  } else {
    for (const item of items) {
      const newStock = item.stock - item.quantity;
      await connection.query('UPDATE beers SET stock = ?, available = ? WHERE id = ?', [newStock, newStock > 0 ? 1 : 0, item.beer_id]);
      await insertInventoryLog(
        connection,
        item.beer_id,
        'SALE',
        item.stock,
        newStock,
        item.quantity,
        `Venta confirmada para el pedido ${orderId}`
      );
    }
  }
};

const createOrder = async (req, res, next) => {
  let connection;
  try {
    const { items, taxRate = 0 } = req.body;
    if (!Array.isArray(items) || !items.length) {
      return res.status(400).json({ message: 'El carrito está vacío' });
    }

    const orderItems = items.map((item) => ({
      beerId: Number(item.beerId),
      quantity: Number(item.quantity),
    }));

    if (orderItems.some((item) => !item.beerId || item.quantity <= 0)) {
      return res.status(400).json({ message: 'Productos inválidos en el carrito' });
    }

    const beerIds = [...new Set(orderItems.map((item) => item.beerId))];
    const [beerRows] = await pool.query('SELECT id, name, price, stock, available FROM beers WHERE id IN (?)', [beerIds]);
    if (beerRows.length !== beerIds.length) {
      return res.status(400).json({ message: 'Algunos productos no son válidos' });
    }

    const beerMap = new Map(beerRows.map((beer) => [beer.id, beer]));
    let subtotal = 0;

    for (const item of orderItems) {
      const beer = beerMap.get(item.beerId);
      if (!beer || !beer.available) {
        return res.status(400).json({ message: `La cerveza con ID ${item.beerId} no está disponible` });
      }
      if (item.quantity > beer.stock) {
        return res.status(400).json({ message: `No hay suficiente stock para ${beer.name}` });
      }
      subtotal += Number(beer.price) * item.quantity;
    }

    const taxAmount = Number((subtotal * Number(taxRate || 0)).toFixed(2));
    const total = Number((subtotal + taxAmount).toFixed(2));
    const orderNumber = buildOrderNumber();

    connection = await pool.getConnection();
    await connection.beginTransaction();

    let moduleId = req.body.moduleId ? Number(req.body.moduleId) : null;
    if (!moduleId) {
      moduleId = await getDefaultModuleId(connection);
    }

    if (moduleId) {
      const [moduleRows] = await connection.query('SELECT id FROM modules WHERE id = ?', [moduleId]);
      if (!moduleRows.length) {
        await connection.rollback();
        return res.status(400).json({ message: 'Módulo seleccionado inválido' });
      }

      const [inventoryRows] = await connection.query(
        'SELECT beer_id, stock FROM module_inventory WHERE module_id = ? AND beer_id IN (?) FOR UPDATE',
        [moduleId, beerIds]
      );
      const inventoryMap = new Map(inventoryRows.map((row) => [row.beer_id, row.stock]));

      for (const item of orderItems) {
        const moduleStock = inventoryMap.get(item.beerId);
        if (moduleStock === undefined || moduleStock < item.quantity) {
          await connection.rollback();
          return res.status(400).json({ message: `No hay suficiente stock en el módulo seleccionado para la cerveza con ID ${item.beerId}` });
        }
      }
    }

    const [orderResult] = await connection.query(
      'INSERT INTO orders (user_id, order_number, total, status, tax_amount, module_id) VALUES (?, ?, ?, ?, ?, ?)',
      [req.user.id, orderNumber, total, 'PENDING', taxAmount, moduleId]
    );

    const orderId = orderResult.insertId;
    const orderItemsValues = orderItems.map((item) => {
      const beer = beerMap.get(item.beerId);
      return [orderId, item.beerId, item.quantity, beer.price];
    });

    await connection.query('INSERT INTO order_items (order_id, beer_id, quantity, price) VALUES ?', [orderItemsValues]);
    await connection.commit();
    connection.release();

    const [createdOrders] = await pool.query('SELECT id, order_number, total, status, tax_amount, created_at FROM orders WHERE id = ?', [orderId]);
    return res.status(201).json(createdOrders[0]);
  } catch (error) {
    if (connection) {
      await connection.rollback();
      connection.release();
    }
    next(error);
  }
};

const getUserOrders = async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, order_number, total, status, tax_amount, created_at FROM orders WHERE user_id = ? ORDER BY created_at DESC',
      [req.user.id]
    );
    return res.json(rows);
  } catch (error) {
    next(error);
  }
};

const getOrderById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const [orders] = await pool.query('SELECT id, user_id, order_number, total, status, tax_amount, module_id, created_at FROM orders WHERE id = ?', [id]);
    if (!orders.length) return res.status(404).json({ message: 'Pedido no encontrado' });

    const order = orders[0];
    if (req.user.role !== 'ADMIN' && order.user_id !== req.user.id) {
      return res.status(403).json({ message: 'Acceso denegado al pedido' });
    }

    const [items] = await pool.query(
      `SELECT oi.id, oi.order_id, oi.beer_id, oi.quantity, oi.price, b.name, b.image
       FROM order_items oi
       JOIN beers b ON oi.beer_id = b.id
       WHERE oi.order_id = ?`,
      [id]
    );

    const [paymentsData] = await pool.query(
      'SELECT id, proof_image, payment_status, created_at FROM payments WHERE order_id = ? ORDER BY created_at DESC',
      [id]
    );

    const payments = paymentsData.map((payment) => ({
      ...payment,
      proof_image: buildUploadUrl(req, payment.proof_image),
    }));

    return res.json({ order, items, payments });
  } catch (error) {
    next(error);
  }
};

const confirmOrderPayment = async (req, res, next) => {
  let connection;
  try {
    const { id } = req.params;

    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [orders] = await connection.query('SELECT id, user_id, status FROM orders WHERE id = ? FOR UPDATE', [id]);
    if (!orders.length) {
      await connection.rollback();
      return res.status(404).json({ message: 'Pedido no encontrado' });
    }

    const order = orders[0];
    if (order.user_id !== req.user.id && req.user.role !== 'ADMIN') {
      await connection.rollback();
      return res.status(403).json({ message: 'Acceso denegado al pedido' });
    }

    if (order.status === 'PAID' || order.status === 'VERIFIED') {
      await connection.rollback();
      return res.status(400).json({ message: 'El pedido ya fue procesado' });
    }

    await reduceOrderStock(connection, id);

    const proofImage = req.file ? `/uploads/${req.file.filename}` : null;
    await connection.query('INSERT INTO payments (order_id, proof_image, payment_status) VALUES (?, ?, ?)', [id, proofImage, 'PENDING']);
    await connection.query('UPDATE orders SET status = ? WHERE id = ?', ['PAID', id]);

    await connection.commit();
    connection.release();

    const [updatedOrders] = await pool.query('SELECT id, order_number, total, status, tax_amount, created_at FROM orders WHERE id = ?', [id]);
    return res.json({ order: updatedOrders[0] });
  } catch (error) {
    if (connection) {
      await connection.rollback();
      connection.release();
    }
    next(error);
  }
};

const adminGetOrders = async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT o.id, o.order_number, o.user_id, u.name as customer, u.email as customer_email, o.total, o.status, o.tax_amount,
              IFNULL((SELECT payment_status FROM payments p WHERE p.order_id = o.id ORDER BY p.created_at DESC LIMIT 1), 'NONE') as payment_status,
              IFNULL((SELECT proof_image FROM payments p WHERE p.order_id = o.id ORDER BY p.created_at DESC LIMIT 1), NULL) as proof_image,
              o.created_at
       FROM orders o
       JOIN users u ON o.user_id = u.id
       ORDER BY o.created_at DESC`
    );

    const orders = rows.map((order) => ({
      ...order,
      proof_image: buildUploadUrl(req, order.proof_image),
    }));

    return res.json(orders);
  } catch (error) {
    next(error);
  }
};

const adminGetOrderById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const [orders] = await pool.query(
      `SELECT o.id, o.order_number, o.user_id, u.name as customer, u.email as customer_email, o.total, o.status, o.tax_amount, o.created_at
       FROM orders o
       JOIN users u ON o.user_id = u.id
       WHERE o.id = ?`,
      [id]
    );
    if (!orders.length) return res.status(404).json({ message: 'Pedido no encontrado' });

    const order = orders[0];
    const [items] = await pool.query(
      `SELECT oi.id, oi.order_id, oi.beer_id, oi.quantity, oi.price, b.name, b.image
       FROM order_items oi
       JOIN beers b ON oi.beer_id = b.id
       WHERE oi.order_id = ?`,
      [id]
    );
    const [paymentsData] = await pool.query('SELECT id, proof_image, payment_status, created_at FROM payments WHERE order_id = ? ORDER BY created_at DESC', [id]);
    const payments = paymentsData.map((payment) => ({
      ...payment,
      proof_image: buildUploadUrl(req, payment.proof_image),
    }));
    return res.json({ order, items, payments });
  } catch (error) {
    next(error);
  }
};

const adminUpdateOrderStatus = async (req, res, next) => {
  let connection;
  try {
    const { id } = req.params;
    const { status } = req.body;
    const allowed = ['PENDING', 'PAID', 'VERIFIED'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ message: 'Estado inválido' });
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [orders] = await connection.query('SELECT id, status FROM orders WHERE id = ? FOR UPDATE', [id]);
    if (!orders.length) {
      await connection.rollback();
      return res.status(404).json({ message: 'Pedido no encontrado' });
    }

    const currentStatus = orders[0].status;
    if (currentStatus !== status) {
      if (['PAID', 'VERIFIED'].includes(status) && currentStatus === 'PENDING') {
        await reduceOrderStock(connection, id);
      }

      await connection.query('UPDATE orders SET status = ? WHERE id = ?', [status, id]);

      if (status === 'VERIFIED') {
        await connection.query(
          `UPDATE payments SET payment_status = 'APPROVED' WHERE order_id = ? AND payment_status = 'PENDING'`,
          [id]
        );
      }
    }

    await connection.commit();
    connection.release();

    const [updatedOrders] = await pool.query('SELECT id, order_number, total, status, tax_amount, created_at FROM orders WHERE id = ?', [id]);
    return res.json(updatedOrders[0]);
  } catch (error) {
    if (connection) {
      await connection.rollback();
      connection.release();
    }
    next(error);
  }
};

module.exports = {
  createOrder,
  getUserOrders,
  getOrderById,
  confirmOrderPayment,
  adminGetOrders,
  adminGetOrderById,
  adminUpdateOrderStatus,
};
