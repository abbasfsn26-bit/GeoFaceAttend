import { useState, useCallback, useRef } from 'react';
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
  Image,
  FlatList,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { useTheme } from '@/src/hooks/useTheme';
import apiClient from '@/src/lib/apiClient';

// Minimal employee shape from the search endpoint
interface EmployeeOption {
  id: string;
  employee_id: string;
  full_name: string;
  email: string;
}

export default function RegisterScreen() {
  const { colors, spacing, radius } = useTheme();

  // Step: 'search' | 'form' | 'photo' | 'done'
  const [step, setStep] = useState<'search' | 'form' | 'photo' | 'done'>('search');

  // Employee search
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<EmployeeOption[]>([]);
  const [searching, setSearching] = useState(false);
  const [selected, setSelected] = useState<EmployeeOption | null>(null);

  // Form fields
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [generatedUsername, setGeneratedUsername] = useState('');

  // Photo
  const [photoUri, setPhotoUri] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  // Search employees by name — hits the employees list endpoint
  const searchTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchEmployees = useCallback((text: string) => {
    setQuery(text);
    setResults([]);

    if (text.length < 2) return;

    if (searchTimeout.current) clearTimeout(searchTimeout.current);

    searchTimeout.current = setTimeout(async () => {
      setSearching(true);
      try {
        const { data } = await apiClient.get(
          `/api/v1/employees/search/?q=${encodeURIComponent(text)}`
        );
        setResults(data.results ?? []);
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 350);
  }, []);

  const selectEmployee = (emp: EmployeeOption) => {
    setSelected(emp);
    setQuery(emp.full_name);
    setResults([]);
    setStep('form');
  };

  const pickPhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      setError('Camera permission is required to take your profile photo.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: 'images',
      allowsEditing: true,
      cameraType: ImagePicker.CameraType.front,
      aspect: [1, 1],
      quality: 0.85,
    });

    if (!result.canceled && result.assets[0]) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const handleRegister = async () => {
    if (!selected) return;
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!photoUri) {
      setError('Please take your profile photo.');
      return;
    }

    setError('');
    setIsLoading(true);

    try {
      const form = new FormData();
      form.append('employee_id', selected.id);
      form.append('password', password);
      form.append('face_photo', {
        uri: photoUri,
        type: 'image/jpeg',
        name: 'face_photo.jpg',
      } as unknown as Blob);

      const response = await apiClient.post('/api/v1/auth/claim-account/', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      // Log what we actually got back
      console.log('Claim account response:', JSON.stringify(response.data));

      setGeneratedUsername(response.data.username ?? '');
      setStep('done');
    } catch (err: unknown) {
      // Log the full error
      console.error('Registration error:', JSON.stringify(err));
      console.error('Response data:', (err as any)?.response?.data);
      console.error('Response status:', (err as any)?.response?.status);

      const msg = (err as any)?.response?.data?.error?.message ?? 'Registration failed. Try again.';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  // app/(auth)/register.tsx — replace the 'done' step render

  if (step === 'done') {
    return (
      <SafeAreaView style={[s.root, { backgroundColor: colors.background }]}>
        <View style={s.doneContainer}>
          <Text style={{ fontSize: 48, marginBottom: 16 }}>✅</Text>
          <Text style={[s.doneTitle, { color: colors.textPrimary }]}>Account Created!</Text>

          {/* Show generated username prominently */}
          <View
            style={[
              s.usernameBox,
              { backgroundColor: colors.primaryLight, borderRadius: radius.lg },
            ]}
          >
            <Text style={[s.usernameLabel, { color: colors.textMuted }]}>Your username</Text>
            <Text style={[s.usernameValue, { color: colors.primary }]}>{generatedUsername}</Text>
            <Text style={[s.usernameHint, { color: colors.textMuted }]}>
              Use this to sign in. You cannot change it.
            </Text>
          </View>

          <Text style={[s.doneSub, { color: colors.textSecondary }]}>
            Sign in with your username and the password you just set.
          </Text>

          <TouchableOpacity
            style={[s.submitBtn, { backgroundColor: colors.primary, borderRadius: radius.lg }]}
            onPress={() => router.replace('/(auth)/login')}
          >
            <Text style={s.submitText}>Go to Sign In</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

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
          <TouchableOpacity style={s.back} onPress={() => router.back()}>
            <Text style={[s.backText, { color: colors.primary }]}>← Back</Text>
          </TouchableOpacity>

          <Text style={[s.title, { color: colors.textPrimary }]}>Create Account</Text>
          <Text style={[s.subtitle, { color: colors.textSecondary }]}>
            Find your name to get started
          </Text>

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

          {/* Step 1: Employee search */}
          <View>
            <Text style={[s.label, { color: colors.textSecondary }]}>Your Name</Text>
            <TextInput
              style={[
                s.input,
                {
                  backgroundColor: colors.inputBg,
                  borderColor: selected ? colors.primary : colors.border,
                  color: colors.textPrimary,
                  borderRadius: radius.md,
                },
              ]}
              value={query}
              onChangeText={searchEmployees}
              placeholder="Type your name to search…"
              placeholderTextColor={colors.textMuted}
              editable={step === 'search'}
            />
            {searching && (
              <ActivityIndicator size="small" color={colors.primary} style={{ marginTop: 8 }} />
            )}
            {results.length > 0 && (
              <View
                style={[
                  s.dropdown,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                    borderRadius: radius.md,
                  },
                ]}
              >
                {results.map(emp => (
                  <TouchableOpacity
                    key={emp.id}
                    style={[s.dropdownItem, { borderBottomColor: colors.border }]}
                    onPress={() => selectEmployee(emp)}
                  >
                    <Text style={[s.dropdownName, { color: colors.textPrimary }]}>
                      {emp.full_name}
                    </Text>
                    <Text style={[s.dropdownId, { color: colors.textMuted }]}>
                      {emp.employee_id}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>

          {/* Step 2: Form — shown after employee selected */}
          {(step === 'form' || step === 'photo') && selected && (
            <View style={s.fields}>
              {/* Auto-populated email */}
              <View>
                <Text style={[s.label, { color: colors.textSecondary }]}>Email</Text>
                <TextInput
                  style={[
                    s.input,
                    {
                      backgroundColor: colors.inputBg + '80',
                      borderColor: colors.border,
                      color: colors.textMuted,
                      borderRadius: radius.md,
                    },
                  ]}
                  value={selected.email}
                  editable={false}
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
                    secureTextEntry={!showPass}
                    placeholder="Minimum 8 characters"
                    placeholderTextColor={colors.textMuted}
                  />
                  <TouchableOpacity style={s.eyeBtn} onPress={() => setShowPass(v => !v)}>
                    <Text style={{ color: colors.textMuted, fontSize: 13 }}>
                      {showPass ? 'Hide' : 'Show'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View>
                <Text style={[s.label, { color: colors.textSecondary }]}>Confirm Password</Text>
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
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  secureTextEntry={!showPass}
                  placeholder="Repeat password"
                  placeholderTextColor={colors.textMuted}
                />
              </View>

              {/* Photo */}
              <View>
                <Text style={[s.label, { color: colors.textSecondary }]}>
                  Your Photo (used for attendance)
                </Text>
                <TouchableOpacity
                  style={[
                    s.photoBox,
                    {
                      borderColor: photoUri ? colors.primary : colors.border,
                      borderRadius: radius.lg,
                      backgroundColor: colors.inputBg,
                    },
                  ]}
                  onPress={pickPhoto}
                >
                  {photoUri ? (
                    <Image source={{ uri: photoUri }} style={s.photoPreview} />
                  ) : (
                    <View style={s.photoPlaceholder}>
                      <Text style={{ fontSize: 32 }}>📷</Text>
                      <Text style={[s.photoPlaceholderText, { color: colors.textMuted }]}>
                        Tap to take photo
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>
                {photoUri && (
                  <TouchableOpacity onPress={pickPhoto} style={s.retakeBtn}>
                    <Text style={{ color: colors.primary, fontSize: 13 }}>Retake photo</Text>
                  </TouchableOpacity>
                )}
              </View>

              <TouchableOpacity
                style={[
                  s.submitBtn,
                  {
                    backgroundColor: isLoading ? colors.primaryDark : colors.primary,
                    borderRadius: radius.lg,
                    marginTop: 8,
                  },
                ]}
                onPress={handleRegister}
                disabled={isLoading}
                activeOpacity={0.85}
              >
                {isLoading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={s.submitText}>Create Account</Text>
                )}
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  scroll: { flexGrow: 1, paddingTop: 16, paddingBottom: 60 },
  back: { marginBottom: 32 },
  backText: { fontSize: 15, fontWeight: '500' },
  title: { fontSize: 28, fontWeight: '700', letterSpacing: -0.5, marginBottom: 6 },
  subtitle: { fontSize: 15, marginBottom: 28 },
  errorBox: { padding: 12, marginBottom: 16, borderWidth: 1 },
  errorText: { fontSize: 13, lineHeight: 18 },
  fields: { gap: 16, marginTop: 20 },
  label: { fontSize: 13, fontWeight: '500', marginBottom: 6 },
  input: { height: 48, borderWidth: 1, paddingHorizontal: 14, fontSize: 15 },
  eyeBtn: {
    position: 'absolute',
    right: 14,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
  dropdown: {
    borderWidth: 1,
    marginTop: 4,
    maxHeight: 200,
    overflow: 'hidden',
  },
  dropdownItem: {
    padding: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  dropdownName: { fontSize: 15, fontWeight: '500' },
  dropdownId: { fontSize: 12, marginTop: 2 },
  photoBox: {
    height: 180,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    overflow: 'hidden',
  },
  photoPreview: { width: '100%', height: '100%' },
  photoPlaceholder: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  photoPlaceholderText: { fontSize: 13 },
  retakeBtn: { marginTop: 8, alignItems: 'center' },
  submitBtn: { height: 52, alignItems: 'center', justifyContent: 'center' },
  submitText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  doneContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  doneTitle: { fontSize: 24, fontWeight: '700', marginBottom: 12 },
  doneSub: { fontSize: 15, textAlign: 'center', lineHeight: 22, marginBottom: 32 },

  usernameBox: {
    width: '100%',
    padding: 20,
    alignItems: 'center',
    marginBottom: 20,
  },
  usernameLabel: { fontSize: 12, marginBottom: 6 },
  usernameValue: { fontSize: 28, fontWeight: '800', letterSpacing: 1 },
  usernameHint: { fontSize: 11, marginTop: 6, textAlign: 'center' },
});
