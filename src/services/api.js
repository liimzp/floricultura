
// Caminho: src/services/api.js

import { Platform } from 'react-native';
import { auth } from '../config/firebase';

const API_URL =
  Platform.OS === 'web'
    ? process.env.EXPO_PUBLIC_API_URL
    : process.env.EXPO_PUBLIC_API_URL_MOBILE;

async function apiRequest(path, options = {}) {
  const currentUser = auth.currentUser;

  if (!currentUser) {
    throw new Error('Entre na sua conta para continuar.');
  }

  if (!API_URL) {
    throw new Error('A URL da API não está configurada no .env.');
  }

  const token = await currentUser.getIdToken();

  let response;

  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...options.headers,
      },
    });
  } catch {
    throw new Error(
      'Não foi possível conectar à API. Verifique sua conexão e tente novamente.'
    );
  }

  let data;

  try {
    data = await response.json();
  } catch {
    throw new Error('A API retornou uma resposta inválida.');
  }

  if (!response.ok) {
    throw new Error(
      data.error || 'Não foi possível concluir a operação.'
    );
  }

  return data;
}

// PRODUTOS

export function getProductsFromApi() {
  return apiRequest('/products');
}

export function createProductFromApi(product) {
  return apiRequest('/products', {
    method: 'POST',
    body: JSON.stringify(product),
  });
}

export function updateProductFromApi(productId, product) {
  return apiRequest(`/products/${encodeURIComponent(productId)}`, {
    method: 'PUT',
    body: JSON.stringify(product),
  });
}

export function deleteProductFromApi(productId) {
  return apiRequest(`/products/${encodeURIComponent(productId)}`, {
    method: 'DELETE',
  });
}

// VENDAS

export function createSaleFromApi({ items, payment }) {
  return apiRequest('/sales', {
    method: 'POST',
    body: JSON.stringify({ items, payment }),
  });
}

// RELATÓRIOS

export function getReportSummaryFromApi(days = 30) {
  if (![7, 30].includes(Number(days))) {
    throw new Error('O período deve ser de 7 ou 30 dias.');
  }

  return apiRequest(`/reports/summary?days=${Number(days)}`);
}
