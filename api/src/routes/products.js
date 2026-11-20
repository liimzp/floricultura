
import { Router } from 'express';
import { FieldValue } from 'firebase-admin/firestore';
import { adminDb } from '../firebaseAdmin.js';

const router = Router();

function parsePriceInCents(value) {
  let normalized = String(value ?? '').trim().replace(/\s/g, '');

  if (!normalized) return null;

  if (normalized.includes(',') && normalized.includes('.')) {
    normalized = normalized.replace(/\./g, '').replace(',', '.');
  } else {
    normalized = normalized.replace(',', '.');
  }

  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
    return null;
  }

  const [wholePart, decimalPart = ''] = normalized.split('.');
  const cents = Number((decimalPart + '00').slice(0, 2));

  return Number(wholePart) * 100 + cents;
}

function validateProduct(data) {
  const name = String(data?.name || '').trim();
  const category = String(data?.category || '').trim();
  const priceInCents = parsePriceInCents(data?.price);
  const stock = Number(data?.stock);

  if (!name || name.length > 100) {
    throw new Error('Informe um nome de até 100 caracteres.');
  }

  if (!category || category.length > 50) {
    throw new Error('Informe uma categoria de até 50 caracteres.');
  }

  if (
    priceInCents === null ||
    !Number.isSafeInteger(priceInCents) ||
    priceInCents < 0
  ) {
    throw new Error('Informe um preço válido com até duas casas decimais.');
  }

  if (!Number.isSafeInteger(stock) || stock < 0) {
    throw new Error('Informe um estoque inteiro igual ou maior que zero.');
  }

  return {
    name,
    category,
    price: priceInCents / 100,
    stock,
  };
}

function getProductsCollection(uid) {
  return adminDb.collection('users').doc(uid).collection('products');
}

// Consultar produtos
router.get('/', async (req, res) => {
  try {
    const snapshot = await getProductsCollection(req.user.uid).get();

    const products = snapshot.docs
      .map((document) => ({
        id: document.id,
        ...document.data(),
      }))
      .sort((a, b) => {
        const dateA = a.createdAt?.toMillis?.() || 0;
        const dateB = b.createdAt?.toMillis?.() || 0;
        return dateB - dateA;
      });

    return res.json({ products });
  } catch (error) {
    console.error('Erro ao buscar produtos:', error.code || error.message);

    return res.status(500).json({
      error: 'Não foi possível carregar os produtos.',
    });
  }
});

// Cadastrar produto
router.post('/', async (req, res) => {
  try {
    const product = validateProduct(req.body);
    const productRef = getProductsCollection(req.user.uid).doc();

    await productRef.set({
      ...product,
      active: true,
      createdAt: FieldValue.serverTimestamp(),
    });

    return res.status(201).json({
      message: 'Produto cadastrado com sucesso.',
      product: { id: productRef.id, ...product, active: true },
    });
  } catch (error) {
    if (error instanceof Error && !error.code) {
      return res.status(400).json({ error: error.message });
    }

    console.error('Erro ao cadastrar produto:', error.code || error.message);

    return res.status(500).json({
      error: 'Não foi possível cadastrar o produto.',
    });
  }
});

// Editar produto
router.put('/:id', async (req, res) => {
  const id = req.params.id;

  if (!id || id.length > 150 || id.includes('/')) {
    return res.status(400).json({
      error: 'Identificador de produto inválido.',
    });
  }

  try {
    const product = validateProduct(req.body);
    const productRef = getProductsCollection(req.user.uid).doc(id);
    const existing = await productRef.get();

    if (!existing.exists) {
      return res.status(404).json({
        error: 'Produto não encontrado.',
      });
    }

    await productRef.update(product);

    return res.json({
      message: 'Produto atualizado com sucesso.',
      product: { id, ...existing.data(), ...product },
    });
  } catch (error) {
    if (error instanceof Error && !error.code) {
      return res.status(400).json({ error: error.message });
    }

    console.error('Erro ao editar produto:', error.code || error.message);

    return res.status(500).json({
      error: 'Não foi possível atualizar o produto.',
    });
  }
});

// Excluir produto
router.delete('/:id', async (req, res) => {
  const id = req.params.id;

  if (!id || id.length > 150 || id.includes('/')) {
    return res.status(400).json({
      error: 'Identificador de produto inválido.',
    });
  }

  try {
    const productRef = getProductsCollection(req.user.uid).doc(id);
    const existing = await productRef.get();

    if (!existing.exists) {
      return res.status(404).json({
        error: 'Produto não encontrado.',
      });
    }

    await productRef.delete();

    return res.json({
      message: 'Produto excluído com sucesso.',
    });
  } catch (error) {
    console.error('Erro ao excluir produto:', error.code || error.message);

    return res.status(500).json({
      error: 'Não foi possível excluir o produto.',
    });
  }
});

export default router;
