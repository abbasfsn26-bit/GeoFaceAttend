import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/src/contexts/AuthContext';
import { useTheme } from '@/src/hooks/useTheme';

export default function LoginScreen() {
  const { login } = useAuth();
  const { colors, spacing, fontSize, radius } = useTheme();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    if (!username.trim() || !password.trim()) {
      setError('Please enter your username and password.');
      return;
    }

    setError('');
    setIsLoading(true);

    try {
      await login(username.trim(), password);
      // Navigation handled by root layout auth guard
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error
          ?.message ?? (err instanceof Error ? err.message : 'Login failed. Please try again.');
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={[s.root, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={[s.scroll, { paddingHorizontal: spacing.lg }]}
          keyboardShouldPersistTaps="handled"
        >
          {/* Back */}
          <TouchableOpacity
            style={s.back}
            onPress={() => router.back()}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Text style={[s.backText, { color: colors.primary }]}>← Back</Text>
          </TouchableOpacity>

          {/* Header */}
          <Text style={[s.title, { color: colors.textPrimary }]}>Welcome back</Text>
          <Text style={[s.subtitle, { color: colors.textSecondary }]}>Sign in to your account</Text>

          {/* Error */}
          {error ? (
            <View
              style={[
                s.errorBox,
                {
                  backgroundColor: colors.error + '15',
                  borderColor: colors.error + '40',
                  borderRadius: radius.md,
                },
              ]}
            >
              <Text style={[s.errorText, { color: colors.error }]}>{error}</Text>
            </View>
          ) : null}

          {/* Fields */}
          <View style={s.fields}>
            <View>
              <Text style={[s.label, { color: colors.textSecondary }]}>Username</Text>
              <TextInput
                style={[
                  s.input,
                  {
                    backgroundColor: colors.inputBg,
                    borderColor: colors.border,
                    color: colors.textPrimary,
                    borderRadius: radius.md,
                  },
                ]}
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
                autoCorrect={false}
                placeholder="your_username"
                placeholderTextColor={colors.textMuted}
                returnKeyType="next"
              />
            </View>

            <View>
              <Text style={[s.label, { color: colors.textSecondary }]}>Password</Text>
              <View>
                <TextInput
                  style={[
                    s.input,
                    {
                      backgroundColor: colors.inputBg,
                      borderColor: colors.border,
                      color: colors.textPrimary,
                      borderRadius: radius.md,
                    },
                  ]}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  placeholder="••••••••"
                  placeholderTextColor={colors.textMuted}
                  returnKeyType="done"
                  onSubmitEditing={handleLogin}
                />
                <TouchableOpacity style={s.eyeBtn} onPress={() => setShowPassword(v => !v)}>
                  <Text style={{ color: colors.textMuted, fontSize: 13 }}>
                    {showPassword ? 'Hide' : 'Show'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* Submit */}
          <TouchableOpacity
            style={[
              s.submitBtn,
              {
                backgroundColor: isLoading ? colors.primaryDark : colors.primary,
                borderRadius: radius.lg,
              },
            ]}
            onPress={handleLogin}
            disabled={isLoading}
            activeOpacity={0.85}
          >
            {isLoading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={s.submitText}>Sign In</Text>
            )}
          </TouchableOpacity>

          {/* Register link */}
          <TouchableOpacity
            style={s.registerLink}
            onPress={() => router.replace('/(auth)/register')}
          >
            <Text style={[s.registerText, { color: colors.textSecondary }]}>
              New employee?{' '}
              <Text style={{ color: colors.primary, fontWeight: '600' }}>Create account</Text>
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  scroll: { flexGrow: 1, paddingTop: 16, paddingBottom: 40 },
  back: { marginBottom: 32 },
  backText: { fontSize: 15, fontWeight: '500' },
  title: { fontSize: 28, fontWeight: '700', letterSpacing: -0.5, marginBottom: 6 },
  subtitle: { fontSize: 15, marginBottom: 28 },
  errorBox: {
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
  },
  errorText: { fontSize: 13, lineHeight: 18 },
  fields: { gap: 16, marginBottom: 24 },
  label: { fontSize: 13, fontWeight: '500', marginBottom: 6 },
  input: {
    height: 48,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 15,
  },
  eyeBtn: {
    position: 'absolute',
    right: 14,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
  submitBtn: {
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  submitText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  registerLink: { alignItems: 'center' },
  registerText: { fontSize: 14 },
});
