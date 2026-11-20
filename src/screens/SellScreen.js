
// Caminho: src/screens/SellScreen.js

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Button, Input, Empty, Chip } from '../components/ui';
import {
  getProductsFromApi,
  createSaleFromApi,
} from '../services/api';
import { colors, spacing, radius, brl } from '../theme';

const PAYMENTS = [
  { id: 'dinheiro', label: 'Dinheiro', icon: 'cash-outline' },
  { id: 'pix', label: 'Pix', icon: 'phone-portrait-outline' },
  { id: 'cartao', label: 'Cartão', icon: 'card-outline' },
];

// Fotos dos produtos cadastradas na pasta assets/products.
const PRODUCT_IMAGES = {
  'Buquê de tulipas': require('../../assets/products/buque-tulipas.jpg'),
  'Buquê de rosas': require('../../assets/products/buque-rosas.jpg'),
  'Girassol unitário': require('../../assets/products/girassol.jpg'),
  'Orquídea': require('../../assets/products/orquidea.jpg'),
  'Buquê de margaridas': require('../../assets/products/buque-margaridas.jpg'),
  'Lírio': require('../../assets/products/lirio.jpg'),
  'Arranjo de flores mistas': require('../../assets/products/arranjo-misto.jpg'),
  'Vaso de suculentas': require('../../assets/products/suculentas.jpg'),
  'Buquê de girassóis': require('../../assets/products/buque-girassois.jpg'),
  'Cesta de flores': require('../../assets/products/cesta-flores.jpg'),
};

function showMessage(title, message) {
  if (Platform.OS === 'web') {
    window.alert(`${title}\n\n${message}`);
    return;
  }
  Alert.alert(title, message);
}

function showError(error) {
  if (error?.code === 'permission-denied') {
    return 'Acesso negado. Confira as permissões.';
  }
  if (error?.code === 'unavailable') {
    return 'Sem conexão. Confira sua internet.';
  }
  return error?.message || 'Não foi possível concluir a operação.';
}

function ProductTile({ product, quantity, onAdd }) {
  const outOfStock =
    !Number.isSafeInteger(product.stock) || product.stock <= 0;

  const productImage = PRODUCT_IMAGES[product.name];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Adicionar ${product.name} ao carrinho`}
      accessibilityState={{ disabled: outOfStock }}
      disabled={outOfStock}
      onPress={() => onAdd(product)}
      style={({ pressed }) => [
        styles.productTile,
        pressed && !outOfStock && styles.pressed,
        outOfStock && styles.outOfStockTile,
      ]}
    >
      {productImage ? (
        <Image
          source={productImage}
          style={styles.tileImage}
          resizeMode="cover"
          accessibilityLabel={`Foto de ${product.name}`}
        />
      ) : (
        <View style={styles.tileIcon}>
          <Ionicons
            name="flower-outline"
            size={28}
            color={outOfStock ? colors.textSecondary : colors.primary}
          />
        </View>
      )}

      {quantity > 0 ? (
        <View style={styles.quantityBadge}>
          <Text style={styles.quantityBadgeText}>{quantity}</Text>
        </View>
      ) : null}

      <Text style={styles.tileName} numberOfLines={2}>
        {product.name}
      </Text>

      <Text
        style={styles.tilePrice}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {brl(product.price)}
      </Text>

      <Text style={styles.tileStock} numberOfLines={1}>
        {outOfStock ? 'Sem estoque' : `Estoque: ${product.stock}`}
      </Text>
    </Pressable>
  );
}

function CartLine({ item, onChangeQty, onRemove }) {
  return (
    <View style={styles.cartLine}>
      <View style={styles.cartLineInfo}>
        <Text style={styles.cartItemName} numberOfLines={2}>
          {item.name}
        </Text>

        <Text style={styles.cartItemPrice}>
          {brl(item.price)} cada
        </Text>

        <Text style={styles.cartItemSubtotal}>
          {brl(item.price * item.qty)}
        </Text>
      </View>

      <View style={styles.stepper}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Diminuir quantidade de ${item.name}`}
          onPress={() => {
            if (item.qty === 1) {
              onRemove(item.productId);
            } else {
              onChangeQty(item.productId, -1);
            }
          }}
          style={styles.stepButton}
        >
          <Ionicons name="remove" size={20} color={colors.text} />
        </Pressable>

        <Text style={styles.stepValue}>{item.qty}</Text>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Aumentar quantidade de ${item.name}`}
          onPress={() => onChangeQty(item.productId, 1)}
          style={styles.stepButton}
        >
          <Ionicons name="add" size={20} color={colors.primaryDark} />
        </Pressable>
      </View>
    </View>
  );
}

function CartModal({
  visible,
  cart,
  total,
  payment,
  setPayment,
  onChangeQty,
  onRemove,
  onClose,
  onFinish,
  finishing,
}) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.cartModal}>
          <View style={styles.modalHeader}>
            <View style={styles.modalTitleGroup}>
              <Text style={styles.modalTitle}>Seu carrinho</Text>
              <Text style={styles.modalSubtitle}>
                Confira suas escolhas antes de concluir o pedido.
              </Text>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Fechar carrinho"
              onPress={onClose}
              disabled={finishing}
              style={styles.closeButton}
            >
              <Ionicons name="close" size={24} color={colors.text} />
            </Pressable>
          </View>

          {cart.length === 0 ? (
            <Empty
              emoji="🛍️"
              title="Carrinho vazio"
              description="Escolha algumas flores para começar seu pedido."
            />
          ) : (
            <ScrollView
              style={styles.cartScroll}
              contentContainerStyle={styles.cartList}
              keyboardShouldPersistTaps="handled"
            >
              {cart.map((item) => (
                <CartLine
                  key={item.productId}
                  item={item}
                  onChangeQty={onChangeQty}
                  onRemove={onRemove}
                />
              ))}
            </ScrollView>
          )}

          <View style={styles.paymentSection}>
            <Text style={styles.sectionTitle}>Forma de pagamento</Text>

            <View style={styles.paymentOptions}>
              {PAYMENTS.map((option) => {
                const selected = payment === option.id;

                return (
                  <Pressable
                    key={option.id}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected }}
                    onPress={() => setPayment(option.id)}
                    style={[
                      styles.paymentOption,
                      selected && styles.paymentOptionSelected,
                    ]}
                  >
                    <Ionicons
                      name={option.icon}
                      size={22}
                      color={
                        selected
                          ? colors.primaryDark
                          : colors.textSecondary
                      }
                    />
                    <Text
                      style={[
                        styles.paymentLabel,
                        selected && styles.paymentLabelSelected,
                      ]}
                    >
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total da venda</Text>
            <Text style={styles.totalValue} adjustsFontSizeToFit>
              {brl(total)}
            </Text>
          </View>

          <Button
            title="Finalizar venda"
            onPress={onFinish}
            loading={finishing}
            disabled={cart.length === 0 || finishing}
            style={styles.finishButton}
          />

          <Button
            title="Continuar comprando"
            variant="secondary"
            onPress={onClose}
            disabled={finishing}
          />
        </View>
      </View>
    </Modal>
  );
}

export default function SellScreen() {
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('Todos');
  const [payment, setPayment] = useState('dinheiro');
  const [cartVisible, setCartVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [finishing, setFinishing] = useState(false);
  const [screenError, setScreenError] = useState('');

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setScreenError('');

    try {
      const result = await getProductsFromApi();

      setProducts(
        (result.products || []).filter(
          (item) => item.active !== false
        )
      );
    } catch (error) {
      setScreenError(showError(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const categories = useMemo(() => {
    const names = [
      ...new Set(
        products.map((item) => item.category || 'Outros')
      ),
    ].sort((a, b) => a.localeCompare(b, 'pt-BR'));

    return ['Todos', ...names];
  }, [products]);

  const visibleProducts = useMemo(() => {
    const term = search.trim().toLocaleLowerCase('pt-BR');

    return products.filter((product) => {
      const matchesSearch =
        !term ||
        String(product.name || '')
          .toLocaleLowerCase('pt-BR')
          .includes(term);

      const matchesCategory =
        category === 'Todos' ||
        (product.category || 'Outros') === category;

      return matchesSearch && matchesCategory;
    });
  }, [products, search, category]);

  const cartCount = cart.reduce(
    (sum, item) => sum + item.qty,
    0
  );

  const total = cart.reduce(
    (sum, item) => sum + item.price * item.qty,
    0
  );

  function getCartQty(productId) {
    return (
      cart.find((item) => item.productId === productId)?.qty || 0
    );
  }

  async function addProduct(product) {
    const currentQty = getCartQty(product.id);

    if (currentQty >= product.stock) {
      showMessage(
        'Estoque insuficiente',
        `Você tem apenas ${product.stock} unidade(s) de ${product.name}.`
      );
      return;
    }

    setCart((current) => {
      const existing = current.find(
        (item) => item.productId === product.id
      );

      if (existing) {
        return current.map((item) =>
          item.productId === product.id
            ? { ...item, qty: item.qty + 1 }
            : item
        );
      }

      return [
        ...current,
        {
          productId: product.id,
          name: product.name,
          price: Number(product.price),
          category: product.category || 'Outros',
          qty: 1,
        },
      ];
    });

    try {
      await Haptics.impactAsync(
        Haptics.ImpactFeedbackStyle.Light
      );
    } catch (_) {
      // O feedback tátil pode não estar disponível.
    }
  }

  function changeQuantity(productId, amount) {
    const product = products.find(
      (item) => item.id === productId
    );

    const current = getCartQty(productId);
    const next = current + amount;

    if (next > 0 && (!product || next > product.stock)) {
      showMessage(
        'Estoque insuficiente',
        `Estoque disponível: ${product?.stock ?? 0}.`
      );
      return;
    }

    setCart((currentCart) =>
      currentCart
        .map((item) =>
          item.productId === productId
            ? { ...item, qty: item.qty + amount }
            : item
        )
        .filter((item) => item.qty > 0)
    );
  }

  function removeFromCart(productId) {
    setCart((current) =>
      current.filter((item) => item.productId !== productId)
    );
  }

  async function finishSale() {
    if (finishing) return;

    if (!cart.length) {
      showMessage(
        'Carrinho vazio',
        'Adicione produtos antes de finalizar.'
      );
      return;
    }

    const invalidItem = cart.find((item) => {
      const product = products.find(
        (p) => p.id === item.productId
      );

      return (
        !product ||
        product.active === false ||
        !Number.isSafeInteger(product.stock) ||
        item.qty > product.stock
      );
    });

    if (invalidItem) {
      showMessage(
        'Confira o estoque',
        `A quantidade de "${invalidItem.name}" não está mais disponível. Revise o carrinho.`
      );
      await loadProducts();
      return;
    }

    setFinishing(true);

    try {
      // A API valida o estoque novamente e registra a venda
      // em uma transação no Firebase.
      const result = await createSaleFromApi({
        items: cart.map((item) => ({
          productId: item.productId,
          qty: item.qty,
        })),
        payment,
      });

      const sale = result.sale;

      setCart([]);
      setPayment('dinheiro');
      setCartVisible(false);

      // Atualiza a tela para mostrar o estoque após a venda.
      await loadProducts();

      try {
        await Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success
        );
      } catch (_) {
        // Feedback tátil indisponível neste ambiente.
      }

      showMessage(
        'Venda registrada!',
        `Total: ${brl(sale.total)}\nO estoque foi atualizado.`
      );
    } catch (error) {
      showMessage(
        'Não foi possível finalizar',
        showError(error)
      );

      // Recarrega o catálogo para refletir possíveis alterações
      // no estoque feitas por outra venda.
      await loadProducts();
    } finally {
      setFinishing(false);
    }
  }

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.title}>Flores para você 🌷</Text>
        <Text style={styles.subtitle}>
          Escolha suas flores, buquês e arranjos favoritos.
        </Text>
      </View>

      <View style={styles.searchBox}>
        <Ionicons
          name="search-outline"
          size={21}
          color={colors.textSecondary}
        />
        <Input
          placeholder="Buscar flores ou arranjos..."
          value={search}
          onChangeText={setSearch}
          style={styles.searchInputContainer}
          inputStyle={styles.searchInput}
          returnKeyType="search"
        />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryList}
      >
        {categories.map((item) => (
          <Chip
            key={item}
            label={item}
            selected={category === item}
            onPress={() => setCategory(item)}
            style={styles.categoryChip}
          />
        ))}
      </ScrollView>

      <View style={styles.catalogHeader}>
        <Text style={styles.catalogTitle}>Catálogo de flores</Text>
        <Text style={styles.catalogCount}>
          {visibleProducts.length}{' '}
          {visibleProducts.length === 1 ? 'item' : 'itens'}
        </Text>
      </View>

      {screenError ? (
        <View style={styles.centerState}>
          <Empty
            emoji="⚠️"
            title="Não foi possível carregar"
            description={screenError}
          />
          <Button
            title="Tentar novamente"
            variant="secondary"
            onPress={loadProducts}
          />
        </View>
      ) : loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator
            size="large"
            color={colors.primary}
          />
          <Text style={styles.loadingText}>
            Preparando as flores...
          </Text>
        </View>
      ) : products.length === 0 ? (
        <View style={styles.centerState}>
          <Empty
            emoji="💐"
            title="Seu catálogo está vazio"
            description="Cadastre flores, buquês e arranjos na tela Produtos para começar."
          />
        </View>
      ) : visibleProducts.length === 0 ? (
        <View style={styles.centerState}>
          <Empty
            emoji="🔎"
            title="Não encontramos essa flor"
            description="Tente buscar por outro nome ou categoria."
          />
        </View>
      ) : (
        <FlatList
          data={visibleProducts}
          numColumns={2}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={styles.gridItem}>
              <ProductTile
                product={item}
                quantity={getCartQty(item.id)}
                onAdd={addProduct}
              />
            </View>
          )}
          contentContainerStyle={styles.grid}
          columnWrapperStyle={styles.gridRow}
          showsVerticalScrollIndicator={false}
        />
      )}

      {cartCount > 0 && (
        <View style={styles.floatingCart}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Abrir carrinho com ${cartCount} itens`}
            onPress={() => setCartVisible(true)}
            style={styles.floatingCartButton}
          >
            <View style={styles.cartIconWrap}>
              <Ionicons
                name="cart-outline"
                size={24}
                color="#FFFFFF"
              />
              <View style={styles.floatingBadge}>
                <Text style={styles.floatingBadgeText}>
                  {cartCount > 99 ? '99+' : cartCount}
                </Text>
              </View>
            </View>

            <Text style={styles.floatingCartLabel}>
              Ver meu carrinho
            </Text>

            <Text
              style={styles.floatingCartTotal}
              adjustsFontSizeToFit
            >
              {brl(total)}
            </Text>
          </Pressable>
        </View>
      )}

      <CartModal
        visible={cartVisible}
        cart={cart}
        total={total}
        payment={payment}
        setPayment={setPayment}
        onChangeQty={changeQuantity}
        onRemove={removeFromCart}
        onClose={() => {
          if (!finishing) setCartVisible(false);
        }}
        onFinish={finishSale}
        finishing={finishing}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.text,
  },
  subtitle: {
    marginTop: spacing.xs,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textSecondary,
  },
  searchBox: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.lg,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
  },
  searchInputContainer: {
    flex: 1,
    marginBottom: 0,
  },
  searchInput: {
    minHeight: 48,
    paddingHorizontal: 0,
    borderWidth: 0,
    backgroundColor: 'transparent',
  },
  categoryList: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  categoryChip: {
    minHeight: 44,
    justifyContent: 'center',
  },
  catalogHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  catalogTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
  },
  catalogCount: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  grid: {
    paddingHorizontal: spacing.lg,
    paddingBottom: 120,
  },
  gridRow: {
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  gridItem: {
    flex: 1,
    minWidth: 0,
  },
  productTile: {
    minHeight: 190,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pressed: {
    opacity: 0.78,
  },
  outOfStockTile: {
    opacity: 0.65,
  },
  tileIcon: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    marginBottom: spacing.md,
  },
  tileImage: {
    width: '100%',
    height: 110,
    borderRadius: radius.md,
    marginBottom: spacing.md,
    backgroundColor: colors.background,
  },
  quantityBadge: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    minWidth: 28,
    height: 28,
    paddingHorizontal: 6,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  quantityBadgeText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  tileName: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
    color: colors.text,
    minHeight: 40,
  },
  tilePrice: {
    marginTop: spacing.sm,
    fontSize: 17,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  tileStock: {
    marginTop: spacing.xs,
    fontSize: 12,
    color: colors.textSecondary,
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  loadingText: {
    color: colors.textSecondary,
  },
  floatingCart: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: spacing.lg,
  },
  floatingCartButton: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    elevation: 5,
  },
  cartIconWrap: {
    position: 'relative',
    width: 32,
    height: 32,
    justifyContent: 'center',
  },
  floatingBadge: {
    position: 'absolute',
    right: -8,
    top: -7,
    minWidth: 19,
    height: 19,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 3,
  },
  floatingBadgeText: {
    color: colors.primaryDark,
    fontSize: 10,
    fontWeight: '800',
  },
  floatingCartLabel: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  floatingCartTotal: {
    maxWidth: 125,
    fontSize: 17,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(48,40,58,0.42)',
  },
  cartModal: {
    maxHeight: '92%',
    backgroundColor: colors.background,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  modalTitleGroup: {
    flex: 1,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.text,
  },
  modalSubtitle: {
    marginTop: spacing.xs,
    fontSize: 13,
    color: colors.textSecondary,
  },
  closeButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartScroll: {
    flexShrink: 1,
  },
  cartList: {
    paddingBottom: spacing.md,
  },
  cartLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  cartLineInfo: {
    flex: 1,
  },
  cartItemName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  cartItemPrice: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  cartItemSubtotal: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.primaryDark,
    marginTop: spacing.xs,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  stepButton: {
    width: 40,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  stepValue: {
    minWidth: 22,
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  paymentSection: {
    paddingTop: spacing.md,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.md,
  },
  paymentOptions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  paymentOption: {
    flex: 1,
    minHeight: 68,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    padding: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  paymentOptionSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  paymentLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  paymentLabelSelected: {
    color: colors.primaryDark,
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingVertical: spacing.lg,
    marginTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  totalValue: {
    fontSize: 25,
    fontWeight: '800',
    color: colors.primaryDark,
    maxWidth: '55%',
  },
  finishButton: {
    marginBottom: spacing.sm,
  },
});
