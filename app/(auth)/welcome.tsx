import { View, Text, StyleSheet, TouchableOpacity, Image, Dimensions } from 'react-native';
import { router } from 'expo-router';
import { useTheme } from '@/src/hooks/useTheme';
import { SafeAreaView } from 'react-native-safe-area-context';

const { height } = Dimensions.get('window');

export default function WelcomeScreen() {
  const { colors, spacing, fontSize, radius } = useTheme();

  return (
    <SafeAreaView style={[s.root, { backgroundColor: colors.background }]}>
      {/* Logo area — top half */}
      <View style={s.logoArea}>
        <View style={[s.logoContainer, { backgroundColor: colors.primaryLight }]}>
          <Image source={require('@/assets/logo.png')} style={s.logo} resizeMode="contain" />
        </View>
        <Text style={[s.appName, { color: colors.primary }]}>GeoFaceAttend</Text>
        <Text style={[s.tagline, { color: colors.textSecondary }]}>
          Smart attendance for modern teams
        </Text>
      </View>

      {/* Actions — bottom */}
      <View style={[s.actions, { paddingHorizontal: spacing.lg }]}>
        <TouchableOpacity
          style={[
            s.btn,
            s.btnPrimary,
            { backgroundColor: colors.primary, borderRadius: radius.lg },
          ]}
          onPress={() => router.push('/(auth)/login')}
          activeOpacity={0.85}
        >
          <Text style={[s.btnText, { color: colors.white }]}>Sign In</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            s.btn,
            s.btnOutline,
            {
              borderColor: colors.primary,
              borderRadius: radius.lg,
              marginTop: spacing.sm,
            },
          ]}
          onPress={() => router.push('/(auth)/register')}
          activeOpacity={0.85}
        >
          <Text style={[s.btnText, { color: colors.primary }]}>Create Account</Text>
        </TouchableOpacity>

        <Text style={[s.hint, { color: colors.textMuted }]}>
          First time? Your company admin must add you first.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  logoArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 40,
  },
  logoContainer: {
    width: 120,
    height: 120,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  logo: { width: 90, height: 90 },
  appName: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  tagline: {
    fontSize: 15,
    textAlign: 'center',
    paddingHorizontal: 40,
  },
  actions: {
    paddingBottom: 40,
  },
  btn: {
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnPrimary: {},
  btnOutline: {
    borderWidth: 1.5,
    backgroundColor: 'transparent',
  },
  btnText: {
    fontSize: 16,
    fontWeight: '600',
  },
  hint: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 20,
    lineHeight: 18,
  },
});
