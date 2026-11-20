
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button, Card, Empty, Input } from '../components/ui';
import {
  createProductFromApi,
  deleteProductFromApi,
  getProductsFromApi,
  updateProductFromApi,
} from '../services/api';
import { colors, radius, spacing, brl } from '../theme';

function errorMessage(error) {
  if (error?.message?.includes('permissão')) {
    return error.message;
  }

  return error?.message || 'Ocorreu um erro. Tente novamente.';
}

function parsePriceInCents(value) {
  let normalized = String(value).trim().replace(/\s/g, '');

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

function ProductForm({ visible, product, onClose, onSave, saving }) {
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('');
  const [category, setCategory] = useState('');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!visible) return;

    setName(product?.name || '');
    setPrice(
      product?.price != null
        ? String(product.price).replace('.', ',')
        : ''
    );
    setStock(product?.stock != null ? String(product.stock) : '');
    setCategory(product?.category || '');
    setFormError('');
  }, [visible, product]);

  async function handleSave() {
    const priceInCents = parsePriceInCents(price);
    const parsedStock = Number(stock.trim());

    if (!name.trim() || !category.trim()) {
      setFormError('Preencha o nome e a categoria.');
      return;
    }

    if (
      priceInCents === null ||
      !Number.isSafeInteger(priceInCents) ||
      priceInCents < 0
    ) {
      setFormError('Informe um preço válido com até duas casas decimais.');
      return;
    }

    if (
      !stock.trim() ||
      !Number.isSafeInteger(parsedStock) ||
      parsedStock < 0
    ) {
      setFormError(
        'Informe o estoque como um número inteiro igual ou maior que zero.'
      );
      return;
    }

    setFormError('');

    try {
      await onSave({
        ...(product?.id ? { id: product.id } : {}),
        name: name.trim(),
        price: priceInCents / 100,
        stock: parsedStock,
        category: category.trim(),
      });
    } catch (error) {
      setFormError(errorMessage(error));
    }
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.modalOverlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.modalCard}>
          <View style={styles.modalHeader}>
            <View style={styles.modalTitleArea}>
              <Text style={styles.modalTitle}>
                {product ? 'Editar produto' : 'Adicionar ao catálogo'}
              </Text>

              <Text style={styles.modalSubtitle}>
                Preencha as informações do produto.
              </Text>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Fechar formulário"
              onPress={onClose}
              disabled={saving}
              style={styles.closeButton}
            >
              <Ionicons name="close" size={24} color={colors.text} />
            </Pressable>
          </View>

          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.formContent}
          >
            <Input
              label="Nome do produto"
              placeholder="Ex.: Buquê de tulipas"
              value={name}
              onChangeText={setName}
              autoCapitalize="sentences"
              maxLength={100}
            />

            <Input
              label="Categoria"
              placeholder="Ex.: Flores, buquês, arranjos"
              value={category}
              onChangeText={setCategory}
              autoCapitalize="sentences"
              maxLength={50}
            />

            <Input
              label="Preço de venda (R$)"
              placeholder="Ex.: 45,00"
              value={price}
              onChangeText={setPrice}
              keyboardType="decimal-pad"
            />

            <Input
              label="Quantidade em estoque"
              placeholder="Ex.: 20"
              value={stock}
              onChangeText={setStock}
              keyboardType="number-pad"
            />

            {formError ? (
              <View style={styles.errorBox}>
                <Ionicons
                  name="alert-circle-outline"
                  size={20}
                  color={colors.danger}
                />

                <Text accessibilityRole="alert" style={styles.errorBoxText}>
                  {formError}
                </Text>
              </View>
            ) : null}

            <Button
              title={product ? 'Salvar alterações' : 'Cadastrar produto'}
              onPress={handleSave}
              loading={saving}
              style={styles.saveButton}
            />

            <Button
              title="Cancelar"
              variant="secondary"
              onPress={onClose}
              disabled={saving}
            />
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function ProductItem({ item, onEdit, onDelete, deleting }) {
  return (
    <Card style={styles.productCard}>
      <View style={styles.productTop}>
        <View style={styles.productIcon}>
          <Ionicons
            name="flower-outline"
            size={25}
            color={colors.primaryDark}
          />
        </View>

        <View style={styles.productInfo}>
          <Text style={styles.productName} numberOfLines={2}>
            {item.name}
          </Text>

          <Text style={styles.productCategory} numberOfLines={1}>
            {item.category}
          </Text>
        </View>

        <Text
          style={styles.productPrice}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {brl(item.price)}
        </Text>
      </View>

      <View style={styles.productBottom}>
        <View style={styles.stockPill}>
          <Text style={styles.stockText}>
            Estoque: {item.stock}
          </Text>
        </View>

        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Editar ${item.name}`}
            onPress={() => onEdit(item)}
            style={styles.actionButton}
          >
            <Ionicons
              name="create-outline"
              size={21}
              color={colors.primaryDark}
            />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Excluir ${item.name}`}
            onPress={() => onDelete(item)}
            disabled={deleting}
            style={styles.actionButton}
          >
            {deleting ? (
              <ActivityIndicator color={colors.danger} />
            ) : (
              <Ionicons
                name="trash-outline"
                size={21}
                color={colors.danger}
              />
            )}
          </Pressable>
        </View>
      </View>
    </Card>
  );
}

export default function ProductsScreen() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [screenError, setScreenError] = useState('');
  const [formVisible, setFormVisible] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setScreenError('');

    try {
      const result = await getProductsFromApi();
      setProducts(result.products || []);
    } catch (error) {
      setScreenError(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts, refreshKey]);

  const filteredProducts = useMemo(() => {
    const term = search.trim().toLocaleLowerCase('pt-BR');

    if (!term) return products;

    return products.filter((product) => {
      const name = String(product.name || '').toLocaleLowerCase('pt-BR');
      const category = String(product.category || '').toLocaleLowerCase('pt-BR');

      return name.includes(term) || category.includes(term);
    });
  }, [products, search]);

  function openNewProduct() {
    setSelectedProduct(null);
    setFormVisible(true);
  }

  function openEditProduct(product) {
    setSelectedProduct(product);
    setFormVisible(true);
  }

  function closeForm() {
    if (saving) return;

    setFormVisible(false);
    setSelectedProduct(null);
  }

  async function handleSave(productData) {
    setSaving(true);

    try {
      if (productData.id) {
        await updateProductFromApi(productData.id, {
          name: productData.name,
          price: productData.price,
          stock: productData.stock,
          category: productData.category,
        });
      } else {
        await createProductFromApi({
          name: productData.name,
          price: productData.price,
          stock: productData.stock,
          category: productData.category,
        });
      }

      setFormVisible(false);
      setSelectedProduct(null);
      await loadProducts();
    } finally {
      setSaving(false);
    }
  }

  function handleDelete(product) {
    async function confirmDelete() {
      setDeletingId(product.id);

      try {
        await deleteProductFromApi(product.id);
        await loadProducts();
      } catch (error) {
        const message = errorMessage(error);

        if (Platform.OS === 'web') {
          window.alert(`Não foi possível excluir: ${message}`);
        } else {
          Alert.alert('Não foi possível excluir', message);
        }
      } finally {
        setDeletingId(null);
      }
    }

    if (Platform.OS === 'web') {
      const confirmed = window.confirm(
        `Deseja excluir "${product.name}"? Essa ação não poderá ser desfeita.`
      );

      if (confirmed) {
        confirmDelete();
      }

      return;
    }

    Alert.alert(
      'Excluir produto',
      `Deseja excluir "${product.name}"? Essa ação não poderá ser desfeita.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: confirmDelete,
        },
      ]
    );
  }

  const renderProduct = ({ item }) => (
    <ProductItem
      item={item}
      onEdit={openEditProduct}
      onDelete={handleDelete}
      deleting={deletingId === item.id}
    />
  );

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <View style={styles.headerIcon}>
          <Ionicons
            name="flower-outline"
            size={25}
            color={colors.primaryDark}
          />
        </View>

        <Text style={styles.title}>Nosso catálogo 🌷</Text>

        <Text style={styles.subtitle}>
          Organize suas flores, buquês e arranjos.
        </Text>
      </View>

      <View style={styles.searchArea}>
        <View style={styles.searchBox}>
          <Ionicons
            name="search-outline"
            size={21}
            color={colors.textSecondary}
          />

          <Input
            placeholder="Buscar por nome ou categoria"
            value={search}
            onChangeText={setSearch}
            style={styles.searchInputContainer}
            inputStyle={styles.searchInput}
            returnKeyType="search"
          />

          {search ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Limpar busca"
              onPress={() => setSearch('')}
              style={styles.clearSearch}
            >
              <Ionicons
                name="close-circle"
                size={20}
                color={colors.textSecondary}
              />
            </Pressable>
          ) : null}
        </View>
      </View>

      <View style={styles.listHeading}>
        <Text style={styles.listTitle}>Seus produtos</Text>

        <Text style={styles.count}>
          {products.length} {products.length === 1 ? 'produto' : 'produtos'}
        </Text>
      </View>

      {screenError ? (
        <Card style={styles.screenErrorCard}>
          <Text style={styles.screenErrorText}>{screenError}</Text>

          <Button
            title="Tentar novamente"
            variant="secondary"
            onPress={() => setRefreshKey((key) => key + 1)}
          />
        </Card>
      ) : loading ? (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Preparando seu catálogo...</Text>
        </View>
      ) : filteredProducts.length === 0 ? (
        <ScrollView
          contentContainerStyle={styles.emptyContent}
          keyboardShouldPersistTaps="handled"
        >
          <Empty
            emoji={search ? '🔎' : '🌷'}
            title={
              search
                ? 'Nenhuma flor encontrada'
                : 'Seu catálogo está florescendo!'
            }
            description={
              search
                ? 'Tente pesquisar por outro nome ou categoria.'
                : 'Adicione suas primeiras flores, buquês e arranjos para começar.'
            }
          />

          {!search && (
            <Button
              title="Adicionar primeira flor"
              onPress={openNewProduct}
              style={styles.emptyButton}
            />
          )}
        </ScrollView>
      ) : (
        <FlatList
          data={filteredProducts}
          renderItem={renderProduct}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        />
      )}

      <View style={styles.bottomBar}>
        <Button
          title="＋  Novo produto"
          onPress={openNewProduct}
          style={styles.addButton}
        />
      </View>

      <ProductForm
        visible={formVisible}
        product={selectedProduct}
        onClose={closeForm}
        onSave={handleSave}
        saving={saving}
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

  headerIcon: {
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    marginBottom: spacing.md,
  },

  title: {
    color: colors.text,
    fontSize: 28,
    fontWeight: '800',
  },

  subtitle: {
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 21,
    marginTop: spacing.xs,
  },

  searchArea: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },

  searchBox: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },

  searchInputContainer: {
    flex: 1,
    marginBottom: 0,
  },

  searchInput: {
    minHeight: 48,
    paddingHorizontal: 0,
    paddingVertical: spacing.sm,
    borderWidth: 0,
    backgroundColor: 'transparent',
  },

  clearSearch: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },

  listHeading: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  listTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
  },

  count: {
    fontSize: 13,
    color: colors.textSecondary,
  },

  listContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    gap: spacing.md,
  },

  productCard: {
    padding: spacing.md,
  },

  productTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },

  productIcon: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  productInfo: {
    flex: 1,
  },

  productName: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
  },

  productCategory: {
    color: colors.textSecondary,
    fontSize: 13,
    marginTop: spacing.xs,
  },

  productPrice: {
    color: colors.primaryDark,
    fontSize: 16,
    fontWeight: '800',
    maxWidth: 110,
  },

  productBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    marginTop: spacing.md,
    paddingTop: spacing.sm,
  },

  stockPill: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.primaryLight,
    borderRadius: radius.pill,
  },

  stockText: {
    color: colors.primaryDark,
    fontSize: 13,
    fontWeight: '600',
  },

  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  actionButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
  },

  bottomBar: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
    backgroundColor: colors.background,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },

  addButton: {
    width: '100%',
  },

  emptyContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: spacing.lg,
  },

  emptyButton: {
    marginTop: spacing.md,
  },

  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },

  loadingText: {
    fontSize: 14,
    color: colors.textSecondary,
  },

  screenErrorCard: {
    marginHorizontal: spacing.lg,
    gap: spacing.md,
  },

  screenErrorText: {
    color: colors.danger,
    lineHeight: 21,
  },

  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(48, 40, 58, 0.45)',
  },

  modalCard: {
    maxHeight: '92%',
    backgroundColor: colors.background,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xl,
  },

  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },

  modalTitleArea: {
    flex: 1,
  },

  modalTitle: {
    fontSize: 23,
    fontWeight: '800',
    color: colors.text,
  },

  modalSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },

  closeButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
  },

  formContent: {
    paddingBottom: spacing.md,
  },

  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    backgroundColor: colors.dangerLight,
    padding: spacing.md,
    borderRadius: radius.md,
    marginBottom: spacing.lg,
  },

  errorBoxText: {
    flex: 1,
    color: colors.danger,
    fontSize: 14,
    lineHeight: 20,
  },

  saveButton: {
    marginBottom: spacing.md,
  },
});
