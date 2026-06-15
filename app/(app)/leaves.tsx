import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@/src/hooks/useTheme';
import { useAuth } from '@/src/contexts/AuthContext';
import apiClient from '@/src/lib/apiClient';

interface LeaveBalance {
  id: string;
  leave_type_name: string;
  leave_type_code: string;
  allocated: string;
  used: string;
  pending: string;
  remaining: string;
}

interface LeaveRequest {
  id: string;
  leave_type_name: string;
  start_date: string;
  end_date: string;
  days_requested: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
  reason: string;
}

const STATUS_COLORS: Record<string, string> = {
  PENDING: '#f59e0b',
  APPROVED: '#10b981',
  REJECTED: '#ef4444',
  CANCELLED: '#94a3b8',
};

export default function LeavesScreen() {
  const { colors, spacing, radius } = useTheme();
  const { user } = useAuth();

  const [tab, setTab] = useState<'balances' | 'requests'>('balances');
  const [balances, setBalances] = useState<LeaveBalance[]>([]);
  const [requests, setRequests] = useState<LeaveRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchData = useCallback(
    async (refresh = false) => {
      try {
        const empId = user?.employee_profile?.id;
        if (!empId) return;

        const year = new Date().getFullYear();

        const [balRes, reqRes] = await Promise.all([
          apiClient.get(`/api/v1/leaves/balances/?employee=${empId}&year=${year}&page_size=50`),
          apiClient.get(`/api/v1/leaves/requests/?page_size=50&ordering=-created_at`),
        ]);

        setBalances(balRes.data.results ?? []);
        setRequests(reqRes.data.results ?? []);
      } catch {
        // Handle silently
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [user]
  );

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const onRefresh = () => {
    setIsRefreshing(true);
    fetchData(true);
  };

  if (isLoading) {
    return (
      <SafeAreaView style={[s.root, { backgroundColor: colors.background }]} edges={['top']}>
        <View style={s.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[s.root, { backgroundColor: colors.background }]} edges={['top']}>
      {/* Header */}
      <View style={[s.header, { paddingHorizontal: spacing.lg }]}>
        <Text style={[s.title, { color: colors.textPrimary }]}>Leaves</Text>
      </View>

      {/* Tabs */}
      <View style={[s.tabs, { paddingHorizontal: spacing.lg }]}>
        {(['balances', 'requests'] as const).map(t => (
          <TouchableOpacity
            key={t}
            style={[
              s.tab,
              {
                borderBottomColor: tab === t ? colors.primary : 'transparent',
                borderBottomWidth: 2,
              },
            ]}
            onPress={() => setTab(t)}
          >
            <Text
              style={[
                s.tabText,
                {
                  color: tab === t ? colors.primary : colors.textMuted,
                  fontWeight: tab === t ? '600' : '400',
                },
              ]}
            >
              {t === 'balances' ? 'Balances' : 'Requests'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingHorizontal: spacing.lg,
          paddingBottom: 32,
          paddingTop: 16,
          gap: 10,
        }}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
      >
        {/* ── Balances ── */}
        {tab === 'balances' &&
          balances.map(b => {
            const remaining = parseFloat(b.remaining);
            const allocated = parseFloat(b.allocated) + parseFloat(b.pending);
            const pct = allocated > 0 ? (remaining / allocated) * 100 : 0;

            return (
              <View
                key={b.id}
                style={[
                  s.card,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                    borderRadius: radius.lg,
                  },
                ]}
              >
                <View style={s.balanceHeader}>
                  <Text style={[s.balanceName, { color: colors.textPrimary }]}>
                    {b.leave_type_name}
                  </Text>
                  <Text
                    style={[
                      s.balanceRemaining,
                      {
                        color: pct > 50 ? colors.success : pct > 20 ? colors.warning : colors.error,
                      },
                    ]}
                  >
                    {remaining}d left
                  </Text>
                </View>

                {/* Progress bar */}
                <View style={[s.progressBg, { backgroundColor: colors.border }]}>
                  <View
                    style={[
                      s.progressFill,
                      {
                        width: `${Math.min(pct, 100)}%`,
                        backgroundColor:
                          pct > 50 ? colors.success : pct > 20 ? colors.warning : colors.error,
                      },
                    ]}
                  />
                </View>

                <View style={s.balanceMeta}>
                  <Text style={[s.metaText, { color: colors.textMuted }]}>Used: {b.used}d</Text>
                  <Text style={[s.metaText, { color: colors.textMuted }]}>
                    Pending: {b.pending}d
                  </Text>
                  <Text style={[s.metaText, { color: colors.textMuted }]}>
                    Total: {b.allocated}d
                  </Text>
                </View>
              </View>
            );
          })}

        {tab === 'balances' && balances.length === 0 && (
          <Text style={[s.empty, { color: colors.textMuted }]}>No leave balances found.</Text>
        )}

        {/* ── Requests ── */}
        {tab === 'requests' &&
          requests.map(r => (
            <View
              key={r.id}
              style={[
                s.card,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                  borderRadius: radius.lg,
                },
              ]}
            >
              <View style={s.reqHeader}>
                <Text style={[s.reqType, { color: colors.textPrimary }]}>{r.leave_type_name}</Text>
                <View
                  style={[
                    s.statusBadge,
                    {
                      backgroundColor: STATUS_COLORS[r.status] + '20',
                    },
                  ]}
                >
                  <Text style={[s.statusText, { color: STATUS_COLORS[r.status] }]}>{r.status}</Text>
                </View>
              </View>
              <Text style={[s.reqDates, { color: colors.textSecondary }]}>
                {r.start_date} → {r.end_date} · {r.days_requested}d
              </Text>
              {r.reason ? (
                <Text style={[s.reqReason, { color: colors.textMuted }]} numberOfLines={2}>
                  {r.reason}
                </Text>
              ) : null}
            </View>
          ))}

        {tab === 'requests' && requests.length === 0 && (
          <Text style={[s.empty, { color: colors.textMuted }]}>No leave requests yet.</Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { paddingTop: 16, paddingBottom: 8 },
  title: { fontSize: 22, fontWeight: '700' },
  tabs: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e2e8f0',
    marginBottom: 4,
  },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 12 },
  tabText: { fontSize: 14 },
  card: {
    padding: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  balanceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  balanceName: { fontSize: 15, fontWeight: '600' },
  balanceRemaining: { fontSize: 15, fontWeight: '700' },
  progressBg: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressFill: { height: '100%', borderRadius: 3 },
  balanceMeta: { flexDirection: 'row', gap: 16 },
  metaText: { fontSize: 12 },
  reqHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  reqType: { fontSize: 15, fontWeight: '600' },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  statusText: { fontSize: 11, fontWeight: '600' },
  reqDates: { fontSize: 13, marginBottom: 4 },
  reqReason: { fontSize: 12, fontStyle: 'italic' },
  empty: { textAlign: 'center', paddingTop: 60, fontSize: 14 },
});
