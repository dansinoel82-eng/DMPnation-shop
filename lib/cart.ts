"use client";
export type Cart = Record<string, number>;
const KEY = "dmp_cart";

export function readCart(): Cart {
  try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { return {}; }
}
export function writeCart(c: Cart) {
  try { localStorage.setItem(KEY, JSON.stringify(c)); } catch { /* stockage indisponible */ }
  window.dispatchEvent(new Event("cart"));
}
export const cartCount = (c: Cart) => Object.values(c).reduce((a, b) => a + b, 0);
