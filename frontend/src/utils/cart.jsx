import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const CartContext = createContext(null);
const STORAGE_KEY = 'brava_beer_cart';

export const CartProvider = ({ children }) => {
  const [items, setItems] = useState([]);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        setItems(JSON.parse(saved) || []);
      } catch (error) {
        setItems([]);
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  const addItem = (product, quantity = 1) => {
    const availableStock = Number(product.stock ?? 0);
    if (!availableStock || !product.available) return;

    setItems((current) => {
      const existing = current.find((item) => item.id === product.id);
      if (existing) {
        const nextQuantity = Math.min(existing.quantity + quantity, availableStock);
        return current.map((item) => (item.id === product.id ? { ...item, quantity: nextQuantity } : item));
      }
      return [...current, { ...product, quantity: Math.min(quantity, availableStock) }];
    });
  };

  const updateQuantity = (beerId, quantity) => {
    setItems((current) =>
      current
        .map((item) => (item.id === beerId ? { ...item, quantity: Math.max(1, Number(quantity)) } : item))
        .filter((item) => item.quantity > 0)
    );
  };

  const removeItem = (beerId) => {
    setItems((current) => current.filter((item) => item.id !== beerId));
  };

  const clearCart = () => setItems([]);

  const itemCount = useMemo(() => items.reduce((sum, item) => sum + item.quantity, 0), [items]);
  const subtotal = useMemo(() => items.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0), [items]);
  const taxRate = 0.1;
  const tax = useMemo(() => Number((subtotal * taxRate).toFixed(2)), [subtotal]);
  const total = useMemo(() => Number((subtotal + tax).toFixed(2)), [subtotal, tax]);

  const value = useMemo(
    () => ({
      items,
      addItem,
      removeItem,
      updateQuantity,
      clearCart,
      itemCount,
      subtotal,
      tax,
      total,
    }),
    [items, itemCount, subtotal, tax, total]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart debe usarse dentro de CartProvider');
  return context;
};
