import { View, Text, StyleSheet, TouchableOpacity, Image, ScrollView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@/src/hooks/useTheme';
import { useAuth } from '@/src/contexts/AuthContext';

export default function ProfileScreen() {
  const { colors, spacing, radius } = useTheme();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: logout,
      },
    ]);
  };

  const rows = [
    { label: 'Employee ID', value: user?.employee_profile?.employee_id ?? '—' },
    { label: 'Email', value: user?.email ?? '—' },
    { label: 'Role', value: user?.role ?? '—' },
    { label: 'Company', value: user?.company?.name ?? '—' },
    { label: 'Language', value: user?.preferred_language?.toUpperCase() ?? '—' },
  ];

  return (
    <SafeAreaView style={[s.root, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        {/* Header */}
        <View
          style={[
            s.profileHeader,
            { backgroundColor: colors.primary, paddingHorizontal: spacing.lg },
          ]}
        >
          {/* Avatar */}
          <View style={[s.avatarWrap, { backgroundColor: colors.primaryLight }]}>
            {user?.employee_profile?.face_photo_url ? (
              <Image source={{ uri: user.employee_profile.face_photo_url }} style={s.avatar} />
            ) : (
              <Text style={s.avatarInitial}>{user?.first_name?.[0] ?? '?'}</Text>
            )}
          </View>
          <Text style={[s.profileName, { color: '#fff' }]}>
            {user?.first_name} {user?.last_name}
          </Text>
          <Text style={[s.profileUsername, { color: 'rgba(255,255,255,0.7)' }]}>
            @{user?.username}
          </Text>

          {/* Face encoding status */}
          <View
            style={[
              s.faceStatus,
              {
                backgroundColor: user?.employee_profile?.has_face_encoding
                  ? colors.success + '30'
                  : colors.warning + '30',
              },
            ]}
          >
            <Text
              style={{
                color: user?.employee_profile?.has_face_encoding ? colors.success : colors.warning,
                fontSize: 12,
                fontWeight: '600',
              }}
            >
              {user?.employee_profile?.has_face_encoding
                ? '✓ Face ID enrolled'
                : '⚠ Face ID not enrolled'}
            </Text>
          </View>
        </View>

        {/* Info rows */}
        <View
          style={[
            s.infoCard,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              marginHorizontal: spacing.lg,
              borderRadius: radius.lg,
            },
          ]}
        >
          {rows.map((row, i) => (
            <View
              key={row.label}
              style={[
                s.infoRow,
                {
                  borderBottomColor: colors.border,
                  borderBottomWidth: i < rows.length - 1 ? StyleSheet.hairlineWidth : 0,
                },
              ]}
            >
              <Text style={[s.infoLabel, { color: colors.textMuted }]}>{row.label}</Text>
              <Text style={[s.infoValue, { color: colors.textPrimary }]}>{row.value}</Text>
            </View>
          ))}
        </View>

        {/* Sign out */}
        <TouchableOpacity
          style={[
            s.signOutBtn,
            {
              backgroundColor: colors.error + '10',
              borderColor: colors.error + '30',
              borderRadius: radius.lg,
              marginHorizontal: spacing.lg,
            },
          ]}
          onPress={handleLogout}
        >
          <Text style={[s.signOutText, { color: colors.error }]}>Sign Out</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  profileHeader: {
    paddingTop: 32,
    paddingBottom: 28,
    alignItems: 'center',
    marginBottom: 20,
  },
  avatarWrap: {
    width: 90,
    height: 90,
    borderRadius: 45,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    overflow: 'hidden',
  },
  avatar: { width: 90, height: 90 },
  avatarInitial: {
    fontSize: 36,
    fontWeight: '700',
    color: '#00728e',
  },
  profileName: { fontSize: 20, fontWeight: '700', marginBottom: 4 },
  profileUsername: { fontSize: 14, marginBottom: 12 },
  faceStatus: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  infoCard: {
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  infoLabel: { fontSize: 13 },
  infoValue: { fontSize: 13, fontWeight: '500' },
  signOutBtn: {
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    marginTop: 8,
  },
  signOutText: { fontSize: 15, fontWeight: '600' },
});
