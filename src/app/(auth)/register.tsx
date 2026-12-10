import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Circle, Defs, RadialGradient, Stop } from "react-native-svg";

import { GlassCard } from "@/components/ui/glass-card";
import { GradientBackground } from "@/components/ui/gradient-background";
import { type AppPalette } from "@/constants/theme";
import { useAuth } from "@/context/auth-context";
import { useAppTheme } from "@/context/theme-context";

// ---------------------------------------------------------------------------
// Design tokens (from the registration-page brief)
// ---------------------------------------------------------------------------
const C = {
  cyan: "#06B6D4",
  teal: "#2DD4BF",
  blue: "#2563EB",
  indigo: "#6366F1",
  purple: "#7C3AED",
  emerald: "#10B981",
  amber: "#F59E0B",
  coral: "#F0524F",
} as const;

const BRAND_GRADIENT = [C.cyan, C.blue] as const;
const SUBMIT_GRADIENT = [C.blue, C.indigo, C.purple] as const;
const CARD_MAX_WIDTH = 448;
const MIN_PASSWORD_LENGTH = 6; // unchanged from the original validation

type FieldName = "name" | "email" | "password";

// ---------------------------------------------------------------------------
// Password strength: visual guidance only. It never blocks submission; the
// original 6-character rule in handleRegister is still the only gate.
// ---------------------------------------------------------------------------
function getPasswordStrength(password: string) {
  if (!password) return { score: 0, label: "", color: "transparent" };
  if (password.length < MIN_PASSWORD_LENGTH) return { score: 1, label: "Weak", color: C.coral };

  let score = 1;
  if (password.length >= 10) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password) || /[^A-Za-z0-9]/.test(password)) score += 1;

  const levels = [
    { label: "Weak", color: C.coral },
    { label: "Fair", color: C.amber },
    { label: "Good", color: C.cyan },
    { label: "Strong", color: C.emerald },
  ];
  return { score, ...levels[score - 1] };
}

export default function RegisterScreen() {
  const router = useRouter();
  const { palette } = useAppTheme();
  const { signUp } = useAuth();
  const styles = React.useMemo(() => getStyles(palette), [palette]);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [focused, setFocused] = useState<FieldName | null>(null);
  const [banner, setBanner] = useState<{ type: "error" | "success"; message: string } | null>(null);

  const strength = getPasswordStrength(password);

  async function handleRegister() {
    if (!fullName || !email || !password) {
      setBanner({ type: "error", message: "Please fill in all fields." });
      return;
    }
    if (password.length < 6) {
      setBanner({ type: "error", message: "Password must be at least 6 characters." });
      return;
    }
    setBusy(true);
    setBanner(null);
    const { error } = await signUp(email.trim(), password, fullName.trim());
    setBusy(false);
    if (error) {
      setBanner({ type: "error", message: error.message });
    } else {
      setBanner({ type: "success", message: "Account created! Check your email for a confirmation link." });
    }
  }

  const fieldStyle = (name: FieldName) => [
    styles.inputWrap,
    focused === name && styles.inputWrapFocused,
  ];
  const iconColor = (name: FieldName) => (focused === name ? C.blue : palette.textTertiary);

  const form = (
    <ScrollView
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <Animated.View entering={FadeIn.duration(500)} style={styles.cardWrap}>
        <GlassCard highlight style={styles.card}>
                {/* Header: back button and brand badge */}
                <View style={styles.headerRow}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Go back"
                    onPress={() => router.back()}
                    style={({ pressed }) => [styles.backBtn, pressed && styles.backBtnPressed]}
                  >
                    <Ionicons name="arrow-back" size={20} color={palette.textSecondary} />
                  </Pressable>
                  <LinearGradient
                    colors={BRAND_GRADIENT}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.badge}
                  >
                    <Ionicons name="water" size={20} color="#fff" />
                  </LinearGradient>
                </View>

                <View style={styles.titleBlock}>
                  <Text style={styles.title} accessibilityRole="header">
                    Create Account
                  </Text>
                  <Text style={styles.subtitle}>Sign up with your name, email, and password.</Text>
                </View>

                {/* Inline banner — works on web and native */}
                {banner && (
                  <View
                    style={[
                      styles.banner,
                      banner.type === "error" && styles.bannerError,
                      banner.type === "success" && styles.bannerSuccess,
                    ]}
                  >
                    <Text style={styles.bannerText}>{banner.message}</Text>
                  </View>
                )}

                {/* Full name */}
                <View style={styles.field}>
                  <Text style={styles.label}>Full Name</Text>
                  <View style={fieldStyle("name")}>
                    <Ionicons name="person-outline" size={18} color={iconColor("name")} />
                    <TextInput
                      style={styles.input}
                      placeholder="e.g. John Doe"
                      placeholderTextColor={palette.textTertiary}
                      autoCapitalize="words"
                      autoComplete="name"
                      accessibilityLabel="Full name"
                      value={fullName}
                      onChangeText={setFullName}
                      onFocus={() => setFocused("name")}
                      onBlur={() => setFocused(null)}
                    />
                  </View>
                </View>

                {/* Email */}
                <View style={styles.field}>
                  <Text style={styles.label}>Email</Text>
                  <View style={fieldStyle("email")}>
                    <Ionicons name="mail-outline" size={18} color={iconColor("email")} />
                    <TextInput
                      style={styles.input}
                      placeholder="you@example.com"
                      placeholderTextColor={palette.textTertiary}
                      autoCapitalize="none"
                      autoComplete="email"
                      keyboardType="email-address"
                      accessibilityLabel="Email"
                      value={email}
                      onChangeText={setEmail}
                      onFocus={() => setFocused("email")}
                      onBlur={() => setFocused(null)}
                    />
                  </View>
                </View>

                {/* Password */}
                <View style={styles.field}>
                  <Text style={styles.label}>Password</Text>
                  <View style={fieldStyle("password")}>
                    <Ionicons name="lock-closed-outline" size={18} color={iconColor("password")} />
                    <TextInput
                      style={styles.input}
                      placeholder="••••••••"
                      placeholderTextColor={palette.textTertiary}
                      secureTextEntry={!showPassword}
                      autoCapitalize="none"
                      autoComplete="new-password"
                      accessibilityLabel="Password"
                      value={password}
                      onChangeText={setPassword}
                      onFocus={() => setFocused("password")}
                      onBlur={() => setFocused(null)}
                    />
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={showPassword ? "Hide password" : "Show password"}
                      onPress={() => setShowPassword((v) => !v)}
                      hitSlop={8}
                    >
                      <Ionicons
                        name={showPassword ? "eye-off-outline" : "eye-outline"}
                        size={20}
                        color={palette.textTertiary}
                      />
                    </Pressable>
                  </View>

                  {/* Four-segment strength bar */}
                  <View style={styles.strengthRow}>
                    {[1, 2, 3, 4].map((segment) => (
                      <View
                        key={segment}
                        style={[
                          styles.strengthSegment,
                          segment <= strength.score && { backgroundColor: strength.color },
                        ]}
                      />
                    ))}
                  </View>
                  <Text style={styles.helper}>
                    {strength.label
                      ? `${strength.label}${strength.score === 1 ? " · minimum 6 characters" : ""}`
                      : "Minimum 6 characters"}
                  </Text>
                </View>

                {/* Submit */}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Create Account"
                  onPress={handleRegister}
                  disabled={busy}
                  style={({ pressed }) => [
                    styles.submitWrap,
                    busy && { opacity: 0.8 },
                    pressed && styles.pressed,
                  ]}
                >
                  <LinearGradient
                    colors={SUBMIT_GRADIENT}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.submitBtn}
                  >
                    {busy ? (
                      <ActivityIndicator color="#fff" />
                    ) : (
                      <Text style={styles.submitBtnText}>Create Account</Text>
                    )}
                  </LinearGradient>
                </Pressable>

                {/* Login redirect */}
                <View style={styles.loginRow}>
                  <Text style={styles.loginText}>Already have an account?</Text>
                  <Pressable
                    accessibilityRole="link"
                    accessibilityLabel="Log in"
                    onPress={() => router.replace("/login")}
                    hitSlop={8}
                  >
                    <Text style={styles.loginLink}>Log in</Text>
                  </Pressable>
                </View>

                <Text style={styles.terms}>
                  By signing up, you agree to our Terms of Service and Privacy Policy.
                </Text>
        </GlassCard>
      </Animated.View>
    </ScrollView>
  );

  return (
    <GradientBackground>
      {/* Ambient glow: cyan/blue top-left, indigo/teal bottom-right */}
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" pointerEvents="none">
        <Defs>
          <RadialGradient id="blobA" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={C.cyan} stopOpacity={0.35} />
            <Stop offset="1" stopColor={C.blue} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="blobB" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={C.indigo} stopOpacity={0.32} />
            <Stop offset="1" stopColor={C.teal} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx="8%" cy="6%" r={300} fill="url(#blobA)" />
        <Circle cx="94%" cy="96%" r={320} fill="url(#blobB)" />
      </Svg>

      <SafeAreaView style={styles.safeArea}>
        {/* Android: window resize handles the keyboard; extra avoidance here
            re-lays-out the centered card mid-tap and focus jumps fields. */}
        {Platform.OS === "ios" ? (
          <KeyboardAvoidingView style={styles.safeArea} behavior="padding">
            {form}
          </KeyboardAvoidingView>
        ) : (
          <View style={styles.safeArea}>{form}</View>
        )}
      </SafeAreaView>
    </GradientBackground>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------
const webNoOutline = Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : {};

const getStyles = (themePalette: AppPalette) =>
  StyleSheet.create({
    safeArea: { flex: 1 },
    scrollContent: {
      flexGrow: 1,
      alignItems: "center",
      justifyContent: "center",
      padding: 16,
    },
    cardWrap: { width: "100%", maxWidth: CARD_MAX_WIDTH },
    card: {
      padding: 28,
      gap: 20,
      borderRadius: 24,
      shadowColor: C.blue,
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: 0.1,
      shadowRadius: 24,
      elevation: 6,
    },

    // Header
    headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    backBtn: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: "center",
      justifyContent: "center",
    },
    backBtnPressed: { backgroundColor: "rgba(148,163,184,0.18)" },
    badge: {
      width: 40,
      height: 40,
      borderRadius: 13,
      alignItems: "center",
      justifyContent: "center",
      shadowColor: C.cyan,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.45,
      shadowRadius: 10,
      elevation: 6,
    },
    titleBlock: { gap: 4 },
    title: {
      fontSize: 30,
      lineHeight: 36,
      fontWeight: "800",
      color: themePalette.textPrimary,
      letterSpacing: -0.6,
    },
    subtitle: { fontSize: 14, lineHeight: 20, color: themePalette.textSecondary },

    // Inline banner (replaces Alert so messages show on web too)
    banner: {
      borderRadius: 12,
      borderWidth: 1,
      paddingHorizontal: 14,
      paddingVertical: 12,
      gap: 6,
    },
    bannerError: {
      backgroundColor: "rgba(240,82,79,0.12)",
      borderColor: "rgba(240,82,79,0.4)",
    },
    bannerSuccess: {
      backgroundColor: "rgba(16,185,129,0.12)",
      borderColor: "rgba(16,185,129,0.4)",
    },
    bannerText: { fontSize: 13, lineHeight: 19, color: themePalette.textPrimary },

    // Fields
    field: { gap: 6 },
    label: {
      fontSize: 11,
      fontWeight: "600",
      letterSpacing: 0.7,
      textTransform: "uppercase",
      color: themePalette.textSecondary,
    },
    inputWrap: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      height: 50,
      paddingHorizontal: 14,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: themePalette.bgCardBorder,
      backgroundColor: themePalette.bgCard,
    },
    inputWrapFocused: {
      borderColor: C.blue,
      shadowColor: C.blue,
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0.25,
      shadowRadius: 6,
    },
    input: {
      flex: 1,
      fontSize: 15,
      color: themePalette.textPrimary,
      paddingVertical: 0,
      ...webNoOutline,
    },

    // Strength bar
    strengthRow: { flexDirection: "row", gap: 6, marginTop: 4 },
    strengthSegment: {
      flex: 1,
      height: 4,
      borderRadius: 2,
      backgroundColor: "rgba(148,163,184,0.3)",
    },
    helper: { fontSize: 12, color: themePalette.textTertiary },

    // Submit
    submitWrap: {
      borderRadius: 12,
      shadowColor: C.indigo,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.28,
      shadowRadius: 14,
      elevation: 6,
    },
    submitBtn: {
      height: 52,
      borderRadius: 12,
      alignItems: "center",
      justifyContent: "center",
    },
    submitBtnText: { fontSize: 15, fontWeight: "700", color: "#fff" },
    pressed: { opacity: 0.9, transform: [{ scale: 0.98 }] },

    // Footer
    loginRow: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 6 },
    loginText: { fontSize: 13, color: themePalette.textSecondary },
    loginLink: { fontSize: 13, fontWeight: "700", color: C.blue },
    terms: {
      fontSize: 12,
      lineHeight: 17,
      textAlign: "center",
      color: themePalette.textTertiary,
    },
  });