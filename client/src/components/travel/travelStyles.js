import styled from 'styled-components';

export const PanelCard = styled.div`
  background-color: ${props => props.theme.colors.surface};
  border-radius: ${props => props.theme.borderRadius.lg};
  box-shadow: ${props => props.theme.shadows.md};
  border: 1px solid ${props => props.theme.colors.border};
  padding: ${props => props.theme.spacing.lg};
  margin-bottom: ${props => props.theme.spacing.lg};
`;

export const PanelHeader = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-start;
  gap: ${props => props.theme.spacing.md};
  margin-bottom: ${props => props.theme.spacing.lg};
`;

export const PanelTitle = styled.h2`
  font-size: 1.35rem;
  font-weight: 600;
  color: ${props => props.theme.colors.text};
  display: flex;
  align-items: center;
  gap: ${props => props.theme.spacing.sm};
`;

export const PanelSubtitle = styled.p`
  color: ${props => props.theme.colors.textLight};
  font-size: 0.9rem;
  margin-top: 0.25rem;
`;

export const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(${props => props.$min || '240px'}, 1fr));
  gap: ${props => props.theme.spacing.md};
`;

export const FormGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: ${props => props.theme.spacing.md};
  align-items: end;
`;

export const Field = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
`;

export const Label = styled.label`
  font-size: 0.82rem;
  font-weight: 600;
  color: ${props => props.theme.colors.text};
`;

export const Input = styled.input`
  padding: 0.6rem 0.75rem;
  border: 1px solid ${props => props.theme.colors.border};
  border-radius: ${props => props.theme.borderRadius.md};
  font-size: 0.92rem;
  background-color: ${props => props.theme.colors.surface};
  color: ${props => props.theme.colors.text};
  width: 100%;

  &:focus {
    border-color: ${props => props.theme.colors.primary};
    outline: none;
  }
`;

export const Select = styled.select`
  padding: 0.6rem 0.75rem;
  border: 1px solid ${props => props.theme.colors.border};
  border-radius: ${props => props.theme.borderRadius.md};
  font-size: 0.92rem;
  background-color: ${props => props.theme.colors.surface};
  color: ${props => props.theme.colors.text};
  width: 100%;

  &:focus {
    border-color: ${props => props.theme.colors.primary};
    outline: none;
  }
`;

export const Button = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  padding: 0.6rem 1rem;
  border-radius: ${props => props.theme.borderRadius.md};
  font-size: 0.88rem;
  font-weight: 600;
  cursor: pointer;
  border: 1px solid transparent;
  transition: all 0.15s ease;
  white-space: nowrap;

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  &.primary {
    background-color: ${props => props.theme.colors.primary};
    color: #ffffff;
    &:hover:not(:disabled) {
      background-color: ${props => props.theme.colors.primaryDark};
    }
  }

  &.secondary {
    background-color: ${props => props.theme.colors.background};
    color: ${props => props.theme.colors.text};
    border-color: ${props => props.theme.colors.border};
    &:hover:not(:disabled) {
      background-color: ${props => props.theme.colors.border};
    }
  }

  &.danger {
    background-color: #fef2f2;
    color: #b91c1c;
    border-color: #fecaca;
    &:hover:not(:disabled) {
      background-color: #fee2e2;
    }
  }

  &.success {
    background-color: ${props => props.theme.colors.secondary};
    color: #ffffff;
    &:hover:not(:disabled) {
      background-color: #059669;
    }
  }
`;

export const Badge = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.2rem 0.55rem;
  border-radius: 999px;
  font-size: 0.72rem;
  font-weight: 600;
  line-height: 1.3;
  letter-spacing: 0.01em;

  &.live, &.live_quote, &.confirmed, &.success {
    background-color: #dcfce7;
    color: #166534;
  }
  &.cached, &.provider_range, &.info {
    background-color: #dbeafe;
    color: #1e40af;
  }
  &.estimated, &.user_estimate, &.warning, &.not_booked {
    background-color: #fef3c7;
    color: #92400e;
  }
  &.unavailable, &.error {
    background-color: #fee2e2;
    color: #991b1b;
  }
  &.neutral, &.mixed {
    background-color: #f3f4f6;
    color: #374151;
  }
`;

export const NoticeBanner = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 0.65rem;
  padding: 0.85rem 1rem;
  border-radius: ${props => props.theme.borderRadius.md};
  font-size: 0.88rem;
  margin-bottom: ${props => props.theme.spacing.md};
  line-height: 1.45;

  &.info {
    background-color: #eff6ff;
    color: #1e3a8a;
    border: 1px solid #bfdbfe;
  }
  &.warning {
    background-color: #fffbeb;
    color: #92400e;
    border: 1px solid #fde68a;
  }
  &.error {
    background-color: #fef2f2;
    color: #991b1b;
    border: 1px solid #fecaca;
  }
  &.success {
    background-color: #ecfdf5;
    color: #065f46;
    border: 1px solid #a7f3d0;
  }
`;

export const EmptyBox = styled.div`
  text-align: center;
  padding: 2rem 1rem;
  border: 1px dashed ${props => props.theme.colors.border};
  border-radius: ${props => props.theme.borderRadius.md};
  color: ${props => props.theme.colors.textLight};
  font-size: 0.92rem;
`;

export const CheckboxGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(175px, 1fr));
  gap: 0.4rem;
`;

export const CheckboxLabel = styled.label`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.4rem 0.55rem;
  border-radius: ${props => props.theme.borderRadius.sm};
  font-size: 0.86rem;
  cursor: pointer;

  &:hover {
    background-color: ${props => props.theme.colors.background};
  }

  input {
    width: 16px;
    height: 16px;
    accent-color: ${props => props.theme.colors.primary};
  }
`;

export const formatMoney = (amount, currency = 'INR') => {
  if (amount == null || Number.isNaN(Number(amount))) return 'Price unavailable';
  const cur = String(currency || 'INR').toUpperCase();
  const locale = cur === 'INR' ? 'en-IN' : 'en-US';
  const zeroDecimal = ['INR', 'JPY', 'KRW', 'VND', 'IDR', 'HUF'].includes(cur);
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: cur,
      minimumFractionDigits: 0,
      maximumFractionDigits: zeroDecimal ? 0 : 2
    }).format(Number(amount));
  } catch {
    return `${cur} ${Number(amount).toFixed(zeroDecimal ? 0 : 2)}`;
  }
};

export const formatShortTime = (iso) => {
  if (!iso) return '—';
  const match = String(iso).match(/T(\d{2}:\d{2})/);
  return match ? match[1] : iso;
};

export const formatShortDateTime = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};
