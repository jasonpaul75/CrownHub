import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { auth, db } from '../firebase'
import { doc, getDoc, setDoc, onSnapshot } from 'firebase/firestore'

const CartContext = createContext(null)

export function CartProvider({ children }) {
  const [cart, setCart] = useState([])

  const userId = auth.currentUser?.uid

  useEffect(() => {
    if (!userId) {
      setCart([])
      return
    }
    const unsub = onSnapshot(doc(db, 'users', userId, 'private', 'cart'), (snap) => {
      const data = snap.exists() ? snap.data() : {}
      setCart(Array.isArray(data.items) ? data.items : [])
    }, () => setCart([]))
    return () => unsub()
  }, [userId])

  const addToCart = useCallback(async (item, quantityToAdd = 1) => {
    if (!userId) return
    if (item.itemType === 'service') return
    const qty = Math.max(1, parseInt(quantityToAdd, 10) || 1)
    const available = Math.max(1, parseInt(item.quantity, 10) || 1)
    const cartItem = {
      sellerId: item.authorId || item.sellerId,
      sellerUsername: item.authorUsername || item.sellerUsername || 'Seller',
      itemId: item.id,
      name: item.name,
      priceCents: item.priceCents || 0,
      shippingCents: item.shippingCents || 0,
      photoUrl: item.photoUrl || null,
      category: item.category || null,
      quantity: Math.min(qty, available),
    }
    try {
      const ref = doc(db, 'users', userId, 'private', 'cart')
      const snap = await getDoc(ref)
      const existing = snap.exists() ? snap.data() : {}
      const items = Array.isArray(existing.items) ? existing.items : []
      const idx = items.findIndex((i) => i.sellerId === cartItem.sellerId && i.itemId === cartItem.itemId)
      if (idx >= 0) {
        const currentQty = items[idx].quantity || 1
        items[idx] = { ...items[idx], quantity: Math.min(currentQty + qty, available) }
      } else {
        items.push(cartItem)
      }
      await setDoc(ref, { items, updatedAt: new Date().toISOString() })
    } catch (e) {
      console.error('addToCart', e)
    }
  }, [userId])

  const updateCartQuantity = useCallback(async (sellerId, itemId, newQuantity) => {
    if (!userId) return
    const qty = Math.max(1, parseInt(newQuantity, 10) || 1)
    try {
      const ref = doc(db, 'users', userId, 'private', 'cart')
      const snap = await getDoc(ref)
      const existing = snap.exists() ? snap.data() : {}
      const items = Array.isArray(existing.items) ? existing.items : []
      const idx = items.findIndex((i) => i.sellerId === sellerId && i.itemId === itemId)
      if (idx < 0) return
      items[idx] = { ...items[idx], quantity: qty }
      await setDoc(ref, { items, updatedAt: new Date().toISOString() })
    } catch (e) {
      console.error('updateCartQuantity', e)
    }
  }, [userId])

  const removeFromCart = useCallback(async (sellerId, itemId) => {
    if (!userId) return
    try {
      const ref = doc(db, 'users', userId, 'private', 'cart')
      const snap = await getDoc(ref)
      const existing = snap.exists() ? snap.data() : {}
      const items = Array.isArray(existing.items) ? existing.items : []
      const next = items.filter((i) => !(i.sellerId === sellerId && i.itemId === itemId))
      await setDoc(ref, { items: next, updatedAt: new Date().toISOString() })
    } catch (e) {
      console.error('removeFromCart', e)
    }
  }, [userId])

  const clearCart = useCallback(async () => {
    if (!userId) return
    try {
      await setDoc(doc(db, 'users', userId, 'private', 'cart'), { items: [], updatedAt: new Date().toISOString() })
    } catch (e) {
      console.error('clearCart', e)
    }
  }, [userId])

  const cartCount = cart.reduce((s, i) => s + (i.quantity || 1), 0)
  const cartSubtotalCents = cart.reduce((s, i) => s + (i.priceCents || 0) * (i.quantity || 1), 0)
  const cartShippingCents = cart.reduce((s, i) => s + (i.shippingCents || 0) * (i.quantity || 1), 0)
  const cartBaseCents = cartSubtotalCents + cartShippingCents
  const bySeller = cart.reduce((acc, i) => {
    const sid = i.sellerId || 'unknown'
    if (!acc[sid]) acc[sid] = { sellerId: sid, sellerUsername: i.sellerUsername, items: [] }
    acc[sid].items.push(i)
    return acc
  }, {})

  return (
    <CartContext.Provider value={{
      cart,
      cartCount,
      cartSubtotalCents,
      cartShippingCents,
      cartBaseCents,
      cartTotalCents: cartBaseCents,
      bySeller: Object.values(bySeller),
      addToCart,
      updateCartQuantity,
      removeFromCart,
      clearCart,
      inCart: (sellerId, itemId) => cart.some((i) => i.sellerId === sellerId && i.itemId === itemId),
    }}
    >
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const c = useContext(CartContext)
  if (!c) throw new Error('useCart must be used within CartProvider')
  return c
}
