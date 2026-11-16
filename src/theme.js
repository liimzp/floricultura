
// Caminho: src/theme.js

export const colors = {
  primary: '#9B7ACB',
  primaryDark: '#7953A8',
  primaryLight: '#EDE4F8',

  background: '#FAF7FC',
  surface: '#FFFFFF',

  text: '#30283A',
  textSecondary: '#82768D',
  border: '#E8E0EF',

  danger: '#DC2626',
  dangerLight: '#FEE2E2',

  success: '#648B72',
  placeholder: '#A69AAF',
  white: '#FFFFFF',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};

export const radius = {
  sm: 10,
  md: 16,
  lg: 24,
  pill: 999,
};

export const typography = {
  title: 28,
  heading: 20,
  body: 16,
  small: 13,
};

export const theme = {
  colors,
  spacing,
  radius,
  typography,
};

export function brl(value) {
  const number = Number(value);

  return (Number.isFinite(number) ? number : 0).toLocaleString(
    'pt-br',
    {
      style: 'currency',
      currency: 'BRL',
    }
  );
}
