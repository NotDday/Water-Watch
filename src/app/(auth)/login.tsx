import { Ionicons } from "@expo/vector-icons";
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

import { GlassCard } from "@/components/ui/glass-card";
import { GradientBackground } from "@/components/ui/gradient-background";
import { Palette, type AppPalette } from "@/constants/theme";
import { useAuth } from "@/context/auth-context";
import { useAppTheme } from "@/context/theme-context";
import { LinearGradient } from "expo-linear-gradient";
import Svg, {
  Circle,
  Defs,
  RadialGradient,
  Stop,
} from "react-native-svg";

const BRAND_COLOR = "#0B4F6C";
const CARD_MAX_WIDTH = 448;
const C = {
  blue: Palette.accentBlue,
  cyan: Palette.accentCyan,
  indigo: Palette.accentPurple,
  teal: Palette.accentGreen,
};

const BRAND_GRADIENT = [
  BRAND_COLOR,
  Palette.accentBlue,
] as const;

const SUBMIT_GRADIENT = [
  Palette.accentBlue,
  Palette.accentCyan,
] as const;

type FieldName = "email" | "password";

export default function LoginScreen() {
  const router = useRouter();
  const { palette } = useAppTheme();
  const { signIn, resendConfirmation } = useAuth();
  const styles = React.useMemo(() => getStyles(palette), [palette]);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [focused, setFocused] = useState<FieldName | null>(null);
  const [banner, setBanner] = useState<{
    type: "error" | "success" | "info";
    message: string;
  } | null>(null);

  function showBanner(type: "error" | "success" | "info", message: string) {
    setBanner({ type, message });
  }

  async function handleLogin() {
    if (!email || !password) {
      showBanner("error", "Please enter your email and password.");
      return;
    }
    setBusy(true);
    setBanner(null);
    const { error, code } = await signIn(email.trim(), password);
    setBusy(false);
    if (error) {
      if (code === "email_not_confirmed") {
        showBanner("info", "Please confirm your email before signing in. Check your inbox.");
      } else {
        showBanner("error", error.message);
      }
    }
  }

  async function handleResend() {
    setBanner(null);
    const { error } = await resendConfirmation(email.trim());
    if (error) {
      showBanner("error", error.message);
    } else {
      showBanner("success", "Confirmation email sent. Check your inbox.");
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
              Log In
            </Text>
            <Text style={styles.subtitle}>Sign in with your email and password.</Text>
          </View>

          {/* Inline banner - works on web and native */}
          {banner && (
            <View
              style={[
                styles.banner,
                banner.type === "error" && styles.bannerError,
                banner.type === "success" && styles.bannerSuccess,
                banner.type === "info" && styles.bannerInfo,
              ]}
            >
              <Text style={styles.bannerText}>{banner.message}</Text>
              {banner.type === "info" && (
                <Pressable onPress={handleResend} hitSlop={8}>
                  <Text style={styles.bannerAction}>Resend email</Text>
                </Pressable>
              )}
            </View>
          )}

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
                placeholder="Password"
                placeholderTextColor={palette.textTertiary}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoComplete="current-password"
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
          </View>

          {/* Submit */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Log In"
            onPress={handleLogin}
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
                <Text style={styles.submitBtnText}>Log In</Text>
              )}
            </LinearGradient>
          </Pressable>

          {/* Register redirect */}
          <View style={styles.footerRow}>
            <Text style={styles.footerText}>Don&apos;t have an account?</Text>
            <Pressable
              accessibilityRole="link"
              accessibilityLabel="Create account"
              onPress={() => router.replace("/register")}
              hitSlop={8}
            >
              <Text style={styles.footerLink}>Create one</Text>
            </Pressable>
          </View>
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
    bannerInfo: {
      backgroundColor: "rgba(6,182,212,0.12)",
      borderColor: "rgba(6,182,212,0.4)",
    },
    bannerText: { fontSize: 13, lineHeight: 19, color: themePalette.textPrimary },
    bannerAction: { fontSize: 13, fontWeight: "700", color: C.blue },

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
    footerRow: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 6 },
    footerText: { fontSize: 13, color: themePalette.textSecondary },
    footerLink: { fontSize: 13, fontWeight: "700", color: C.blue },
  });
