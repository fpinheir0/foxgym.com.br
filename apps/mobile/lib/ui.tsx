import React, { ReactNode, useEffect } from 'react'
import {
  View,
  Image,
  Text,
  Pressable,
  StyleSheet,
  TextInput,
  ImageBackground,
  TextStyle,
  ViewStyle,
  StyleProp,
  useWindowDimensions,
} from 'react-native'
import Animated, {
  FadeInDown,
  FadeIn,
  ZoomIn,
  withTiming,
  withRepeat,
  useAnimatedStyle,
  useSharedValue,
  useReducedMotion,
} from 'react-native-reanimated'
import { LinearGradient } from 'expo-linear-gradient'
import Ionicons from '@expo/vector-icons/Ionicons'
import Svg, {
  Path,
  Defs,
  LinearGradient as Fill,
  Stop,
  Circle,
  Polyline,
  Polygon,
  Line,
} from 'react-native-svg'
import { c, radius } from './theme'
export type IconName = React.ComponentProps<typeof Ionicons>['name']
type Box = { children: ReactNode; style?: StyleProp<ViewStyle> }
export const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  stack: { gap: 12 },
  center: { alignItems: 'center', justifyContent: 'center' },
  box: {
    backgroundColor: c.base,
    borderColor: c.border,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: 16,
    gap: 12,
  },
  button: {
    minHeight: 52,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    flexDirection: 'row',
    gap: 8,
  },
  field: {
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: c.border,
    paddingHorizontal: 16,
    minHeight: 52,
    backgroundColor: c.card,
    color: c.white,
    fontFamily: 'Inter',
    fontSize: 16,
  },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    backgroundColor: c.card,
    borderRadius: radius.lg,
    borderColor: c.border,
    borderWidth: 1,
  },
  banner: { borderRadius: radius.md, overflow: 'hidden', borderWidth: 1, borderColor: c.border },
  page: { width: '100%', flex: 1, maxWidth: 600, alignSelf: 'center', backgroundColor: c.bg },
})
export function T({
  children,
  size = 15,
  b = false,
  color = c.white,
  style,
}: {
  children: ReactNode
  size?: number
  b?: boolean
  color?: string
  style?: StyleProp<TextStyle>
}) {
  return (
    <Text
      style={[
        { fontFamily: b ? 'Bold' : 'Inter', color, fontSize: size, letterSpacing: b ? -0.3 : 0 },
        style,
      ]}
    >
      {children}
    </Text>
  )
}
export const Small = ({ children }: { children: ReactNode }) => (
  <T size={13} color={c.muted}>
    {children}
  </T>
)
export const Icon = ({
  name,
  size = 22,
  color = c.white,
}: {
  name: IconName
  size?: number
  color?: string
}) => <Ionicons name={name} size={size} color={color} />
export const Row = ({ children, style }: Box) => <View style={[s.row, style]}>{children}</View>
export const Card = ({ children, style }: Box) => <View style={[s.box, style]}>{children}</View>
export function Motion({ children, style, zoom = false }: Box & { zoom?: boolean }) {
  const reduced = useReducedMotion()
  return (
    <Animated.View
      style={style}
      entering={reduced ? undefined : (zoom ? ZoomIn : FadeInDown).duration(240)}
    >
      {children}
    </Animated.View>
  )
}
export function Tap({
  children,
  on,
  label,
  style,
  disabled = false,
}: Box & { on: () => void; label?: string; disabled?: boolean }) {
  const scale = useSharedValue(1)
  const reduced = useReducedMotion()
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }))
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={on}
      style={style}
      onPressIn={() => {
        if (!reduced) scale.value = withTiming(0.965, { duration: 80 })
      }}
      onPressOut={() => {
        scale.value = withTiming(1, { duration: 120 })
      }}
    >
      <Animated.View style={[anim, { opacity: disabled ? 0.55 : 1 }]}>{children}</Animated.View>
    </Pressable>
  )
}
export function Button({
  title,
  on,
  icon,
  sub = false,
  disabled = false,
}: {
  title: string
  on: () => void
  icon?: IconName
  sub?: boolean
  disabled?: boolean
}) {
  return (
    <Tap label={title} on={on} disabled={disabled}>
      <LinearGradient
        colors={sub ? [c.card, c.base] : [c.orange, c.hot]}
        style={[s.button, sub && { borderWidth: 1, borderColor: c.border }]}
      >
        {icon && <Icon name={icon} />}
        <T b size={16}>
          {title}
        </T>
      </LinearGradient>
    </Tap>
  )
}
export function Round({
  icon,
  on,
  label,
  active = false,
}: {
  icon: IconName
  on: () => void
  label: string
  active?: boolean
}) {
  return (
    <Tap label={label} on={on}>
      <LinearGradient
        colors={active ? [c.orange, c.hot] : ['transparent', 'transparent']}
        style={[s.center, { width: 44, height: 44, borderRadius: 22 }]}
      >
        <Icon name={icon} size={25} />
      </LinearGradient>
    </Tap>
  )
}
export function Field({
  label,
  value,
  set,
  numeric = false,
  secret = false,
  multiline = false,
}: {
  label: string
  value: string
  set: (s: string) => void
  numeric?: boolean
  secret?: boolean
  multiline?: boolean
}) {
  return (
    <View style={{ flexGrow: 1, flexBasis: 'auto', gap: 4 }}>
      <Small>{label}</Small>
      <TextInput
        accessibilityLabel={label}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType={numeric ? 'decimal-pad' : 'default'}
        secureTextEntry={secret}
        value={value}
        onChangeText={set}
        multiline={multiline}
        maxLength={multiline ? 800 : undefined}
        style={[s.field, multiline && { minHeight: 112, textAlignVertical: 'top' }]}
        selectionColor={c.orange}
      />
    </View>
  )
}
export function Bar({ value }: { value: number }) {
  const v = useSharedValue(0),
    reduced = useReducedMotion()
  useEffect(() => {
    v.value = withTiming(Math.min(1, Math.max(0, value)), { duration: reduced ? 0 : 480 })
  }, [value, reduced])
  const style = useAnimatedStyle(() => ({ width: (v.value * 100 + '%') as `${number}%` }))
  return (
    <View
      style={{
        flexGrow: 1,
        height: 10,
        borderRadius: 12,
        backgroundColor: '#424449',
        overflow: 'hidden',
      }}
    >
      <Animated.View style={style}>
        <LinearGradient
          colors={[c.hot, c.orange]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={{ height: 10, borderRadius: 12 }}
        />
      </Animated.View>
    </View>
  )
}
export function Skeleton() {
  const opacity = useSharedValue(0.55),
    reduced = useReducedMotion()
  useEffect(() => {
    if (!reduced) opacity.value = withRepeat(withTiming(1, { duration: 600 }), -1, true)
  }, [reduced])
  const a = useAnimatedStyle(() => ({ opacity: opacity.value }))
  return (
    <Animated.View style={[s.stack, a]}>
      {[92, 56, 120].map((height) => (
        <Card key={height} style={{ height }}>
          <View style={{ backgroundColor: c.card, width: '58%', height: 16, borderRadius: 12 }} />
        </Card>
      ))}
    </Animated.View>
  )
}
export function Brand({ big = false }: { big?: boolean }) {
  const { width } = useWindowDimensions()
  const n = big ? Math.min(108, width * 0.26) : 40
  return (
    <View style={[s.center, { flexDirection: big ? 'column' : 'row', gap: big ? 0 : 8 }]}>
      <Svg width={n} height={n * 0.91} viewBox="0 0 100 92">
        <Path fill={c.orange} fillRule="evenodd" d="M4 6H96L91 21H61L49 60L34 50L43 21H12Z" />
        <Path fill={c.orange} d="M11 30H27L31 51L51 67L73 50L79 30H94L86 58L50 87L17 60Z" />
      </Svg>
      <View style={{ alignItems: big ? 'center' : 'flex-start' }}>
        <T
          b
          size={big ? Math.min(52, width * 0.116) : 21}
          style={{ fontFamily: 'BlackItalic', letterSpacing: -1.2 }}
        >
          <Text style={{ color: c.orange }}>Treino</Text>Liga
        </T>
        <T size={big ? 16 : 10} style={{ marginTop: -4 }}>
          by StartFox
        </T>
      </View>
    </View>
  )
}
export function Banner({
  image,
  children,
  accent = false,
}: {
  image?: number
  children: ReactNode
  accent?: boolean
}) {
  if (!image)
    return (
      <LinearGradient
        colors={[c.tint, c.base]}
        style={[
          s.box,
          accent && { borderColor: c.orange },
          { minHeight: 112, justifyContent: 'center' },
        ]}
      >
        {children}
      </LinearGradient>
    )
  return (
    <ImageBackground
      source={image}
      imageStyle={{ width: '100%', height: '100%' }}
      style={[s.banner, accent && { borderColor: c.orange }]}
    >
      <LinearGradient
        colors={['#421c06f5', '#100a06a6', '#09090925']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0.4 }}
        style={{ gap: 8, padding: 16, minHeight: 112, justifyContent: 'center' }}
      >
        {children}
      </LinearGradient>
    </ImageBackground>
  )
}
export function Seg({
  labels,
  value,
  on,
}: {
  labels: string[]
  value: number
  on: (n: number) => void
}) {
  return (
    <Row style={{ borderRadius: 16, backgroundColor: c.base, gap: 0, padding: 4 }}>
      {labels.map((label, i) => (
        <Tap key={label} label={label} style={{ flex: 1 }} on={() => on(i)}>
          <View
            style={[
              s.center,
              {
                paddingVertical: 12,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: i === value ? c.orange : 'transparent',
                backgroundColor: i === value ? c.tint : 'transparent',
              },
            ]}
          >
            <T b={value === i} size={13}>
              {label}
            </T>
          </View>
        </Tap>
      ))}
    </Row>
  )
}
export function Item({
  title,
  on,
  icon,
  detail,
}: {
  title: string
  on: () => void
  icon: IconName
  detail?: string
}) {
  return (
    <Tap label={title} on={on}>
      <Row style={{ minHeight: 48 }}>
        <Icon name={icon} />
        <View style={{ flex: 1 }}>
          <T b>{title}</T>
          {!!detail && <Small>{detail}</Small>}
        </View>
        <Icon name="chevron-forward" size={18} />
      </Row>
    </Tap>
  )
}
export function Avatar({
  name,
  color = c.orange,
  size = 44,
  photo,
}: {
  name: string
  color?: string
  size?: number
  photo?: string
}) {
  return (
    <View
      style={[
        s.center,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          borderColor: color,
          borderWidth: 2,
          backgroundColor: c.card,
        },
      ]}
    >
      {photo ? (
        <Image
          source={{ uri: 'data:image/jpeg;base64,' + photo }}
          style={{ width: size - 4, height: size - 4, borderRadius: size / 2 }}
        />
      ) : (
        <T b size={size * 0.35}>
          {name
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map((v) => v.charAt(0))
            .join('')
            .toUpperCase()}
        </T>
      )}
    </View>
  )
}
export function Chart({ data }: { data: number[] }) {
  const min = Math.min(...data),
    max = Math.max(...data)
  const points = data.map((v, i) => [
    12 + (i * 296) / Math.max(data.length - 1, 1),
    max === min ? 72 : 132 - (112 * (v - min)) / (max - min),
  ])
  const line = points.map((p) => p.join(',')).join(' ')
  return (
    <Svg width="100%" height={172} viewBox="0 0 320 160">
      <Defs>
        <Fill id="fill" x1="0" x2="0" y1="0" y2="1">
          <Stop offset="0" stopColor={c.orange} stopOpacity=".4" />
          <Stop offset="1" stopColor={c.orange} stopOpacity=".03" />
        </Fill>
      </Defs>
      {[20, 52, 84, 116, 148].map((y) => (
        <Line key={y} x1={0} x2={320} y1={y} y2={y} stroke={c.border} />
      ))}
      <Polygon points={'12,148 ' + line + ' ' + points.at(-1)?.[0] + ',148'} fill="url(#fill)" />
      <Polyline points={line} stroke={c.orange} strokeWidth={3} fill="none" />
      {points.map(([x, y], i) => (
        <Circle key={i} cx={x} cy={y} r={4} fill={c.orange} stroke="#ffb367" />
      ))}
    </Svg>
  )
}
