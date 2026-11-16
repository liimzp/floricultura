
// Caminho: src/screens/ProfileScreen.js

import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { getUserProfile, updateUserProfile } from '../services/db';
import { colors, spacing, radius } from '../theme';

export default function ProfileScreen() {
  const { user, logout } = useAuth();

  const [profile, setProfile] = useState({
    name: '',
    businessName: '',
    phone: '',
    email: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      if (!user?.uid) {
        setLoading(false);
        return;
      }

      try {
        const data = await getUserProfile(user.uid);

        if (!active) return;

        setProfile({
          name: data?.name || '',
          businessName: data?.businessName || '',
          phone: data?.phone || '',
          email: data?.email || user.email || '',
        });
      } catch (error) {
        console.error('Erro ao carregar perfil:', error);
        if (active) {
          Alert.alert('Erro', 'Não foi possível carregar os dados do perfil.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProfile();

    return () => {
      active = false;
    };
  }, [user?.uid, user?.email]);

  async function handleSave() {
    if (!user?.uid) {
      Alert.alert('Erro', 'Você precisa estar conectado à sua conta.');
      return;
    }

    if (!profile.name.trim()) {
      Alert.alert('Campo obrigatório', 'Informe seu nome.');
      return;
    }

    if (!profile.businessName.trim()) {
      Alert.alert('Campo obrigatório', 'Informe o nome da floricultura.');
      return;
    }

    setSaving(true);

    try {
      await updateUserProfile(user.uid, {
        name: profile.name,
        businessName: profile.businessName,
        phone: profile.phone,
      });

      Alert.alert('Pronto!', 'Seus dados foram atualizados.');
    } catch (error) {
      console.error('Erro ao salvar perfil:', error);
      Alert.alert(
        'Não foi possível salvar',
        error?.message || 'Tente novamente.'
      );
    } finally {
      setSaving(false);
    }
  }

  function handleLogout() {
    Alert.alert(
      'Sair da conta',
      'Tem certeza de que deseja sair da sua floricultura?',
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Sair',
          style: 'destructive',
          onPress: async () => {
            try {
              await logout();
            } catch (error) {
              console.error('Erro ao sair da conta:', error);
              Alert.alert('Erro', 'Não foi possível sair. Tente novamente.');
            }
          },
        },
      ]
    );
  }

  const initial = (profile.name.trim() || profile.email || '?')
    .charAt(0)
    .toUpperCase();

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Carregando perfil...</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>Meu perfil 🌷</Text>
        <Text style={styles.subtitle}>
          Confira e atualize os dados da sua floricultura.
        </Text>

        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initial}</Text>
          </View>

          <Text style={styles.profileName}>
            {profile.name.trim() || 'Seu nome'}
          </Text>
          <Text style={styles.profileEmail}>
            {profile.email || user?.email || 'E-mail não informado'}
          </Text>
        </View>

        <View style={styles.formCard}>
          <Text style={styles.sectionTitle}>Dados da floricultura</Text>

          <Text style={styles.label}>Seu nome</Text>
          <TextInput
            style={styles.input}
            value={profile.name}
            onChangeText={(value) =>
              setProfile((current) => ({ ...current, name: value }))
            }
            placeholder="Digite seu nome"
            placeholderTextColor={colors.textSecondary}
            autoCapitalize="words"
            maxLength={100}
            accessibilityLabel="Seu nome"
          />

          <Text style={styles.label}>Nome da floricultura</Text>
          <TextInput
            style={styles.input}
            value={profile.businessName}
            onChangeText={(value) =>
              setProfile((current) => ({
                ...current,
                businessName: value,
              }))
            }
            placeholder="Ex.: Floricultura Primavera"
            placeholderTextColor={colors.textSecondary}
            autoCapitalize="words"
            maxLength={100}
            accessibilityLabel="Nome da floricultura"
          />

          <Text style={styles.label}>Telefone (opcional)</Text>
          <TextInput
            style={styles.input}
            value={profile.phone}
            onChangeText={(value) =>
              setProfile((current) => ({ ...current, phone: value }))
            }
            placeholder="Digite seu telefone"
            placeholderTextColor={colors.textSecondary}
            keyboardType="phone-pad"
            maxLength={25}
            accessibilityLabel="Telefone"
          />

          <Text style={styles.label}>E-mail</Text>
          <View style={styles.emailField}>
            <Ionicons
              name="mail-outline"
              size={19}
              color={colors.textSecondary}
            />
            <Text style={styles.emailText}>
              {profile.email || user?.email || 'E-mail não informado'}
            </Text>
          </View>
          <Text style={styles.helperText}>
            O e-mail é usado para entrar na sua conta e não pode ser alterado
            nesta tela.
          </Text>

          <Pressable
            style={({ pressed }) => [
              styles.saveButton,
              pressed && styles.buttonPressed,
              saving && styles.buttonDisabled,
            ]}
            onPress={handleSave}
            disabled={saving}
            accessibilityRole="button"
            accessibilityLabel="Salvar alterações do perfil"
          >
            {saving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Ionicons name="save-outline" size={20} color="#FFFFFF" />
                <Text style={styles.saveButtonText}>Salvar alterações</Text>
              </>
            )}
          </Pressable>
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.logoutButton,
            pressed && styles.buttonPressed,
          ]}
          onPress={handleLogout}
          accessibilityRole="button"
          accessibilityLabel="Sair da conta"
        >
          <Ionicons name="log-out-outline" size={21} color={colors.danger} />
          <Text style={styles.logoutText}>Sair da conta</Text>
        </Pressable>

        <Text style={styles.version}>Floricultura 🌷</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xl || 24,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
    padding: spacing.lg,
  },
  loadingText: {
    marginTop: spacing.sm,
    color: colors.textSecondary,
    fontSize: 14,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.text,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  profileCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    alignItems: 'center',
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  avatar: {
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  avatarText: {
    color: colors.primaryDark,
    fontSize: 34,
    fontWeight: '800',
  },
  profileName: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
  },
  profileEmail: {
    marginTop: spacing.xs,
    color: colors.textSecondary,
    fontSize: 14,
    textAlign: 'center',
  },
  formCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.md,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.xs,
    marginTop: spacing.sm,
  },
  input: {
    minHeight: 50,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.background,
  },
  emailField: {
    minHeight: 50,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.background,
  },
  emailText: {
    flex: 1,
    color: colors.textSecondary,
    fontSize: 14,
  },
  helperText: {
    marginTop: spacing.xs,
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
  },
  saveButton: {
    minHeight: 52,
    marginTop: spacing.lg,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  buttonPressed: {
    opacity: 0.8,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  logoutButton: {
    minHeight: 52,
    marginTop: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.dangerLight,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  logoutText: {
    color: colors.danger,
    fontSize: 15,
    fontWeight: '700',
  },
  version: {
    textAlign: 'center',
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: spacing.lg,
  },
});
