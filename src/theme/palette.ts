export const PALETTE = {
  brand: {
    900: '#08223F', // header / app bar
    800: '#0A2A4E', // app background / surfaces profondes
    700: '#0F2D52', // sidebars / footer
    600: '#123A66', // hover / borders foncées
    500: '#1C4F80', // boutons principaux
  },
  status: {
    danger: '#B71C1C',
    warning: '#F59E0B',
    success: '#4CAF50',
    info: '#3B82F6',
  },
  chart: {
    stock: '#3B82F6',
    deliveries: '#10B981',
    acts: '#F59E0B',
    flu: '#EF4444',
  },
  neutral: {
    50:  '#F9FAFB',
    400: '#9CA3AF',
    500: '#6B7280',
    600: '#4B5563',
    900: '#111827',
  },
  map: {
    defaultFill: '#808080',
    border: '#FFFFFF',
  },
} as const;
