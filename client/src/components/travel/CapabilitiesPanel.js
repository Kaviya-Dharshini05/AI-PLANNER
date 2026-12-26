import React from 'react';
import { Server, CheckCircle2, AlertCircle, Clock } from 'lucide-react';
import {
  PanelCard,
  PanelHeader,
  PanelTitle,
  PanelSubtitle,
  Grid,
  Badge
} from './travelStyles';

const CapabilitiesPanel = ({ capabilities }) => {
  const implemented = capabilities?.implemented || [];
  const planned = capabilities?.planned || [];

  return (
    <div>
      <PanelCard>
        <PanelHeader>
          <div>
            <PanelTitle>
              <Server size={20} />
              Connected Services & Data Sources
            </PanelTitle>
            <PanelSubtitle>
              All secret API keys stay exclusively in backend environment variables. Missing keys produce honest notices instead of fake data.
            </PanelSubtitle>
          </div>
        </PanelHeader>

        <Grid $min="260px">
          {implemented.map((item) => (
            <div
              key={item.id}
              style={{
                border: '1px solid #E5E7EB',
                borderRadius: 10,
                padding: '1rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.45rem'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                <strong>{item.label}</strong>
                {item.configured ? (
                  <Badge className="live"><CheckCircle2 size={12} /> Configured</Badge>
                ) : (
                  <Badge className="unavailable"><AlertCircle size={12} /> Key missing</Badge>
                )}
              </div>
              <div style={{ fontSize: '0.82rem', color: '#4B5563' }}>
                Active provider: <strong>{item.provider || 'none'}</strong>
              </div>
              {item.notes && (
                <div style={{ fontSize: '0.78rem', color: '#6B7280' }}>{item.notes}</div>
              )}
            </div>
          ))}
        </Grid>
      </PanelCard>

      <PanelCard>
        <PanelHeader>
          <div>
            <PanelTitle>
              <Clock size={20} />
              Future-Ready Architecture (Planned Modules)
            </PanelTitle>
            <PanelSubtitle>
              Registered extension points in the backend provider registry so these services can be added cleanly later without rewriting the app.
            </PanelSubtitle>
          </div>
        </PanelHeader>
        <Grid $min="230px">
          {planned.map((item) => (
            <div
              key={item.id}
              style={{
                border: '1px dashed #D1D5DB',
                borderRadius: 8,
                padding: '0.75rem 0.9rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.5rem',
                fontSize: '0.86rem',
                color: '#4B5563'
              }}
            >
              <span>{item.label}</span>
              <Badge className="neutral">Planned</Badge>
            </div>
          ))}
        </Grid>
      </PanelCard>
    </div>
  );
};

export default CapabilitiesPanel;
