import { badgeTones, colors, palette } from './tokens'

const { cyan, neutral } = palette

/**
 * Bảng màu tối: cùng tên token với bảng sáng, giá trị chọn riêng và đo tương phản ở `theme.test.tsx` — không phải bảng sáng đảo ngược.
 * Dải trời, khung 3D, chữ trên màu điểm giao và kiện "Hiện tại" vốn luôn tối hay luôn cùng màu nên giữ nguyên.
 */
export const darkColors: Record<keyof typeof colors, string> = {
  ...colors,
  bg: '#0b2730',
  surface: '#0f303b',
  app: '#04141a',
  border: '#1f4a55',
  lineSoft: '#153a45',
  lineStrong: '#6f8a93',

  text: '#eaf6f8',
  text2: '#c3d5da',
  text3: '#9db3ba',
  textDisabled: '#6a828a',

  primary: cyan[300],
  primaryBg: '#06343f',
  primaryFillBorder: cyan[400],

  success: '#6fdb95',
  warning: '#fbc25f',
  danger: '#ff9a92',

  switchOff: neutral[500],
  switchOn: cyan[600],

  // Thanh tỷ trọng trên thẻ tối: bậc sáng trước, phần sau tối dần nhưng vẫn tách khỏi nền thẻ
  share1: cyan[200],
  share2: cyan[500],
  share3: cyan[700],
  share4: neutral[500],

  focus: cyan[400],
  scrim: 'rgba(0, 8, 12, 0.7)',
}

export const darkBadgeTones: Record<keyof typeof badgeTones, { readonly bg: string; readonly fg: string; readonly border: string }> = {
  neutral: { bg: '#163a45', fg: '#c3d5da', border: '#2a5561' },
  cyan: { bg: '#063a46', fg: cyan[200], border: '#0f5766' },
  success: { bg: '#0d3525', fg: '#8be3aa', border: '#1d5a3d' },
  warning: { bg: '#3a2a0c', fg: '#fbcf7f', border: '#6b4c14' },
  danger: { bg: '#421d1e', fg: '#ffb3ad', border: '#7a3334' },
  azure: { bg: '#0c2d4d', fg: '#a3cdff', border: '#1d5285' },
}

