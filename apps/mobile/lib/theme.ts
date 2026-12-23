export const c = {
  bg: '#0A0A0A',
  base: '#141414',
  card: '#1C1C1E',
  border: '#303030',
  orange: '#FF7900',
  hot: '#FF5500',
  white: '#FFFFFF',
  muted: '#A1A1AA',
  ok: '#22C55E',
  error: '#EF4444',
  gold: '#FFD700',
  silver: '#C0C0C0',
  bronze: '#CD7F32',
  tint: '#361B0A',
}
export const space = [4, 8, 12, 16, 20, 24, 32] as const
export const radius = { sm: 12, md: 16, lg: 20 }
export const photos = {
  hero: require('../assets/welcome.png'),
  back: require('../assets/back.png'),
  bench: require('../assets/bench.png'),
  runner: require('../assets/runner.png'),
}
export const goals = [
  'Emagrecimento',
  'Hipertrofia',
  'Recomposição corporal',
  'Condicionamento físico',
  'Saúde e bem-estar',
  'Manutenção',
]
export const activities = [
  'Musculação',
  'Corrida',
  'Caminhada',
  'Ciclismo',
  'Funcional',
  'Cross training',
  'Natação',
  'Esportes',
  'Outra',
]
export const art = (name?: string) =>
  name === 'Supino reto' ? photos.bench : name === 'Puxada frontal' ? photos.back : undefined
