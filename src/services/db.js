// Caminho: src/services/db.js

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  increment,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';

import { db } from '../config/firebase';

// PERFIL

export async function createUserProfile({
  uid,
  name,
  businessName,
  email,
}) {
  await setDoc(doc(db, 'users', uid), {
    name: name.trim(),
    businessName: businessName.trim(),
    email: email.trim().toLowerCase(),
    phone: '',
    role: 'owner',
    createdAt: serverTimestamp(),
  });
}

export async function getUserProfile(uid) {
  const snapshot = await getDoc(doc(db, 'users', uid));

  return snapshot.exists()
    ? { id: snapshot.id, ...snapshot.data() }
    : null;
}

export async function updateUserProfile(uid, data) {
  const allowed = ['name', 'businessName', 'phone'];
  const updates = {};

  for (const field of allowed) {
    if (Object.prototype.hasOwnProperty.call(data, field)) {
      if (typeof data[field] !== 'string') {
        throw new Error('Os dados do perfil são inválidos.');
      }

      updates[field] = data[field].trim();
    }
  }

  if (!Object.keys(updates).length) {
    throw new Error('Nenhuma informação válida foi enviada.');
  }

  await updateDoc(doc(db, 'users', uid), updates);
}

// PRODUTOS

function productsCollection(uid) {
  return collection(db, 'users', uid, 'products');
}

function validateProduct(product) {
  const name = String(product.name || '').trim();
  const category = String(product.category || '').trim();
  const price = Number(product.price);
  const stock = Number(product.stock);

  if (!name) throw new Error('Informe o nome do produto.');
  if (name.length > 100) {
    throw new Error('O nome deve ter no máximo 100 caracteres.');
  }
  if (!category) throw new Error('Informe a categoria.');
  if (category.length > 50) {
    throw new Error('A categoria deve ter no máximo 50 caracteres.');
  }
  if (!Number.isFinite(price) || price < 0) {
    throw new Error('Informe um preço válido.');
  }
  if (Math.round(price * 100) !== price * 100) {
    throw new Error('O preço deve ter até duas casas decimais.');
  }
  if (!Number.isSafeInteger(stock) || stock < 0) {
    throw new Error('O estoque deve ser um inteiro igual ou maior que zero.');
  }

  return {
    name,
    category,
    price: Math.round(price * 100) / 100,
    stock,
  };
}

export function subscribeProducts(uid, onProducts, onError) {
  const productsQuery = query(
    productsCollection(uid),
    orderBy('createdAt', 'desc')
  );

  return onSnapshot(
    productsQuery,
    (snapshot) => {
      onProducts(
        snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }))
      );
    },
    (error) => onError?.(error)
  );
}

export async function saveProduct(uid, product) {
  if (!uid) throw new Error('Você precisa estar logado.');

  const validated = validateProduct(product);

  if (product.id) {
    await updateDoc(
      doc(db, 'users', uid, 'products', product.id),
      validated
    );

    return product.id;
  }

  const productRef = doc(productsCollection(uid));

  await setDoc(productRef, {
    ...validated,
    active: true,
    createdAt: serverTimestamp(),
  });

  return productRef.id;
}

export async function removeProduct(uid, productId) {
  if (!uid || !productId) {
    throw new Error('Não foi possível identificar o produto.');
  }

  await deleteDoc(doc(db, 'users', uid, 'products', productId));
}

// VENDAS

export async function createSale(uid, cartItems, payment) {
  if (!uid) {
    throw new Error('Entre na sua conta para registrar a venda.');
  }

  if (!Array.isArray(cartItems) || cartItems.length === 0) {
    throw new Error('Adicione pelo menos um produto ao carrinho.');
  }

  if (!['dinheiro', 'pix', 'cartao'].includes(payment)) {
    throw new Error('Selecione uma forma de pagamento válida.');
  }

  const quantities = new Map();

  for (const item of cartItems) {
    if (
      !item.productId ||
      !Number.isSafeInteger(item.qty) ||
      item.qty < 1
    ) {
      throw new Error('Há um produto ou uma quantidade inválida no carrinho.');
    }

    quantities.set(
      item.productId,
      (quantities.get(item.productId) || 0) + item.qty
    );
  }

  const products = [];

  for (const [productId, qty] of quantities.entries()) {
    const productRef = doc(
      db,
      'users',
      uid,
      'products',
      productId
    );

    const snapshot = await getDoc(productRef);

    if (!snapshot.exists()) {
      throw new Error('Um produto do carrinho não existe mais.');
    }

    const product = snapshot.data();

    if (product.active === false) {
      throw new Error(`O produto "${product.name}" está inativo.`);
    }

    if (!Number.isSafeInteger(product.stock) || product.stock < qty) {
      throw new Error(
        `Estoque insuficiente para "${product.name}". Disponível: ${product.stock || 0}.`
      );
    }

    const price = Number(product.price);

    if (!Number.isFinite(price) || price < 0) {
      throw new Error(`O preço de "${product.name}" é inválido.`);
    }

    products.push({
      productId,
      productRef,
      qty,
      name: String(product.name),
      category: String(product.category || 'Outros'),
      price,
    });
  }

  const items = products.map((product) => ({
    productId: product.productId,
    name: product.name,
    category: product.category,
    price: product.price,
    qty: product.qty,
  }));

  const totalCents = items.reduce(
    (sum, item) =>
      sum + Math.round(item.price * 100) * item.qty,
    0
  );

  if (!Number.isSafeInteger(totalCents) || totalCents <= 0) {
    throw new Error('O total da venda precisa ser maior que zero.');
  }

  const saleRef = doc(collection(db, 'users', uid, 'sales'));
  const batch = writeBatch(db);

  batch.set(saleRef, {
    items,
    total: totalCents / 100,
    payment,
    createdAt: serverTimestamp(),
  });

  for (const product of products) {
    batch.update(product.productRef, {
      stock: increment(-product.qty),
    });
  }

  await batch.commit();

  return {
    id: saleRef.id,
    total: totalCents / 100,
    items,
  };
}

// PAINEL: VENDAS EM TEMPO REAL

export function subscribeSales(uid, desde, cb, onError) {
  if (!uid) {
    onError?.(new Error('Você precisa estar logado.'));
    return () => {};
  }

  if (!(desde instanceof Date) || Number.isNaN(desde.getTime())) {
    onError?.(new Error('A data inicial do painel é inválida.'));
    return () => {};
  }

  const salesQuery = query(
    collection(db, 'users', uid, 'sales'),
    where('createdAt', '>=', desde),
    orderBy('createdAt', 'desc')
  );

  return onSnapshot(
    salesQuery,
    (snapshot) => {
      const sales = snapshot.docs.map((item) => ({
        id: item.id,
        ...item.data(),
      }));

      cb(sales);
    },
    (error) => {
      onError?.(error);
    }
  );
}