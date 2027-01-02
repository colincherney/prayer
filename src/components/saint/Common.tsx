import React from 'react';
import {
  StyleProp,
  StyleSheet,
  Text,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { Pressable } from '@/components/saint/HapticPressable';
import Svg, { Path } from 'react-native-svg';
import { FONTS, THEME, Theme } from './theme';

import { PressScale } from './GroupKit';
import { BackIcon } from './Icons';

/* -------------------- Squiggle -------------------- */
export const Squiggle: React.FC<{ color?: string; w?: number; opacity?: number; waves?: number }> = ({
  color = THEME.accent,
  w = 56,
  opacity = 1,
  waves = 4,
}) => (
  <Svg width={w} height={10} viewBox={`0 0 ${waves * 12 + 8} 10`} style={{ opacity }}>
    <Path
      d={`M 2 5 Q 8 1, 14 5${Array.from({ length: waves - 1 }, (_, i) => ` T ${26 + i * 12} 5`).join('')}`}
      stroke={color}
      strokeWidth={1.6}
      fill="none"
      strokeLinecap="round"
    />
  </Svg>
);

/* -------------------- Pill -------------------- */
export const Pill: React.FC<{
  bg?: string;
  fg?: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Overrides for the label (e.g. smaller or sentence case in a narrow spot). */
  textStyle?: StyleProp<TextStyle>;
  /** At most this many lines, shrinking the label a little if it would otherwise need more. */
  lines?: number;
}> = ({ bg = THEME.pillBg, fg = THEME.pillInk, icon, children, style, textStyle, lines }) => (
  <View
    style={[
      {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        paddingHorizontal: 14,
        paddingVertical: 7,
        borderRadius: 9999,
        backgroundColor: bg,
      },
      style,
    ]}>
    {icon ? <View style={{ marginRight: 6 }}>{icon}</View> : null}
    <Text
      numberOfLines={lines}
      adjustsFontSizeToFit={!!lines}
      minimumFontScale={lines ? 0.75 : undefined}
      style={[
        {
          color: fg,
          fontSize: 11,
          letterSpacing: 1.5,
          fontFamily: FONTS.bodySemi,
          textTransform: 'uppercase',
        },
        lines ? { flexShrink: 1 } : null,
        textStyle,
      ]}>
      {children}
    </Text>
  </View>
);

/* -------------------- ScreenHeader -------------------- */
export const ScreenHeader: React.FC<{
  title: string;
  subtitle?: string;
  onBack?: () => void;
  right?: React.ReactNode;
  theme?: Theme;
  titleFont?: string;
  titleColor?: string;
  subtitleColor?: string;
}> = ({ title, subtitle, onBack, right, theme = THEME, titleFont, titleColor, subtitleColor }) => (
  <View style={{ paddingHorizontal: 22, paddingTop: 8, paddingBottom: 18 }}>
    {(onBack || right) && (
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        {onBack ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            onPress={onBack}
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: theme.surface,
              borderWidth: StyleSheet.hairlineWidth,
              borderColor: theme.line,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <BackIcon size={16} color={theme.ink} />
          </Pressable>
        ) : (
          <View />
        )}
        {right}
      </View>
    )}
    <Text
      accessibilityRole="header"
      style={{
        fontFamily: titleFont ?? FONTS.display,
        fontSize: 36,
        lineHeight: 36,
        color: titleColor ?? theme.ink,
        marginTop: 14,
        marginBottom: 6,
        letterSpacing: -0.4,
      }}>
      {title}
    </Text>
    {subtitle ? (
      <Text
        style={{
          fontFamily: FONTS.display,
          fontSize: 13,
          color: subtitleColor ?? theme.inkSoft,
        }}>
        {subtitle}
      </Text>
    ) : null}
  </View>
);

/* -------------------- SectionLabel -------------------- */
export const SectionLabel: React.FC<{
  children: React.ReactNode;
  theme?: Theme;
  style?: StyleProp<ViewStyle>;
}> = ({ children, theme = THEME, style }) => (
  <View style={[{ marginTop: 24, marginBottom: 12 }, style]}>
    <Text
      accessibilityRole="header"
      style={{
        fontFamily: FONTS.bodySemi,
        fontSize: 11.5,
        letterSpacing: 1.6,
        color: theme.muted,
        textTransform: 'uppercase',
      }}>
      {children}
    </Text>
  </View>
);

/* -------------------- PrimaryButton (rounded pill, accent) -------------------- */
export const PrimaryButton: React.FC<{
  label: string;
  onPress?: () => void;
  disabled?: boolean;
  rightIcon?: React.ReactNode;
  bg?: string;
  fg?: string;
  style?: StyleProp<ViewStyle>;
}> = ({ label, onPress, disabled, rightIcon, bg, fg = THEME.accentInk, style }) => (
  <PressScale
    haptic={null}
    accessibilityRole="button"
    // while it works, the words make way for a spinner: it still has to say something
    accessibilityLabel={label || 'One moment'}
    accessibilityState={{ disabled: !!disabled, busy: !label }}
    onPress={disabled ? undefined : onPress}
    style={[
      {
        backgroundColor: disabled ? THEME.line : bg ?? THEME.accent,
        borderRadius: 9999,
        paddingVertical: 17,
        paddingHorizontal: 24,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
      },
      style,
    ]}>
    <Text
      style={{
        color: fg,
        fontFamily: FONTS.bodySemi,
        fontSize: 15,
        letterSpacing: 0.4,
      }}>
      {label}
    </Text>
    {rightIcon}
  </PressScale>
);
