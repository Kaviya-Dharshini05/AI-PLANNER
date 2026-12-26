import React, { useState } from 'react';
import styled from 'styled-components';
import axios from 'axios';
import toast from 'react-hot-toast';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';
import {
  DollarSign,
  Save,
  RefreshCw,
  AlertTriangle,
  CheckCircle2
} from 'lucide-react';
import { PRICE_STATUS_LABELS } from '../../constants/travelOptions';
import {
  PanelCard,
  PanelHeader,
  PanelTitle,
  PanelSubtitle,
  Grid,
  FormGrid,
  Field,
  Label,
  Input,
  Button,
  Badge,
  NoticeBanner,
  formatMoney
} from './travelStyles';

const MetricCard = styled.div`
  padding: 1rem;
  border-radius: ${props => props.theme.borderRadius.md};
  border: 1px solid ${props => props.theme.colors.border};
  background-color: ${props => props.theme.colors.background};

  .label {
    font-size: 0.78rem;
    color: ${props => props.theme.colors.textLight};
    margin-bottom: 0.25rem;
  }
  .value {
    font-size: 1.35rem;
    font-weight: 700;
    color: ${props => props.$color || props.theme.colors.text};
  }
  .sub {
    font-size: 0.75rem;
    color: ${props => props.theme.colors.textLight};
    margin-top: 0.2rem;
  }
`;

const CategoryTable = styled.table`
  width: 100%;
  border-collapse: collapse;
  font-size: 0.88rem;

  th, td {
    text-align: left;
    padding: 0.65rem 0.75rem;
    border-bottom: 1px solid ${props => props.theme.colors.border};
  }
  th {
    background-color: ${props => props.theme.colors.background};
    font-weight: 600;
  }
`;

const CATEGORY_LABELS = {
  flights: 'Flight tickets',
  accommodation: 'Accommodation',
  food: 'Food & dining',
  public_transportation: 'Public transportation',
  taxi: 'Taxi expenses',
  attraction_tickets: 'Attraction tickets',
  adventure: 'Adventure activities',
  shopping: 'Shopping',
  other: 'Other expenses'
};

const BudgetPanel = ({ trip, budget, onUpdated }) => {
  const existingManual = trip?.preferences?.travel?.manualExpenses || {};
  const [total, setTotal] = useState(trip?.budget?.total ?? 0);
  const [currency, setCurrency] = useState(trip?.budget?.currency || 'USD');
  const [manual, setManual] = useState({
    accommodation: existingManual.accommodation ?? '',
    food: existingManual.food ?? '',
    publicTransportation: existingManual.publicTransportation ?? '',
    taxi: existingManual.taxi ?? '',
    attractionTickets: existingManual.attractionTickets ?? '',
    adventure: existingManual.adventure ?? '',
    shopping: existingManual.shopping ?? '',
    other: existingManual.other ?? ''
  });
  const [saving, setSaving] = useState(false);

  const totals = budget?.totals || {};
  const categories = budget?.categories || {};
  const cur = budget?.currency || currency || 'USD';

  const chartData = Object.entries(CATEGORY_LABELS).map(([key, label]) => ({
    name: label.replace(' expenses', '').replace(' tickets', '').replace(' activities', ''),
    amount: categories[key]?.amount || 0
  }));

  const saveBudget = async (regenerate = false) => {
    setSaving(true);
    try {
      const cleanedManual = Object.entries(manual).reduce((acc, [key, val]) => {
        acc[key] = val === '' ? '' : Number(val);
        return acc;
      }, {});
      const res = await axios.put('/api/travel/budget', {
        tripId: trip.id || trip._id,
        total: Number(total) || 0,
        currency: (currency || 'USD').toUpperCase(),
        manual: cleanedManual,
        regenerate
      });
      toast.success(regenerate ? 'Budget updated and recommendations regenerated.' : 'Budget recalculated.');
      await onUpdated(res.data);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to update budget');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      {totals.overBudget ? (
        <NoticeBanner className="error">
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Over budget by {formatMoney(Math.abs(totals.remaining || 0), cur)}:</strong>{' '}
            Your planned total ({formatMoney(totals.plannedTotal, cur)}) exceeds your budget ({formatMoney(totals.budget, cur)}).
            Adjust your budget or click &ldquo;Regenerate for New Budget&rdquo; below.
          </div>
        </NoticeBanner>
      ) : (
        <NoticeBanner className="success">
          <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Within budget:</strong> {formatMoney(totals.remaining || 0, cur)} remaining out of {formatMoney(totals.budget || 0, cur)}.
            {totals.unpricedCount > 0 && ` Note: ${totals.unpricedCount} item(s) have unavailable prices and are excluded from this sum.`}
          </div>
        </NoticeBanner>
      )}

      <PanelCard>
        <PanelHeader>
          <div>
            <PanelTitle>
              <DollarSign size={20} />
              Complete Travel Budget Summary
            </PanelTitle>
            <PanelSubtitle>
              {totals.plannedTotalNote || 'Planned total adds confirmed prices, live quotes, and estimates.'}
            </PanelSubtitle>
          </div>
          <Badge className="mixed">
            {budget?.travelers || 1} traveler(s) • {budget?.durationDays || 1} day(s)
          </Badge>
        </PanelHeader>

        <Grid $min="180px">
          <MetricCard>
            <div className="label">Total Planned Expenditure</div>
            <div className="value">{formatMoney(totals.plannedTotal, cur)}</div>
            <div className="sub">Mixed confirmed + live + estimated</div>
          </MetricCard>
          <MetricCard $color="#166534">
            <div className="label">Confirmed Prices</div>
            <div className="value">{formatMoney(totals.confirmed, cur)}</div>
            <div className="sub">Booked or confirmed amounts</div>
          </MetricCard>
          <MetricCard $color="#1e40af">
            <div className="label">Live Quotes</div>
            <div className="value">{formatMoney(totals.liveQuote, cur)}</div>
            <div className="sub">Flight/route/place provider quotes</div>
          </MetricCard>
          <MetricCard $color="#92400e">
            <div className="label">Estimated Costs</div>
            <div className="value">{formatMoney(totals.estimated, cur)}</div>
            <div className="sub">AI or user-entered estimates</div>
          </MetricCard>
          <MetricCard>
            <div className="label">Cost per Traveler</div>
            <div className="value">{formatMoney(totals.perTraveler, cur)}</div>
            <div className="sub">Planned total ÷ {budget?.travelers || 1}</div>
          </MetricCard>
          <MetricCard>
            <div className="label">Average Daily Expense</div>
            <div className="value">{formatMoney(totals.perDay, cur)}</div>
            <div className="sub">Planned total ÷ {budget?.durationDays || 1} day(s)</div>
          </MetricCard>
          <MetricCard $color={totals.overBudget ? '#b91c1c' : '#065f46'}>
            <div className="label">Remaining Budget</div>
            <div className="value">{formatMoney(totals.remaining, cur)}</div>
            <div className="sub">Budget: {formatMoney(totals.budget, cur)}</div>
          </MetricCard>
          <MetricCard>
            <div className="label">Unpriced Items</div>
            <div className="value">{totals.unpricedCount || 0}</div>
            <div className="sub">Excluded rather than guessed</div>
          </MetricCard>
        </Grid>
      </PanelCard>

      <PanelCard>
        <PanelHeader style={{ marginBottom: '0.75rem' }}>
          <PanelTitle>Category Breakdown</PanelTitle>
        </PanelHeader>
        <div style={{ width: '100%', height: 260, marginBottom: '1rem' }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 24 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} angle={-18} textAnchor="end" height={55} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip formatter={(value) => formatMoney(value, cur)} />
              <Bar dataKey="amount" fill="#3B82F6" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <CategoryTable>
            <thead>
              <tr>
                <th>Category</th>
                <th>Priced Items</th>
                <th>Unpriced Items</th>
                <th>Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(CATEGORY_LABELS).map(([key, label]) => {
                const cat = categories[key] || { amount: 0, pricedItems: 0, unpricedItems: 0, items: [] };
                return (
                  <tr key={key}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{label}</div>
                      {cat.items?.length > 0 && (
                        <div style={{ fontSize: '0.76rem', color: '#6B7280', marginTop: '0.15rem' }}>
                          {cat.items.slice(0, 3).map((item, i) => (
                            <span key={i} style={{ marginRight: '0.5rem' }}>
                              {item.label} ({PRICE_STATUS_LABELS[item.priceStatus] || item.priceStatus})
                            </span>
                          ))}
                          {cat.items.length > 3 && `+${cat.items.length - 3} more`}
                        </div>
                      )}
                    </td>
                    <td>{cat.pricedItems}</td>
                    <td>{cat.unpricedItems}</td>
                    <td><strong>{formatMoney(cat.amount, cur)}</strong></td>
                  </tr>
                );
              })}
            </tbody>
          </CategoryTable>
        </div>
      </PanelCard>

      {budget?.dailyExpenses?.length > 0 && (
        <PanelCard>
          <PanelHeader style={{ marginBottom: '0.75rem' }}>
            <PanelTitle>Daily Expenses</PanelTitle>
          </PanelHeader>
          <Grid $min="160px">
            {budget.dailyExpenses.map((day) => (
              <MetricCard key={day.date}>
                <div className="label">{day.date}</div>
                <div className="value" style={{ fontSize: '1.1rem' }}>{formatMoney(day.amount, cur)}</div>
              </MetricCard>
            ))}
          </Grid>
        </PanelCard>
      )}

      <PanelCard>
        <PanelHeader>
          <div>
            <PanelTitle>Adjust Budget & Manual Expenses</PanelTitle>
            <PanelSubtitle>
              Manual entries are labeled &ldquo;Entered by you&rdquo; and added cleanly into the category totals.
              Use &ldquo;Regenerate for New Budget&rdquo; to refresh restaurant price tiers and routes.
            </PanelSubtitle>
          </div>
        </PanelHeader>

        <FormGrid>
          <Field>
            <Label>Total Trip Budget</Label>
            <Input type="number" min="0" value={total} onChange={(e) => setTotal(e.target.value)} />
          </Field>
          <Field>
            <Label>Currency (ISO)</Label>
            <Input maxLength={3} value={currency} onChange={(e) => setCurrency(e.target.value.toUpperCase())} />
          </Field>
          <Field>
            <Label>Accommodation (manual)</Label>
            <Input
              type="number"
              min="0"
              placeholder="e.g., 600"
              value={manual.accommodation}
              onChange={(e) => setManual({ ...manual, accommodation: e.target.value })}
            />
          </Field>
          <Field>
            <Label>Food (manual)</Label>
            <Input
              type="number"
              min="0"
              placeholder="Optional extra"
              value={manual.food}
              onChange={(e) => setManual({ ...manual, food: e.target.value })}
            />
          </Field>
          <Field>
            <Label>Public Transit (manual)</Label>
            <Input
              type="number"
              min="0"
              placeholder="Optional pass/cards"
              value={manual.publicTransportation}
              onChange={(e) => setManual({ ...manual, publicTransportation: e.target.value })}
            />
          </Field>
          <Field>
            <Label>Taxi Expenses (manual)</Label>
            <Input
              type="number"
              min="0"
              placeholder="e.g., 80"
              value={manual.taxi}
              onChange={(e) => setManual({ ...manual, taxi: e.target.value })}
            />
          </Field>
          <Field>
            <Label>Attraction Tickets (manual)</Label>
            <Input
              type="number"
              min="0"
              placeholder="Optional"
              value={manual.attractionTickets}
              onChange={(e) => setManual({ ...manual, attractionTickets: e.target.value })}
            />
          </Field>
          <Field>
            <Label>Adventure Activities (manual)</Label>
            <Input
              type="number"
              min="0"
              placeholder="Optional"
              value={manual.adventure}
              onChange={(e) => setManual({ ...manual, adventure: e.target.value })}
            />
          </Field>
          <Field>
            <Label>Shopping (manual)</Label>
            <Input
              type="number"
              min="0"
              placeholder="e.g., 150"
              value={manual.shopping}
              onChange={(e) => setManual({ ...manual, shopping: e.target.value })}
            />
          </Field>
          <Field>
            <Label>Other Expenses (manual)</Label>
            <Input
              type="number"
              min="0"
              placeholder="Visa, SIM, tips..."
              value={manual.other}
              onChange={(e) => setManual({ ...manual, other: e.target.value })}
            />
          </Field>
        </FormGrid>

        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginTop: '1rem' }}>
          <Button className="primary" onClick={() => saveBudget(false)} disabled={saving}>
            <Save size={15} />
            {saving ? 'Saving...' : 'Save & Recalculate'}
          </Button>
          <Button className="secondary" onClick={() => saveBudget(true)} disabled={saving}>
            <RefreshCw size={15} />
            Regenerate for New Budget
          </Button>
        </div>
      </PanelCard>
    </div>
  );
};

export default BudgetPanel;
