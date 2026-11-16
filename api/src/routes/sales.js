
// Caminho: api/src/routes/sales.js
import { Router } from 'express';
import { FieldValue } from 'firebase-admin/firestore';
import { adminDb } from '../firebaseAdmin.js';

const router = Router();
const allowedPayments = ['dinheiro', 'pix', 'cartao'];

router.post('/', async (req, res) => {
  const { items, payment } = req.body || {};

  if (!Array.isArray(items) || items.length === 0 || items.length > 50) {
    return res.status(400).json({
      error: 'Envie de 1 a 50 itens para registrar a venda.',
    });
  }

  if (!allowedPayments.includes(payment)) {
    return res.status(400).json({
      error: 'Forma de pagamento inválida.',
    });
  }

  const quantities = new Map();

  for (const item of items) {
    if (
      !item ||
      typeof item.productId !== 'string' ||
      !item.productId.trim() ||
      item.productId.length > 150 ||
      !Number.isSafeInteger(item.qty) ||
      item.qty < 1 ||
      item.qty > 10000
    ) {
      return res.status(400).json({
        error: 'Cada item precisa ter productId e uma quantidade inteira válida.',
      });
    }

    const productId = item.productId.trim();
    const nextQty = (quantities.get(productId) || 0) + item.qty;

    if (!Number.isSafeInteger(nextQty) || nextQty > 10000) {
      return res.status(400).json({
        error: 'A quantidade total de um produto é inválida.',
      });
    }

    quantities.set(productId, nextQty);
  }

  const userRef = adminDb.collection('users').doc(req.user.uid);
  const saleRef = userRef.collection('sales').doc();

  try {
    const sale = await adminDb.runTransaction(async (transaction) => {
      const productsToSell = [];

      // Lê e valida todos os produtos antes de fazer alterações.
      for (const [productId, qty] of quantities.entries()) {
        const productRef = userRef.collection('products').doc(productId);
        const productSnapshot = await transaction.get(productRef);

        if (!productSnapshot.exists) {
          const error = new Error('Um produto da venda não foi encontrado.');
          error.status = 400;
          throw error;
        }

        const product = productSnapshot.data();

        if (product.active === false) {
          const error = new Error(`O produto "${product.name}" está inativo.`);
          error.status = 400;
          throw error;
        }

        if (!Number.isSafeInteger(product.stock) || product.stock < qty) {
          const error = new Error(
            `Estoque insuficiente para "${product.name}".`
          );
          error.status = 409;
          throw error;
        }

        const price = Number(product.price);
        const priceCents = Math.round(price * 100);

        if (
          !Number.isFinite(price) ||
          price < 0 ||
          !Number.isSafeInteger(priceCents) ||
          Math.abs(price * 100 - priceCents) > 0.000001
        ) {
          const error = new Error(`O preço de "${product.name}" é inválido.`);
          error.status = 400;
          throw error;
        }

        productsToSell.push({
          productId,
          productRef,
          name: String(product.name || 'Produto'),
          category: String(product.category || 'Outros'),
          qty,
          priceCents,
          stock: product.stock,
        });
      }

      const totalCents = productsToSell.reduce(
        (sum, product) => sum + product.priceCents * product.qty,
        0
      );

      if (!Number.isSafeInteger(totalCents) || totalCents <= 0) {
        const error = new Error('O total da venda precisa ser maior que zero.');
        error.status = 400;
        throw error;
      }

      const saleItems = productsToSell.map((product) => ({
        productId: product.productId,
        name: product.name,
        category: product.category,
        price: product.priceCents / 100,
        qty: product.qty,
      }));

      transaction.set(saleRef, {
        items: saleItems,
        total: totalCents / 100,
        payment,
        createdAt: FieldValue.serverTimestamp(),
      });

      for (const product of productsToSell) {
        transaction.update(product.productRef, {
          stock: product.stock - product.qty,
        });
      }

      return {
        id: saleRef.id,
        items: saleItems,
        total: totalCents / 100,
        payment,
      };
    });

    return res.status(201).json({
      message: 'Venda registrada com sucesso.',
      sale,
    });
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ error: error.message });
    }

    console.error('Erro ao registrar venda:', error.code || error.message);

    return res.status(500).json({
      error: 'Não foi possível registrar a venda. Tente novamente.',
    });
  }
});

export default router;
