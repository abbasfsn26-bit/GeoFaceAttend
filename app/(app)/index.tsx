import { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Dimensions,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useTheme } from '@/src/hooks/useTheme';
import { useAuth } from '@/src/contexts/AuthContext';
import apiClient from '@/src/lib/apiClient';

const { width, height } = Dimensions.get('window');
const MAP_HEIGHT = height * 0.35;

// ── Types ────────────────────────────────────────────────────────────────────

interface AssignedLocation {
  id: string;
  location: {
    id: string;
    name: string;
    latitude: string;
    longitude: string;
    radius_meters: number;
  };
  is_primary: boolean;
}

interface PunchResult {
  success: boolean;
  message: string;
  punch?: {
    punch_type: string;
    punched_at: string;
    verification_status: string;
    is_late: boolean;
    face_match_score: number;
    distance_from_location: number;
  };
  employee?: {
    name: string;
  };
}

// ── Haversine distance (metres) ───────────────────────────────────────────────

function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

// ── Main component ───────────────────────────────────────────────────────────

export default function PunchScreen() {
  const { colors, spacing, radius, fontSize } = useTheme();
  const { user } = useAuth();

  // Permissions
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [locationPermission, setLocationPermission] = useState(false);

  // Location state
  const [currentLocation, setCurrentLocation] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [assignedLocations, setAssignedLocations] = useState<AssignedLocation[]>([]);
  const [nearestLocation, setNearestLocation] = useState<AssignedLocation | null>(null);
  const [distanceToNearest, setDistanceToNearest] = useState<number | null>(null);
  const [isWithinRange, setIsWithinRange] = useState(false);

  // Camera state
  const cameraRef = useRef<CameraView>(null);
  const [showCamera, setShowCamera] = useState(false);
  const [isPunching, setIsPunching] = useState(false);

  // Last punch result
  const [lastResult, setLastResult] = useState<PunchResult | null>(null);
  const [nextPunchType, setNextPunchType] = useState<'in' | 'out'>('in');

  // ── Init ──────────────────────────────────────────────────────────────────

  useEffect(() => {
    initPermissions();
    fetchAssignedLocations();
  }, []);

  useEffect(() => {
    if (!user?.employee_profile?.id) return;
    fetchNextPunchType();
  }, [user?.employee_profile?.id]);

  // Watch position live
  useEffect(() => {
    if (!locationPermission) return;

    let sub: Location.LocationSubscription;

    (async () => {
      sub = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: 5000,
          distanceInterval: 5,
        },
        loc => {
          const { latitude, longitude } = loc.coords;
          setCurrentLocation({ lat: latitude, lng: longitude });
          updateNearestLocation(latitude, longitude);
        }
      );
    })();

    return () => sub?.remove();
  }, [locationPermission, assignedLocations]);

  // ── Helpers ───────────────────────────────────────────────────────────────

  const initPermissions = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    setLocationPermission(status === 'granted');
  };

  const fetchAssignedLocations = async () => {
    try {
      const empId = user?.employee_profile?.id;
      if (!empId) return;
      const { data } = await apiClient.get(
        `/api/v1/employee-locations/?employee=${empId}&page_size=50`
      );
      setAssignedLocations(data.results ?? []);
    } catch {
      // Silently fail — no locations assigned yet
    }
  };

  const updateNearestLocation = (lat: number, lng: number) => {
    if (assignedLocations.length === 0) return;

    let nearest: AssignedLocation | null = null;
    let minDist = Infinity;

    for (const al of assignedLocations) {
      const dist = haversineDistance(
        lat,
        lng,
        parseFloat(al.location.latitude),
        parseFloat(al.location.longitude)
      );
      if (dist < minDist) {
        minDist = dist;
        nearest = al;
      }
    }

    setNearestLocation(nearest);
    setDistanceToNearest(Math.round(minDist));

    if (nearest) {
      const within = minDist <= nearest.location.radius_meters;
      setIsWithinRange(within);
    }
  };

  // ── Punch flow ────────────────────────────────────────────────────────────

  const fetchNextPunchType = async (): Promise<'in' | 'out'> => {
    try {
      const empId = user?.employee_profile?.id;
      if (!empId) {
        setNextPunchType('in');
        return 'in';
      }

      const { data } = await apiClient.get(
        `/api/v1/attendance/?employee=${empId}&page_size=1&ordering=-punched_at`
      );
      const last = data.results?.[0];
      const nextType = !last ? 'in' : last.punch_type === 'in' ? 'out' : 'in';
      setNextPunchType(nextType);
      return nextType;
    } catch {
      setNextPunchType('in');
      return 'in';
    }
  };

  const handlePunchPress = async () => {
    if (!cameraPermission?.granted) {
      await requestCameraPermission();
      return;
    }
    setShowCamera(true);
  };

  const handleCapture = async () => {
    if (!cameraRef.current || isPunching) return;

    setIsPunching(true);

    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.7,
        base64: false,
        skipProcessing: true,
      });

      if (!photo) throw new Error('Failed to capture photo');

      setShowCamera(false);

      // Submit punch
      const form = new FormData();
      form.append('selfie', {
        uri: photo.uri,
        type: 'image/jpeg',
        name: 'selfie.jpg',
      } as unknown as Blob);

      const punchType = await fetchNextPunchType();
      form.append('punch_type', punchType);
      form.append('location_id', nearestLocation?.location.id ?? '');

      if (currentLocation) {
        form.append('latitude', String(currentLocation.lat));
        form.append('longitude', String(currentLocation.lng));
      }

      const { data } = await apiClient.post<PunchResult>('/api/v1/attendance/punch/', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setLastResult(data);
      await fetchNextPunchType();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error
          ?.message ?? 'Punch failed. Try again.';
      Alert.alert('Punch Failed', msg);
    } finally {
      setIsPunching(false);
    }
  };

  // ── Camera overlay ────────────────────────────────────────────────────────

  if (showCamera) {
    return (
      <View style={StyleSheet.absoluteFill}>
        <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing="front" />
        {/* Face guide overlay */}
        <View style={s.cameraOverlay}>
          <View style={[s.faceGuide, { borderColor: colors.primary }]} />
          <Text style={[s.cameraHint, { color: '#fff' }]}>Center your face in the circle</Text>
        </View>
        {/* Controls */}
        <View style={s.cameraControls}>
          <TouchableOpacity style={s.cancelBtn} onPress={() => setShowCamera(false)}>
            <Text style={{ color: '#fff', fontSize: 15 }}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              s.captureBtn,
              { backgroundColor: colors.primary },
              isPunching && { opacity: 0.6 },
            ]}
            onPress={handleCapture}
            disabled={isPunching}
          >
            {isPunching ? <ActivityIndicator color="#fff" /> : <View style={s.captureBtnInner} />}
          </TouchableOpacity>
          <View style={{ width: 60 }} />
        </View>
      </View>
    );
  }

  // ── Main screen ───────────────────────────────────────────────────────────

  return (
    <SafeAreaView style={[s.root, { backgroundColor: colors.background }]} edges={['top']}>
      {/* ── Map placeholder (top 35%) ── */}
      {/* Replace View below with MapView once Mapbox is integrated */}
      <View style={[s.mapContainer, { backgroundColor: colors.primaryLight, height: MAP_HEIGHT }]}>
        <View style={s.mapPlaceholder}>
          <Text style={{ fontSize: 32 }}>🗺️</Text>
          <Text style={[s.mapPlaceholderText, { color: colors.primary }]}>Map loads here</Text>
          {currentLocation && (
            <Text style={{ color: colors.primaryDark, fontSize: 12, marginTop: 4 }}>
              {currentLocation.lat.toFixed(5)}, {currentLocation.lng.toFixed(5)}
            </Text>
          )}
        </View>

        {/* Location status pill */}
        {nearestLocation && (
          <View
            style={[
              s.locationPill,
              {
                backgroundColor: isWithinRange ? colors.success + 'ee' : colors.error + 'ee',
              },
            ]}
          >
            <Text style={s.locationPillText}>
              {isWithinRange
                ? `✓ Within ${nearestLocation.location.name}`
                : `${distanceToNearest}m from ${nearestLocation.location.name}`}
            </Text>
          </View>
        )}
      </View>

      {/* ── Bottom content ── */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[s.content, { paddingHorizontal: spacing.lg }]}
      >
        {/* Greeting */}
        <View style={s.greeting}>
          <Text style={[s.greetingName, { color: colors.textPrimary }]}>
            {user?.first_name ?? 'Employee'}
          </Text>
          <Text style={[s.greetingTime, { color: colors.textSecondary }]}>
            {new Date().toLocaleTimeString('en-GB', {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </Text>
        </View>

        {/* Last punch result */}
        {lastResult && (
          <View
            style={[
              s.resultCard,
              {
                backgroundColor: lastResult.success ? colors.success + '15' : colors.error + '15',
                borderColor: lastResult.success ? colors.success + '40' : colors.error + '40',
                borderRadius: radius.lg,
              },
            ]}
          >
            <Text
              style={[
                s.resultTitle,
                {
                  color: lastResult.success ? colors.success : colors.error,
                },
              ]}
            >
              {lastResult.success ? '✓ Punch Recorded' : '✗ Punch Failed'}
            </Text>
            <Text style={[s.resultMsg, { color: colors.textSecondary }]}>{lastResult.message}</Text>
            {lastResult.punch && (
              <View style={s.resultMeta}>
                <Text style={[s.resultMetaText, { color: colors.textMuted }]}>
                  Face match: {(lastResult.punch.face_match_score * 100).toFixed(0)}%
                </Text>
                {lastResult.punch.is_late && (
                  <Text style={[s.resultMetaText, { color: colors.warning }]}>⚠ Marked late</Text>
                )}
              </View>
            )}
          </View>
        )}

        {/* Location warning */}
        {!locationPermission && (
          <View
            style={[
              s.warningCard,
              {
                backgroundColor: colors.warning + '15',
                borderColor: colors.warning + '40',
                borderRadius: radius.md,
              },
            ]}
          >
            <Text style={[s.warningText, { color: colors.warning }]}>
              Location permission required for geofence verification.
            </Text>
            <TouchableOpacity onPress={initPermissions}>
              <Text style={[s.warningAction, { color: colors.warning }]}>Grant Permission →</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Punch button */}
        <View style={s.punchArea}>
          {assignedLocations.length > 0 && !isWithinRange ? (
            // Outside geofence — show disabled state with distance
            <View style={s.punchDisabledWrap}>
              <View style={[s.punchBtn, s.punchBtnDisabled, { borderColor: colors.border }]}>
                <Text style={[s.punchBtnLabel, { color: colors.textMuted }]}>Outside Range</Text>
                <Text style={[s.punchBtnSub, { color: colors.textMuted }]}>
                  {distanceToNearest != null ? `${distanceToNearest}m away` : 'Locating…'}
                </Text>
              </View>
              <Text style={[s.punchDisabledHint, { color: colors.textMuted }]}>
                Move within your assigned location to punch
              </Text>
            </View>
          ) : (
            // Within range or no location constraint — show active button
            <TouchableOpacity
              style={[s.punchBtn, { backgroundColor: colors.primary }]}
              onPress={handlePunchPress}
              activeOpacity={0.85}
              disabled={!locationPermission && assignedLocations.length > 0}
            >
              <Text style={[s.punchBtnLabel, { color: '#fff' }]}>Punch In / Out</Text>
              <Text style={[s.punchBtnSub, { color: 'rgba(255,255,255,0.7)' }]}>
                Tap to verify with face ID
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ── Styles ───────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  root: { flex: 1 },

  // Map
  mapContainer: {
    width: '100%',
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  mapPlaceholder: { alignItems: 'center' },
  mapPlaceholderText: { fontSize: 14, marginTop: 8, fontWeight: '500' },
  locationPill: {
    position: 'absolute',
    bottom: 12,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
  },
  locationPillText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },

  // Content
  content: { paddingTop: 20, paddingBottom: 40 },
  greeting: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  greetingName: { fontSize: 20, fontWeight: '700' },
  greetingTime: { fontSize: 15, fontWeight: '500' },

  // Result card
  resultCard: {
    padding: 14,
    borderWidth: 1,
    marginBottom: 16,
  },
  resultTitle: { fontSize: 15, fontWeight: '700', marginBottom: 4 },
  resultMsg: { fontSize: 13, lineHeight: 18 },
  resultMeta: { flexDirection: 'row', gap: 12, marginTop: 8 },
  resultMetaText: { fontSize: 12 },

  // Warning
  warningCard: { padding: 12, borderWidth: 1, marginBottom: 16 },
  warningText: { fontSize: 13, marginBottom: 6 },
  warningAction: { fontSize: 13, fontWeight: '600' },

  // Punch button
  punchArea: { alignItems: 'center', marginTop: 12 },
  punchBtn: {
    width: 180,
    height: 180,
    borderRadius: 90,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
  },
  punchBtnDisabled: {
    borderWidth: 2,
    backgroundColor: 'transparent',
  },
  punchBtnLabel: { fontSize: 16, fontWeight: '700' },
  punchBtnSub: { fontSize: 12, marginTop: 4 },
  punchDisabledWrap: { alignItems: 'center', gap: 12 },
  punchDisabledHint: { fontSize: 12, textAlign: 'center' },

  // Camera
  cameraOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  faceGuide: {
    width: 220,
    height: 280,
    borderRadius: 140,
    borderWidth: 2,
    borderStyle: 'dashed',
  },
  cameraHint: {
    marginTop: 20,
    fontSize: 14,
    fontWeight: '500',
  },
  cameraControls: {
    position: 'absolute',
    bottom: 60,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 40,
  },
  cancelBtn: { width: 60, alignItems: 'center' },
  captureBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  captureBtnInner: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#fff',
  },
});
