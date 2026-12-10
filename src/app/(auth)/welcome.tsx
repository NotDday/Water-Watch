import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
} from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, {
  Circle,
  Line,
  Path,
  Rect,
} from "react-native-svg";

import { GlassCard } from "@/components/ui/glass-card";
import { GradientBackground } from "@/components/ui/gradient-background";
import { type AppPalette } from "@/constants/theme";
import { useAppTheme } from "@/context/theme-context";

// Colors drawn from the app's token palette (theme/tokens.ts), not a
// one-off AI palette: teal anchor plus severity hues for the risk scale.
const RISK_COLORS = {
  low: "#0F7657",
  moderate: "#92590A",
  high: "#B91C1C",
  brand: "#0B4F6C",
} as const;

const RADIUS = 16; // rounded-2xl: every card and button shares it
const WIDE_BREAKPOINT = 900;
const MAX_CONTENT_WIDTH = 1120;
const BUTTON_HEIGHT = 52;
const PIN_SIZE = 20;
const TRACK_WRAP_HEIGHT = 28;

// The welcome screen shows before login, and the database only lets signed-in
// users read data, so this screen describes the app instead of quoting live numbers.
const FEATURES = [
  {
    icon: "pulse-outline" as const,
    color: RISK_COLORS.brand,
    title: "Station readings",
    body: "Salinity and water quality from monitoring stations around Cherthala.",
  },
  {
    icon: "trending-up-outline" as const,
    color: RISK_COLORS.moderate,
    title: "Risk forecasts",
    body: "See which areas are likely to turn saline before it affects you.",
  },
  {
    icon: "megaphone-outline" as const,
    color: RISK_COLORS.high,
    title: "Report a problem",
    body: "Tell the authorities about salty or discoloured water in your area.",
  },
];

type Styles = ReturnType<typeof getStyles>;

// ---------------------------------------------------------------------------
// Pulsing dot, used for the risk pin and the map's station pins
// ---------------------------------------------------------------------------
function PulseDot({ color, size, delay = 0 }: { color: string; size: number; delay?: number }) {
  const reduceMotion = useReducedMotion();
  const pulse = useSharedValue(0);

  React.useEffect(() => {
    if (reduceMotion) {
      pulse.value = 0;
      return;
    }
    pulse.value = withDelay(
      delay,
      withRepeat(withTiming(1, { duration: 1800, easing: Easing.out(Easing.quad) }), -1, false)
    );
    return () => cancelAnimation(pulse);
  }, [delay, pulse, reduceMotion]);

  const ringStyle = useAnimatedStyle(() => ({
    opacity: 0.45 * (1 - pulse.value),
    transform: [{ scale: 1 + 1.6 * pulse.value }],
  }));

  const round = { width: size, height: size, borderRadius: size / 2 };

  return (
    <View style={round}>
      <Animated.View style={[round, { position: "absolute", backgroundColor: color }, ringStyle]} />
      <View style={[round, { backgroundColor: color, borderWidth: 2, borderColor: "#fff" }]} />
    </View>
  );
}

// ---------------------------------------------------------------------------
// Risk scale: segmented solid track, marker anchored at "Moderate"
// ---------------------------------------------------------------------------
function RiskScale({ styles }: { styles: Styles }) {
  const [barWidth, setBarWidth] = React.useState(0);
  const onLayout = (e: LayoutChangeEvent) => setBarWidth(e.nativeEvent.layout.width);

  return (
    <View
      accessible
      accessibilityLabel="Every station is shown with a risk level: low, moderate or high."
    >
      <View style={styles.scaleTrackWrap} onLayout={onLayout}>
        <View style={[styles.scaleTrack, { backgroundColor: RISK_COLORS.low }]} />
        <View style={[styles.scaleTrack, { backgroundColor: RISK_COLORS.moderate }]} />
        <View style={[styles.scaleTrack, { backgroundColor: RISK_COLORS.high }]} />
        <View
          style={[
            styles.scalePin,
            { left: barWidth / 2 - PIN_SIZE / 2, opacity: barWidth ? 1 : 0 },
          ]}
        >
          <View style={styles.pinDot} />
        </View>
      </View>
      {/* Three equal cells so "Moderate" sits directly under the pin */}
      <View style={styles.scaleLabels}>
        <Text style={[styles.scaleLabel, styles.alignStart]}>Low</Text>
        <Text style={[styles.scaleLabel, styles.scaleLabelActive, styles.alignCenter]}>Moderate</Text>
        <Text style={[styles.scaleLabel, styles.alignEnd]}>High</Text>
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Dashboard preview: stylised coastal map, quality gauge, salinity trend
// ---------------------------------------------------------------------------
const MAP_PINS = [
  { left: "24%", top: "52%", color: RISK_COLORS.low, delay: 0 },
  { left: "56%", top: "66%", color: RISK_COLORS.low, delay: 600 },
  { left: "78%", top: "40%", color: RISK_COLORS.moderate, delay: 1200 },
] as const;

function StationMap({ styles }: { styles: Styles }) {
  const gridX = [40, 80, 120, 160, 200, 240, 280];
  const gridY = [36, 72, 108, 144];

  return (
    <View style={styles.map}>
      <Svg width="100%" height="100%" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice">
        <Rect width="320" height="180" fill={RISK_COLORS.brand} fillOpacity={0.08} />
        {gridX.map((x) => (
          <Line key={`gx${x}`} x1={x} y1={0} x2={x} y2={180} stroke="#94A3B8" strokeOpacity={0.18} />
        ))}
        {gridY.map((y) => (
          <Line key={`gy${y}`} x1={0} y1={y} x2={320} y2={y} stroke="#94A3B8" strokeOpacity={0.18} />
        ))}
        {/* Coastline and land */}
        <Path
          d="M0,0 L320,0 L320,38 C285,52 255,36 215,56 C175,76 145,58 105,82 C65,106 32,94 0,120 Z"
          fill={RISK_COLORS.low}
          fillOpacity={0.18}
        />
        {/* Backwater channels */}
        <Path
          d="M40,0 C48,30 36,52 58,78 C70,92 64,108 80,124"
          stroke={RISK_COLORS.brand}
          strokeOpacity={0.55}
          strokeWidth={5}
          strokeLinecap="round"
          fill="none"
        />
        <Path
          d="M170,0 C176,26 164,44 186,64 C200,78 196,96 214,112"
          stroke={RISK_COLORS.brand}
          strokeOpacity={0.45}
          strokeWidth={4}
          strokeLinecap="round"
          fill="none"
        />
        <Path
          d="M0,150 C60,134 110,160 170,146 C230,132 280,156 320,140"
          stroke="#fff"
          strokeOpacity={0.35}
          strokeWidth={2}
          fill="none"
        />
      </Svg>

      {MAP_PINS.map((pin) => (
        <View
          key={`${pin.left}-${pin.top}`}
          style={[
            styles.mapPin,
            { left: pin.left, top: pin.top, transform: [{ translateX: -7 }, { translateY: -7 }] },
          ]}
        >
          <View style={[styles.pinDot, { backgroundColor: pin.color }]} />
        </View>
      ))}

      <View style={styles.mapLegend}>
        <View style={[styles.legendDot, { backgroundColor: RISK_COLORS.low }]} />
        <Text style={styles.legendText}>Safe</Text>
        <View style={[styles.legendDot, { backgroundColor: RISK_COLORS.moderate }]} />
        <Text style={styles.legendText}>Moderate</Text>
      </View>
    </View>
  );
}

function QualityGauge({ styles }: { styles: Styles }) {
  const size = 84;
  const stroke = 8;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const score = 87;

  return (
    <View style={styles.gaugeWrap}>
      {/* Rotate the whole SVG so the arc starts at 12 o'clock (works on native and web) */}
      <Svg width={size} height={size} style={{ transform: [{ rotate: "-90deg" }] }}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="#94A3B8"
          strokeOpacity={0.25}
          strokeWidth={stroke}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={RISK_COLORS.low}
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={circumference * (1 - score / 100)}
        />
      </Svg>
      <Text style={styles.gaugeScore}>{score}</Text>
    </View>
  );
}

function TrendChart() {
  return (
    <View style={{ aspectRatio: 200 / 60, width: "100%" }}>
      <Svg width="100%" height="100%" viewBox="0 0 200 60">
        <Path
          d="M0,42 C20,40 30,30 50,32 C70,34 80,20 100,22 C120,24 135,38 155,30 C170,24 185,14 200,12 L200,60 L0,60 Z"
          fill={RISK_COLORS.brand}
          fillOpacity={0.12}
        />
        <Path
          d="M0,42 C20,40 30,30 50,32 C70,34 80,20 100,22 C120,24 135,38 155,30 C170,24 185,14 200,12"
          stroke={RISK_COLORS.brand}
          strokeWidth={2}
          strokeLinecap="round"
          fill="none"
        />
      </Svg>
    </View>
  );
}

function DashboardPreview({ styles }: { styles: Styles }) {
  return (
    <GlassCard highlight style={styles.previewCard}>
      <View style={styles.previewHeader}>
        <Text style={styles.cardTitle}>Dashboard preview</Text>
        <View style={styles.samplePill}>
          <Text style={styles.samplePillText}>Sample data</Text>
        </View>
      </View>

      <StationMap styles={styles} />

      <View style={styles.previewRow}>
        <GlassCard style={styles.miniCard}>
          <Text style={styles.miniTitle}>Water quality</Text>
          <QualityGauge styles={styles} />
          <View style={styles.statusRow}>
            <View style={[styles.legendDot, { backgroundColor: RISK_COLORS.low }]} />
            <Text style={styles.statusText}>Good</Text>
          </View>
        </GlassCard>

        <GlassCard style={styles.miniCard}>
          <Text style={styles.miniTitle}>Salinity trend</Text>
          <View style={styles.trendWrap}>
            <TrendChart />
          </View>
          <View style={styles.statusRow}>
            <View style={[styles.legendDot, { backgroundColor: RISK_COLORS.moderate }]} />
            <Text style={styles.statusText}>Rising slowly</Text>
          </View>
        </GlassCard>
      </View>
    </GlassCard>
  );
}

// ---------------------------------------------------------------------------
// Screen
// ---------------------------------------------------------------------------
export default function WelcomeScreen() {
  const router = useRouter();
  const { palette } = useAppTheme();
  const { width } = useWindowDimensions();

  const wide = width >= WIDE_BREAKPOINT;
  // 390pt is the phone baseline; clamp so small phones don't cramp.
  const scale = wide ? 1 : Math.min(Math.max(width / 390, 0.86), 1.12);
  const styles = React.useMemo(() => getStyles(palette, scale, wide), [palette, scale, wide]);

  return (
    <GradientBackground>
      {/* Quiet estuary line-work in the top-right corner */}
      <Svg
        style={styles.waveBg}
        viewBox="0 0 400 300"
        preserveAspectRatio="xMaxYMin slice"
        pointerEvents="none"
      >
        <Path
          d="M400,0 L400,230 C340,250 300,170 240,158 C180,146 150,74 100,42 C80,29 60,13 40,0 Z"
          fill={RISK_COLORS.brand}
          fillOpacity={0.05}
        />
        <Path
          d="M400,0 L400,150 C350,172 310,112 260,102 C210,94 180,42 150,0 Z"
          fill={RISK_COLORS.brand}
          fillOpacity={0.03}
        />
      </Svg>

      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          <View style={styles.column}>
            {/* Header */}
            <Animated.View entering={FadeIn.duration(500)} style={styles.header}>
              <View style={styles.brandRow}>
                <View style={styles.logoMark}>
                  <Ionicons name="water" size={Math.round(20 * scale)} color="#fff" />
                </View>
                <Text style={styles.brandName} numberOfLines={1}>
                  Cherthala Water Watch
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Sign in to an existing account"
                onPress={() => router.push("/login")}
                style={({ pressed }) => [styles.signInPill, pressed && styles.pressed]}
              >
                <Text style={styles.signInText}>Sign in</Text>
              </Pressable>
            </Animated.View>

            <View style={styles.hero}>
              {/* Left: value proposition, risk scale, actions */}
              <Animated.View entering={FadeIn.duration(600).delay(100)} style={styles.heroLeft}>
                <Text style={styles.headline} accessibilityRole="header">
                  Know what is in your water before it reaches you
                </Text>
                <Text style={styles.subhead}>
                  Saline intrusion monitoring for the people of Cherthala, with readings, forecasts
                  and a way to report problems.
                </Text>

                <GlassCard highlight style={styles.scaleCard}>
                  <Text style={styles.cardTitle}>Every station gets a risk level</Text>
                  <RiskScale styles={styles} />
                </GlassCard>

                <View style={styles.ctaRow}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Create account"
                    onPress={() => router.push("/register")}
                    style={({ pressed }) => [styles.ctaPrimaryWrap, pressed && styles.pressed]}
                  >
                    <View style={styles.ctaPrimary}>
                      <Text style={styles.ctaPrimaryText}>Create account</Text>
                    </View>
                  </Pressable>

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Log in to an existing account"
                    onPress={() => router.push("/login")}
                    style={({ pressed }) => [styles.ctaSecondary, pressed && styles.pressed]}
                  >
                    <Text style={styles.ctaSecondaryText}>Log in</Text>
                  </Pressable>
                </View>
              </Animated.View>

              {/* Right: dashboard preview */}
              <Animated.View
                entering={FadeInDown.duration(500).delay(300)}
                style={styles.heroRight}
              >
                <DashboardPreview styles={styles} />
              </Animated.View>
            </View>

            {/* Feature cards */}
            <Animated.View entering={FadeInDown.duration(500).delay(450)} style={styles.features}>
              {FEATURES.map((item) => (
                <GlassCard key={item.title} style={styles.featureCard}>
                  <View style={[styles.featureIcon, { backgroundColor: item.color + "22" }]}>
                    <Ionicons name={item.icon} size={Math.round(20 * scale)} color={item.color} />
                  </View>
                  <View style={styles.featureText}>
                    <Text style={styles.featureTitle}>{item.title}</Text>
                    <Text style={styles.featureBody}>{item.body}</Text>
                  </View>
                </GlassCard>
              ))}
            </Animated.View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </GradientBackground>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------
const getStyles = (themePalette: AppPalette, scale = 1, wide = false) => {
  // Round scaled values so edges land on whole pixels.
  const s = (n: number) => Math.round(n * scale);
  const cardPadding = s(18);

  return StyleSheet.create({
    safeArea: { flex: 1 },
    waveBg: { position: "absolute", top: 0, right: 0, width: wide ? "70%" : "100%", height: s(300) },

    scrollContent: { flexGrow: 1, alignItems: "center" },
    column: {
      width: "100%",
      maxWidth: MAX_CONTENT_WIDTH,
      paddingHorizontal: wide ? 32 : 20,
      paddingTop: s(14),
      paddingBottom: s(32),
      gap: wide ? 40 : s(24),
    },

    // Header
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 12,
    },
    brandRow: { flexDirection: "row", alignItems: "center", gap: s(10), flexShrink: 1 },
    logoMark: {
      width: s(38),
      height: s(38),
      borderRadius: s(12),
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: RISK_COLORS.brand,
    },
    brandName: {
      flexShrink: 1,
      fontSize: s(16),
      fontWeight: "700",
      color: themePalette.textPrimary,
      letterSpacing: -0.3,
    },
    signInPill: {
      height: 36,
      paddingHorizontal: 18,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: themePalette.glassBorder,
      alignItems: "center",
      justifyContent: "center",
    },
    signInText: { fontSize: 13, fontWeight: "600", color: themePalette.textPrimary },

    // Hero
    hero: {
      flexDirection: wide ? "row" : "column",
      alignItems: wide ? "center" : "stretch",
      gap: wide ? 40 : s(24),
    },
    heroLeft: { flex: wide ? 1 : undefined, gap: s(16) },
    heroRight: { flex: wide ? 1.1 : undefined },

    headline: {
      fontSize: wide ? 46 : s(32),
      lineHeight: wide ? 53 : s(37),
      fontWeight: "800",
      color: themePalette.textPrimary,
      letterSpacing: -1,
    },
    subhead: {
      fontSize: wide ? 17 : s(15),
      lineHeight: wide ? 26 : s(23),
      color: themePalette.textSecondary,
      maxWidth: 520,
    },

    cardTitle: { fontSize: s(14), fontWeight: "700", color: themePalette.textPrimary },

    // Risk scale
    scaleCard: {
      padding: cardPadding,
      gap: s(14),
      borderRadius: RADIUS,
      overflow: "visible",
    },
    scaleTrackWrap: { height: TRACK_WRAP_HEIGHT, justifyContent: "center", flexDirection: "row", gap: 2 },
    scaleTrack: { flex: 1, height: 10, borderRadius: 5 },
    scalePin: {
      position: "absolute",
      top: (TRACK_WRAP_HEIGHT - PIN_SIZE) / 2,
    },
    pinDot: {
      width: PIN_SIZE,
      height: PIN_SIZE,
      borderRadius: PIN_SIZE / 2,
      backgroundColor: RISK_COLORS.moderate,
      borderWidth: 2,
      borderColor: "#fff",
    },
    scaleLabels: { flexDirection: "row", marginTop: 4 },
    scaleLabel: { flex: 1, fontSize: s(12), color: themePalette.textSecondary },
    scaleLabelActive: { color: themePalette.textPrimary, fontWeight: "700" },
    alignStart: { textAlign: "left" },
    alignCenter: { textAlign: "center" },
    alignEnd: { textAlign: "right" },

    // Buttons: same height, radius and baseline so they line up exactly
    ctaRow: { flexDirection: "row", gap: 12, marginTop: s(4) },
    ctaPrimaryWrap: {
      flex: 1,
      borderRadius: RADIUS,
    },
    ctaPrimary: {
      height: BUTTON_HEIGHT,
      borderRadius: RADIUS,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: RISK_COLORS.brand,
    },
    ctaPrimaryText: { fontSize: 15, fontWeight: "700", color: "#fff" },
    ctaSecondary: {
      flex: 1,
      height: BUTTON_HEIGHT,
      borderRadius: RADIUS,
      borderWidth: 1,
      borderColor: themePalette.glassBorder,
      alignItems: "center",
      justifyContent: "center",
    },
    ctaSecondaryText: { fontSize: 15, fontWeight: "600", color: themePalette.textPrimary },
    pressed: { opacity: 0.88, transform: [{ scale: 0.98 }] },

    // Dashboard preview
    previewCard: {
      padding: s(14),
      gap: s(12),
      borderRadius: RADIUS + 4,
    },
    previewHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    samplePill: {
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 999,
      backgroundColor: themePalette.bgElevated ?? themePalette.bgCard,
    },
    samplePillText: { fontSize: 11, fontWeight: "600", color: themePalette.textSecondary },

    map: {
      width: "100%",
      aspectRatio: 16 / 9,
      borderRadius: RADIUS - 2,
      overflow: "hidden",
    },
    mapPin: { position: "absolute" },
    mapLegend: {
      position: "absolute",
      left: 8,
      bottom: 8,
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 999,
      backgroundColor: "rgba(15,23,42,0.6)",
    },
    legendDot: { width: 8, height: 8, borderRadius: 4 },
    legendText: { fontSize: 11, color: "#fff", marginRight: 6 },

    previewRow: { flexDirection: "row", gap: s(10) },
    miniCard: {
      flex: 1,
      padding: s(12),
      gap: s(8),
      borderRadius: RADIUS - 2,
      alignItems: "center",
    },
    miniTitle: {
      alignSelf: "flex-start",
      fontSize: s(12),
      fontWeight: "700",
      color: themePalette.textPrimary,
    },
    gaugeWrap: { width: 84, height: 84, alignItems: "center", justifyContent: "center" },
    gaugeScore: {
      position: "absolute",
      fontSize: 24,
      fontWeight: "800",
      color: themePalette.textPrimary,
    },
    trendWrap: { width: "100%", flex: 1, justifyContent: "center", minHeight: 84 },
    statusRow: { flexDirection: "row", alignItems: "center", gap: 6 },
    statusText: { fontSize: s(12), color: themePalette.textSecondary },

    // Feature cards
    features: { flexDirection: wide ? "row" : "column", gap: wide ? 20 : s(12) },
    featureCard: {
      flex: wide ? 1 : undefined,
      flexDirection: wide ? "column" : "row",
      alignItems: "flex-start",
      gap: s(14),
      padding: cardPadding,
      borderRadius: RADIUS,
    },
    featureIcon: {
      width: s(42),
      height: s(42),
      borderRadius: s(13),
      alignItems: "center",
      justifyContent: "center",
    },
    featureText: { flex: wide ? undefined : 1, gap: 4 },
    featureTitle: { fontSize: s(15), fontWeight: "700", color: themePalette.textPrimary },
    featureBody: { fontSize: s(13), lineHeight: s(19), color: themePalette.textSecondary },
  });
};