
// Caminho: src/screens/AuthScreens.js

import React, { useState } from 'react';

import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Button, Card, Input } from '../components/ui';
import { colors, radius, spacing } from '../theme';
import { useAuth } from '../context/AuthContext';

function getAuthErrorMessage(error) {
  const messages = {
    'auth/invalid-email': 'Digite um e-mail válido.',
    'auth/invalid-credential': 'E-mail ou senha incorretos.',
    'auth/user-not-found': 'E-mail ou senha incorretos.',
    'auth/wrong-password': 'E-mail ou senha incorretos.',
    'auth/email-already-in-use': 'Este e-mail já está cadastrado.',
    'auth/weak-password': 'A senha precisa ter pelo menos 6 caracteres.',
    'auth/missing-password': 'Digite sua senha.',
    'auth/missing-email': 'Digite seu e-mail.',
    'auth/too-many-requests':
      'Muitas tentativas. Aguarde um pouco e tente novamente.',
    'auth/network-request-failed':
      'Falha de conexão. Verifique sua internet.',
    'auth/operation-not-allowed':
      'O login por e-mail e senha não está habilitado no Firebase.',
    'auth/invalid-action-code':
      'Este link expirou ou não é mais válido.',
    'auth/user-disabled':
      'Esta conta foi desativada. Entre em contato com o suporte.',
    'auth/unauthorized-domain':
      'Este domínio não está autorizado no Firebase.',
  };

  if (messages[error?.code]) {
    return messages[error.code];
  }

  if (error?.message?.startsWith('A conta foi criada')) {
    return error.message;
  }

  return 'Não foi possível concluir a operação. Tente novamente.';
}

function AuthHeader({ subtitle }) {
  return (
    <View style={styles.header}>
      <View style={styles.logo}>
        <Text style={styles.logoEmoji}>🌷</Text>
      </View>

      <Text style={styles.brand}>Floricultura</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>
    </View>
  );
}

export function LoginScreen({ navigation }) {
  const { login, resetPassword } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);

  async function handleLogin() {
    if (!email.trim() || !password) {
      Alert.alert('Campos obrigatórios', 'Informe seu e-mail e senha.');
      return;
    }

    setLoading(true);

    try {
      await login(email, password);
    } catch (error) {
      Alert.alert('Não foi possível entrar', getAuthErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  async function handleResetPassword() {
    if (!email.trim()) {
      Alert.alert(
        'Informe seu e-mail',
        'Digite seu e-mail no campo acima para receber o link de recuperação.'
      );
      return;
    }

    setResetLoading(true);

    try {
      await resetPassword(email);

      Alert.alert(
        'Confira seu e-mail',
        'Se o endereço estiver cadastrado, você receberá as instruções de recuperação.'
      );
    } catch (error) {
      Alert.alert(
        'Não foi possível recuperar a senha',
        getAuthErrorMessage(error)
      );
    } finally {
      setResetLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <AuthHeader subtitle="Flores e carinho em cada detalhe." />

        <Card style={styles.formCard}>
          <Text style={styles.title}>Bem-vinda de volta!</Text>

          <Text style={styles.description}>
            Entre para acessar sua floricultura.
          </Text>

          <View style={styles.fields}>
            <Input
              label="E-mail"
              placeholder="voce@exemplo.com"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoComplete="email"
              textContentType="emailAddress"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="next"
            />

            <Input
              label="Senha"
              placeholder="Digite sua senha"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete="current-password"
              textContentType="password"
              autoCapitalize="none"
              returnKeyType="done"
              onSubmitEditing={handleLogin}
            />

            <Button
              title={resetLoading ? 'Enviando...' : 'Esqueci minha senha'}
              variant="secondary"
              loading={resetLoading}
              disabled={loading}
              onPress={handleResetPassword}
              style={styles.resetButton}
            />

            <Button
              title="Entrar"
              loading={loading}
              disabled={resetLoading}
              onPress={handleLogin}
            />
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>
              Ainda não tem uma conta?
            </Text>

            <Button
              title="Criar conta"
              variant="secondary"
              onPress={() => navigation.navigate('Cadastro')}
              style={styles.footerButton}
            />
          </View>
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function RegisterScreen({ navigation }) {
  const { register } = useAuth();

  const [name, setName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleRegister() {
    if (
      !name.trim() ||
      !businessName.trim() ||
      !email.trim() ||
      !password
    ) {
      Alert.alert(
        'Campos obrigatórios',
        'Preencha seu nome, negócio, e-mail e senha.'
      );
      return;
    }

    if (password.length < 6) {
      Alert.alert(
        'Senha muito curta',
        'Escolha uma senha com pelo menos 6 caracteres.'
      );
      return;
    }

    setLoading(true);

    try {
      await register({
        name,
        businessName,
        email,
        password,
      });
    } catch (error) {
      Alert.alert(
        'Não foi possível criar a conta',
        getAuthErrorMessage(error)
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <AuthHeader subtitle="Cultive seu negócio com organização." />

        <Card style={styles.formCard}>
          <Text style={styles.title}>Criar conta</Text>

          <Text style={styles.description}>
            Cadastre sua floricultura para começar.
          </Text>

          <View style={styles.fields}>
            <Input
              label="Seu nome"
              placeholder="Como podemos te chamar?"
              value={name}
              onChangeText={setName}
              autoCapitalize="words"
              autoComplete="name"
              textContentType="name"
              returnKeyType="next"
            />

            <Input
              label="Nome da floricultura"
              placeholder="Ex.: Floricultura Primavera"
              value={businessName}
              onChangeText={setBusinessName}
              autoCapitalize="words"
              returnKeyType="next"
            />

            <Input
              label="E-mail"
              placeholder="voce@exemplo.com"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoComplete="email"
              textContentType="emailAddress"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="next"
            />

            <Input
              label="Senha"
              placeholder="Mínimo de 6 caracteres"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete="new-password"
              textContentType="newPassword"
              autoCapitalize="none"
              returnKeyType="done"
              onSubmitEditing={handleRegister}
            />

            <Button
              title="Criar minha conta"
              loading={loading}
              onPress={handleRegister}
            />
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>
              Já tem uma conta?
            </Text>

            <Button
              title="Voltar para login"
              variant="secondary"
              onPress={() => navigation.navigate('Login')}
              style={styles.footerButton}
            />
          </View>
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },

  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: spacing.lg,
    paddingVertical: spacing.xl,
  },

  header: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },

  logo: {
    width: 76,
    height: 76,
    borderRadius: radius.lg,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },

  logoEmoji: {
    fontSize: 36,
  },

  brand: {
    color: colors.text,
    fontSize: 28,
    fontWeight: '800',
    textAlign: 'center',
  },

  subtitle: {
    color: colors.textSecondary,
    fontSize: 15,
    marginTop: spacing.sm,
    textAlign: 'center',
  },

  formCard: {
    padding: spacing.xl,
  },

  title: {
    color: colors.text,
    fontSize: 23,
    fontWeight: '800',
  },

  description: {
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 21,
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
  },

  fields: {
    gap: spacing.sm,
  },

  resetButton: {
    alignSelf: 'flex-end',
    minHeight: 44,
    borderWidth: 0,
    paddingHorizontal: spacing.sm,
  },

  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    marginTop: spacing.xl,
    paddingTop: spacing.lg,
    alignItems: 'center',
    gap: spacing.sm,
  },

  footerText: {
    color: colors.textSecondary,
    fontSize: 14,
    textAlign: 'center',
  },

  footerButton: {
    alignSelf: 'stretch',
  },
});
