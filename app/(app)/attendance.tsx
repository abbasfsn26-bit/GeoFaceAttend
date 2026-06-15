import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@/src/hooks/useTheme';
import { useAuth } from '@/src/contexts/AuthContext';
import apiClient from '@/src/lib/apiClient';

interface AttendanceLog {
  id: string;
  punch_type: 'in' | 'out';
  punched_at: string;
  verification_status: string;
  is_late: boolean;
  is_early_leave: boolean;
  total_hours: string | null;
  location: { name: string } | null;
  session_id: string;
}

interface Session {
  session_id: string;
  date: string;
  punch_in: AttendanceLog | null;
  punch_out: AttendanceLog | null;
  total_hours: string | null;
  location_name: string | null;
  has_issues: boolean;
}

function pairLogs(logs: AttendanceLog[]): Session[] {
  const map = new Map<string, Session>();

  for (const log of logs) {
    const key = log.session_id || log.id;
    if (!map.has(key)) {
      map.set(key, {
        session_id: key,
        date: log.punched_at.split('T')[0],
        punch_in: null,
        punch_out: null,
        total_hours: null,
        location_name: log.location?.name ?? null,
        has_issues: false,
      });
    }
    const s = map.get(key)!;
    if (log.punch_type === 'in') s.punch_in = log;
    else {
      s.punch_out = log;
      s.total_hours = log.total_hours;
    }
    if (
      log.verification_status === 'face_failed' ||
      log.verification_status === 'location_failed' ||
      log.is_late ||
      log.is_early_leave
    ) {
      s.has_issues = true;
    }
  }

  return Array.from(map.values()).sort((a, b) => b.date.localeCompare(a.date));
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
  });
}

export default function AttendanceScreen() {
  const { colors, spacing, radius } = useTheme();
  const { user } = useAuth();

  const [sessions, setSessions] = useState<Session[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  const fetchLogs = useCallback(
    async (p: number, refresh = false) => {
      try {
        const empId = user?.employee_profile?.id;
        if (!empId) return;

        const { data } = await apiClient.get(
          `/api/v1/attendance/?employee=${empId}&page=${p}&page_size=50&ordering=-punched_at`
        );

        const paired = pairLogs(data.results ?? []);
        setSessions(prev => (refresh || p === 1 ? paired : [...prev, ...paired]));
        setHasMore(!!data.next);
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
    fetchLogs(1);
  }, [fetchLogs]);

  const onRefresh = () => {
    setIsRefreshing(true);
    setPage(1);
    fetchLogs(1, true);
  };

  const onEndReached = () => {
    if (!hasMore || isLoading) return;
    const next = page + 1;
    setPage(next);
    fetchLogs(next);
  };

  const renderSession = ({ item }: { item: Session }) => (
    <View
      style={[
        s.sessionCard,
        {
          backgroundColor: item.has_issues ? colors.error + '10' : colors.card,
          borderColor: item.has_issues ? colors.error + '30' : colors.border,
          borderRadius: radius.lg,
        },
      ]}
    >
      {/* Date + location */}
      <View style={s.sessionHeader}>
        <Text style={[s.sessionDate, { color: colors.textPrimary }]}>{formatDate(item.date)}</Text>
        {item.location_name && (
          <Text style={[s.sessionLocation, { color: colors.textMuted }]}>
            📍 {item.location_name}
          </Text>
        )}
      </View>

      {/* Times */}
      <View style={s.timesRow}>
        <View style={s.timeBlock}>
          <Text style={[s.timeLabel, { color: colors.textMuted }]}>IN</Text>
          <Text style={[s.timeValue, { color: colors.success }]}>
            {item.punch_in ? formatTime(item.punch_in.punched_at) : '—'}
          </Text>
          {item.punch_in?.is_late && <Text style={[s.flag, { color: colors.warning }]}>Late</Text>}
        </View>

        <View style={s.timeDivider}>
          <Text style={{ color: colors.border, fontSize: 20 }}>→</Text>
        </View>

        <View style={s.timeBlock}>
          <Text style={[s.timeLabel, { color: colors.textMuted }]}>OUT</Text>
          <Text style={[s.timeValue, { color: colors.error }]}>
            {item.punch_out ? formatTime(item.punch_out.punched_at) : '—'}
          </Text>
          {item.punch_out?.is_early_leave && (
            <Text style={[s.flag, { color: colors.warning }]}>Early</Text>
          )}
        </View>

        {/* Hours */}
        <View style={[s.hoursBlock]}>
          <Text style={[s.hoursValue, { color: colors.textPrimary }]}>
            {item.total_hours
              ? `${parseFloat(item.total_hours).toFixed(1)}h`
              : item.punch_in && !item.punch_out
                ? 'Active'
                : '—'}
          </Text>
          <Text style={[s.hoursLabel, { color: colors.textMuted }]}>total</Text>
        </View>
      </View>

      {/* Verification issues */}
      {item.punch_in?.verification_status === 'face_failed' && (
        <Text style={[s.issueText, { color: colors.error }]}>
          ⚠ Face verification failed on punch in
        </Text>
      )}
      {item.punch_in?.verification_status === 'location_failed' && (
        <Text style={[s.issueText, { color: colors.error }]}>⚠ Outside geofence on punch in</Text>
      )}
    </View>
  );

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
      <View style={[s.header, { paddingHorizontal: spacing.lg }]}>
        <Text style={[s.title, { color: colors.textPrimary }]}>Attendance</Text>
        <Text style={[s.subtitle, { color: colors.textMuted }]}>{sessions.length} sessions</Text>
      </View>

      <FlatList
        data={sessions}
        keyExtractor={item => item.session_id}
        renderItem={renderSession}
        contentContainerStyle={{
          paddingHorizontal: spacing.lg,
          paddingBottom: 32,
          gap: 10,
        }}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
        onEndReached={onEndReached}
        onEndReachedThreshold={0.3}
        ListEmptyComponent={
          <View style={s.empty}>
            <Text style={[s.emptyText, { color: colors.textMuted }]}>
              No attendance records yet.
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { paddingTop: 16, paddingBottom: 12 },
  title: { fontSize: 22, fontWeight: '700' },
  subtitle: { fontSize: 13, marginTop: 2 },
  sessionCard: {
    padding: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  sessionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sessionDate: { fontSize: 14, fontWeight: '600' },
  sessionLocation: { fontSize: 12 },
  timesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  timeBlock: { flex: 1, alignItems: 'center' },
  timeLabel: { fontSize: 10, fontWeight: '600', marginBottom: 2 },
  timeValue: { fontSize: 18, fontWeight: '700' },
  flag: { fontSize: 10, marginTop: 2 },
  timeDivider: { paddingHorizontal: 4 },
  hoursBlock: {
    alignItems: 'center',
    minWidth: 48,
  },
  hoursValue: { fontSize: 18, fontWeight: '700' },
  hoursLabel: { fontSize: 10 },
  issueText: { fontSize: 12, marginTop: 8 },
  empty: { paddingTop: 60, alignItems: 'center' },
  emptyText: { fontSize: 14 },
});
