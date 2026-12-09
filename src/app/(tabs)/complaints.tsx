import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { FilterChip } from '@/components/ui/filter-chip';
import { LifecycleStepper, type LifecycleStatus } from '@/components/ui/lifecycle-stepper';
import { SurfaceCard } from '@/components/ui/surface-card';
import { useAppTheme } from '@/context/theme-context';
import { hapticError, hapticSuccess } from '@/lib/haptics';
import { pickComplaintPhoto, uploadComplaintPhoto } from '@/lib/photo-upload';
import { supabase } from '@/lib/supabase';
import { useCurrentLocation, formatCoords } from '@/hooks/use-location';
import { useComplaints, submitComplaint, type Complaint } from '@/hooks/useSupabaseData';
import { Radius, Space, Type } from '@/theme/tokens';

// â”€â”€â”€ Helpers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

const CATEGORIES = ['Saline Intrusion', 'Water Quality', 'Infrastructure', 'Flooding'] as const;
type Category = (typeof CATEGORIES)[number];

const CATEGORY_ICON: Record<Category, keyof typeof Ionicons.glyphMap> = {
  'Saline Intrusion': 'water-outline',
  'Water Quality': 'flask-outline',
  Infrastructure: 'construct-outline',
  Flooding: 'rainy-outline',
};

type FilterTab = LifecycleStatus | 'All';
const FILTER_TABS: FilterTab[] = ['All', 'Submitted', 'Under Investigation', 'Action Taken', 'Resolved'];

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

// UUID â†’ short ticket ID, e.g. "#GR-A3B2"
function ticketId(id: string): string {
  return '#GR-' + id.replace(/-/g, '').slice(0, 4).toUpperCase();
}

// â”€â”€â”€ Grievance card â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function GrievanceCard({ complaint, index }: { complaint: Complaint; index: number }) {
  const { tokens } = useAppTheme();
  const catIcon = CATEGORY_ICON[complaint.category as Category] ?? 'document-outline';

  const statusColor =
    complaint.status === 'Submitted'
      ? tokens.statusSubmitted
      : complaint.status === 'Under Investigation'
        ? tokens.statusInvestigating
        : complaint.status === 'Action Taken'
          ? tokens.statusActionTaken
          : tokens.statusResolved;

  return (
    <Animated.View entering={FadeInDown.duration(400).delay(index * 60)}>
      <SurfaceCard style={styles.card} padding="sm">
        {/* Header row */}
        <View style={styles.cardHeader}>
          <View style={[styles.catIconBox, { backgroundColor: statusColor + '18', borderColor: statusColor + '33' }]}>
            <Ionicons name={catIcon} size={16} color={statusColor} />
          </View>

          <View style={styles.cardMeta}>
            <Text style={[styles.cardCategory, { color: tokens.textPrimary }]} numberOfLines={1}>
              {complaint.category}
            </Text>
            <View style={styles.cardSubRow}>
              <Ionicons name="location-outline" size={11} color={tokens.textMuted} />
              <Text style={[styles.cardSubText, { color: tokens.textMuted }]} numberOfLines={1}>
                {complaint.location}
              </Text>
            </View>
          </View>

          <View style={styles.cardRight}>
            <Text style={[styles.ticketId, { color: tokens.textMuted, fontVariant: ['tabular-nums'] }]}>
              {ticketId(complaint.id)}
            </Text>
            <Text style={[styles.timestamp, { color: tokens.textMuted, fontVariant: ['tabular-nums'] }]}>
              {relativeTime(complaint.created_at)}
            </Text>
          </View>
        </View>

        {/* Description */}
        <Text style={[styles.cardDesc, { color: tokens.textSecondary }]} numberOfLines={2}>
          {complaint.description}
        </Text>

        {/* 4-step lifecycle stepper */}
        <View style={styles.stepperWrap}>
          <LifecycleStepper currentStatus={complaint.status as LifecycleStatus} />
        </View>
      </SurfaceCard>
    </Animated.View>
  );
}

// â”€â”€â”€ Submission form sheet â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

type FormSheetProps = {
  visible: boolean;
  onClose: () => void;
  onSubmitted: () => void;
};

function SubmissionSheet({ visible, onClose, onSubmitted }: FormSheetProps) {
  const { tokens } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { coords, status: gpsStatus, retry: retryGps } = useCurrentLocation();

  const [category, setCategory] = useState<Category>('Saline Intrusion');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [focused, setFocused] = useState<'desc' | 'loc' | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [descError, setDescError] = useState('');
  const [photoUri, setPhotoUri] = useState<string | null>(null);

  function reset() {
    setDescription('');
    setLocation('');
    setDescError('');
    setFocused(null);
    setSubmitting(false);
    setPhotoUri(null);
  }

  async function handlePickPhoto() {
    const uri = await pickComplaintPhoto();
    if (uri) setPhotoUri(uri);
  }

  async function handleSubmit() {
    if (!description.trim()) {
      setDescError('Please describe the issue.');
      hapticError();
      return;
    }
    setDescError('');
    setSubmitting(true);
    try {
      let photoUrl: string | null = null;
      if (photoUri) {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) photoUrl = await uploadComplaintPhoto(photoUri, user.id);
      }
      await submitComplaint({
        category,
        description: description.trim(),
        location: location.trim() || (coords ? formatCoords(coords) : 'Not specified'),
        photoUrl,
      });
      hapticSuccess();
      reset();
      onSubmitted();
      onClose();
    } catch (e: unknown) {
      hapticError();
      const msg = e instanceof Error ? e.message : 'Failed to submit. Please try again.';
      Alert.alert('Submission failed', msg);
    } finally {
      setSubmitting(false);
    }
  }

  const inputBorder = (field: 'desc' | 'loc') =>
    focused === field ? tokens.borderStrong : tokens.borderDefault;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.sheetOverlay}
      >
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: tokens.bgSurface,
              borderTopColor: tokens.borderDefault,
              paddingBottom: insets.bottom + Space.xl,
            },
          ]}
        >
          {/* Handle */}
          <View style={[styles.sheetHandle, { backgroundColor: tokens.borderStrong }]} />

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.sheetScroll}
          >
          <Text style={[styles.sheetTitle, { color: tokens.textPrimary }]}>Report a Water Issue</Text>
          <Text style={[styles.sheetSubtitle, { color: tokens.textSecondary }]}>
            Your report is sent to Cherthala Panchayat water authority.
          </Text>

          {/* Category picker */}
          <Text style={[styles.fieldLabel, { color: tokens.textSecondary }]}>Category</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryScroll}
          >
            {CATEGORIES.map((cat) => (
              <FilterChip
                key={cat}
                label={cat}
                active={category === cat}
                activeColor={tokens.brandPrimary}
                onPress={() => setCategory(cat)}
              />
            ))}
          </ScrollView>

          {/* Description */}
          <Text style={[styles.fieldLabel, { color: tokens.textSecondary }]}>Description</Text>
          <TextInput
            style={[
              styles.textInput,
              styles.textArea,
              {
                backgroundColor: tokens.bgSurfaceSubtle,
                borderColor: inputBorder('desc'),
                color: tokens.textPrimary,
              },
              descError ? { borderColor: tokens.danger } : null,
            ]}
            placeholder="Describe the issue in detailâ€¦"
            placeholderTextColor={tokens.textMuted}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
            value={description}
            onChangeText={(v) => {
              setDescription(v);
              if (v.trim()) setDescError('');
            }}
            onFocus={() => setFocused('desc')}
            onBlur={() => setFocused(null)}
            accessibilityLabel="Issue description"
          />
          {descError ? (
            <Text style={[styles.fieldError, { color: tokens.danger }]}>{descError}</Text>
          ) : null}

          {/* Location */}
          <Text style={[styles.fieldLabel, { color: tokens.textSecondary }]}>Location / Ward</Text>
          <TextInput
            style={[
              styles.textInput,
              {
                backgroundColor: tokens.bgSurfaceSubtle,
                borderColor: inputBorder('loc'),
                color: tokens.textPrimary,
              },
            ]}
            placeholder="Your ward, village, or landmarkâ€¦"
            placeholderTextColor={tokens.textMuted}
            returnKeyType="done"
            value={location}
            onChangeText={setLocation}
            onFocus={() => setFocused('loc')}
            onBlur={() => setFocused(null)}
            accessibilityLabel="Location"
          />

          {/* GPS readout */}
          <View style={styles.gpsRow}>
            <Ionicons
              name={gpsStatus === 'ready' ? 'navigate' : 'navigate-outline'}
              size={13}
              color={gpsStatus === 'ready' ? tokens.brandPrimary : tokens.textMuted}
            />
            <Text
              style={[
                styles.gpsText,
                { color: tokens.textMuted, fontVariant: ['tabular-nums'] },
              ]}
              numberOfLines={1}
            >
              {gpsStatus === 'locating'
                ? 'Locating…'
                : coords
                  ? formatCoords(coords)
                  : 'GPS unavailable'}
            </Text>
            {gpsStatus !== 'ready' && (
              <Pressable onPress={retryGps} hitSlop={{ top: 8, bottom: 8 }} accessibilityRole="button" accessibilityLabel="Retry GPS location">
                <Text style={[styles.gpsRetry, { color: tokens.brandPrimary }]}>Retry</Text>
              </Pressable>
            )}
          </View>

          {/* Photo attachment */}
          <Text style={[styles.fieldLabel, { color: tokens.textSecondary }]}>Photo (optional)</Text>
          {photoUri ? (
            <View style={styles.photoPreviewWrap}>
              <Image source={{ uri: photoUri }} style={styles.photoPreview} contentFit="cover" />
              <Pressable
                style={[styles.photoRemove, { backgroundColor: tokens.bgSurface, borderColor: tokens.borderDefault }]}
                onPress={() => setPhotoUri(null)}
                accessibilityRole="button"
                accessibilityLabel="Remove photo"
              >
                <Ionicons name="close" size={14} color={tokens.textPrimary} />
              </Pressable>
            </View>
          ) : (
            <Pressable
              style={[styles.photoAttach, { borderColor: tokens.borderDefault, backgroundColor: tokens.bgSurfaceSubtle }]}
              onPress={handlePickPhoto}
              accessibilityRole="button"
              accessibilityLabel="Attach a photo of the issue"
            >
              <Ionicons name="camera-outline" size={20} color={tokens.textSecondary} />
              <Text style={[styles.photoAttachText, { color: tokens.textSecondary }]}>
                Attach a photo
              </Text>
            </Pressable>
          )}

          {/* Actions */}
          <View style={styles.sheetActions}>
            <Pressable
              style={[styles.cancelBtn, { borderColor: tokens.borderDefault }]}
              onPress={() => {
                reset();
                onClose();
              }}
              accessibilityRole="button"
              accessibilityLabel="Cancel"
            >
              <Text style={[styles.cancelBtnText, { color: tokens.textSecondary }]}>Cancel</Text>
            </Pressable>

            <Pressable
              style={[
                styles.submitBtn,
                { backgroundColor: tokens.brandPrimary },
                (submitting) && { opacity: 0.6 },
              ]}
              onPress={handleSubmit}
              disabled={submitting}
              accessibilityRole="button"
              accessibilityLabel="Submit report"
              accessibilityState={{ busy: submitting }}
            >
              <Text style={styles.submitBtnText}>{submitting ? 'Submitting…' : 'Submit Report'}</Text>
            </Pressable>
          </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// â”€â”€â”€ Main screen â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

export default function ComplaintsScreen() {
  const { tokens } = useAppTheme();
  const insets = useSafeAreaInsets();
  const [activeFilter, setActiveFilter] = useState<FilterTab>('All');
  const [showSheet, setShowSheet] = useState(false);

  const { complaints, loading, refresh } = useComplaints();

  const counts = FILTER_TABS.reduce<Record<FilterTab, number>>((acc, t) => {
    acc[t] = t === 'All' ? complaints.length : complaints.filter((c) => c.status === t).length;
    return acc;
  }, {} as Record<FilterTab, number>);

  const filtered =
    activeFilter === 'All' ? complaints : complaints.filter((c) => c.status === activeFilter);

  return (
    <View style={[styles.root, { backgroundColor: tokens.bgCanvas }]}>
      <SafeAreaView style={styles.safe} edges={['top']}>
        {/* â”€â”€ Screen header â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
        <Animated.View entering={FadeIn.duration(400)} style={styles.header}>
          <View>
            <Text style={[styles.screenTitle, { color: tokens.textPrimary }]}>Grievances</Text>
            <Text style={[styles.screenSub, { color: tokens.textSecondary }]}>
              {complaints.length} report{complaints.length !== 1 ? 's' : ''} Â· Cherthala Taluk
            </Text>
          </View>
        </Animated.View>

        {/* â”€â”€ Filter chips â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
        <Animated.View entering={FadeIn.duration(400).delay(60)}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
            decelerationRate="fast"
          >
            {FILTER_TABS.map((tab) => (
              <FilterChip
                key={tab}
                label={tab}
                active={activeFilter === tab}
                activeColor={tokens.brandPrimary}
                count={tab !== 'All' ? counts[tab] : counts['All']}
                onPress={() => setActiveFilter(tab)}
              />
            ))}
          </ScrollView>
        </Animated.View>

        {/* Divider */}
        <View style={[styles.divider, { backgroundColor: tokens.borderDefault }]} />

        {/* â”€â”€ Feed â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
        <ScrollView
          contentContainerStyle={[styles.feedContent, { paddingBottom: insets.bottom + 100 }]}
          showsVerticalScrollIndicator={false}
        >
          {loading ? (
            <View style={styles.emptyState}>
              <Text style={[styles.emptyText, { color: tokens.textMuted }]}>Loadingâ€¦</Text>
            </View>
          ) : filtered.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="document-text-outline" size={40} color={tokens.textMuted} />
              <Text style={[styles.emptyText, { color: tokens.textMuted }]}>
                {activeFilter === 'All' ? 'No grievances filed yet.' : `No ${activeFilter.toLowerCase()} grievances.`}
              </Text>
            </View>
          ) : (
            filtered.map((c, i) => <GrievanceCard key={c.id} complaint={c} index={i} />)
          )}
        </ScrollView>
      </SafeAreaView>

      {/* â”€â”€ Thumb-zone CTA â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      <View
        style={[
          styles.ctaBar,
          {
            backgroundColor: tokens.bgCanvas,
            borderTopColor: tokens.borderDefault,
            paddingBottom: insets.bottom + Space.sm,
          },
        ]}
      >
        <Pressable
          style={[styles.reportBtn, { backgroundColor: tokens.brandPrimary }]}
          onPress={() => setShowSheet(true)}
          accessibilityRole="button"
          accessibilityLabel="Report a water issue"
        >
          <Ionicons name="add" size={20} color="#FFFFFF" />
          <Text style={styles.reportBtnText}>Report Water Issue</Text>
        </Pressable>
      </View>

      {/* â”€â”€ Submission sheet â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      <SubmissionSheet
        visible={showSheet}
        onClose={() => setShowSheet(false)}
        onSubmitted={() => refresh()}
      />
    </View>
  );
}

// â”€â”€â”€ Styles â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1 },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Space.base,
    paddingTop: Space.base,
    paddingBottom: Space.sm,
  },
  screenTitle: { ...Type.screenTitle },
  screenSub: { ...Type.caption, marginTop: 2 },

  filterRow: {
    flexDirection: 'row',
    gap: Space.sm,
    paddingHorizontal: Space.base,
    paddingBottom: Space.sm,
  },

  divider: { height: 1, marginHorizontal: 0 },

  feedContent: { padding: Space.base, gap: Space.sm },

  card: { borderRadius: Radius.lg, gap: Space.sm },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  catIconBox: {
    width: 36,
    height: 36,
    borderRadius: Radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardMeta: { flex: 1, gap: 2 },
  cardCategory: { fontSize: 14, fontWeight: '600', lineHeight: 18 },
  cardSubRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  cardSubText: { fontSize: 12, lineHeight: 16 },
  cardRight: { alignItems: 'flex-end', gap: 2 },
  ticketId: { fontSize: 12, lineHeight: 16, fontWeight: '600' },
  timestamp: { fontSize: 12, lineHeight: 16 },

  cardDesc: { fontSize: 13, lineHeight: 18 },
  stepperWrap: { paddingTop: Space.xs },

  emptyState: { alignItems: 'center', paddingVertical: 48, gap: Space.sm },
  emptyText: { fontSize: 14, lineHeight: 20 },

  // CTA bar
  ctaBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: Space.base,
    paddingTop: Space.sm,
    borderTopWidth: 1,
  },
  reportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.sm,
    minHeight: 50,
    borderRadius: Radius.md,
  },
  reportBtnText: { fontSize: 15, fontWeight: '700', color: '#FFFFFF', lineHeight: 21 },

  // Sheet
  sheetOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: 1,
    paddingHorizontal: Space.base,
    paddingTop: Space.base,
    gap: Space.sm,
  },
  sheetScroll: { gap: Space.sm, paddingBottom: Space.xl },
  sheetHandle: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    marginBottom: Space.xs,
  },
  sheetTitle: { fontSize: 18, fontWeight: '700', lineHeight: 24 },
  sheetSubtitle: { fontSize: 13, lineHeight: 18, marginBottom: Space.xs },

  fieldLabel: { fontSize: 12, fontWeight: '600', lineHeight: 16, letterSpacing: 0.3 },
  fieldError: { fontSize: 12, lineHeight: 16, marginTop: -4 },

  gpsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    minHeight: 44,
    paddingHorizontal: Space.xs,
  },
  gpsText: { flex: 1, fontSize: 13, lineHeight: 18 },
  gpsRetry: { fontSize: 13, fontWeight: '600', lineHeight: 18 },

  photoAttach: {
    minHeight: 56,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: Radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.sm,
  },
  photoAttachText: { fontSize: 14, lineHeight: 20, fontWeight: '500' },
  photoPreviewWrap: { position: 'relative', alignSelf: 'stretch' },
  photoPreview: {
    height: 160,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  photoRemove: {
    position: 'absolute',
    top: Space.sm,
    right: Space.sm,
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  categoryScroll: { gap: Space.sm, paddingBottom: Space.xs },

  textInput: {
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Space.base,
    paddingVertical: Space.md,
    fontSize: 15,
    lineHeight: 22,
  },
  textArea: { minHeight: 90 },

  sheetActions: { flexDirection: 'row', gap: Space.sm, marginTop: Space.xs },
  cancelBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  cancelBtnText: { fontSize: 15, fontWeight: '600', lineHeight: 21 },
  submitBtn: {
    flex: 2,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    borderRadius: Radius.md,
  },
  submitBtnText: { fontSize: 15, fontWeight: '700', color: '#FFFFFF', lineHeight: 21 },
});
