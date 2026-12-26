import React, { useEffect } from 'react';
import styled from 'styled-components';
import {
  X,
  Clock,
  MapPin,
  Star,
  ExternalLink,
  Plus,
  CheckCircle2,
  Ticket,
  Info,
  Sun
} from 'lucide-react';
import { formatCurrency, formatDualPrice } from '../../utils/currency';

const Backdrop = styled.div`
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.55);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1.25rem;
  z-index: 2000;
`;

const ModalCard = styled.div`
  background: #ffffff;
  border-radius: 24px;
  max-width: 780px;
  width: 100%;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: 0 24px 60px rgba(15, 23, 42, 0.25);
`;

const Hero = styled.div`
  position: relative;
  height: 300px;
  background: #e2e8f0;
  overflow: hidden;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
`;

const CloseBtn = styled.button`
  position: absolute;
  top: 14px;
  right: 14px;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.92);
  color: #111827;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);

  &:hover {
    background: #ffffff;
  }
`;

const Attribution = styled.div`
  position: absolute;
  bottom: 12px;
  left: 14px;
  padding: 0.25rem 0.65rem;
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.65);
  color: #ffffff;
  font-size: 0.72rem;
`;

const Body = styled.div`
  padding: 1.5rem 1.75rem 1.75rem;
`;

const MetaGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 0.75rem;
  margin: 1rem 0 1.25rem;
`;

const MetaTile = styled.div`
  background: #f4f6fa;
  border-radius: 14px;
  padding: 0.75rem 0.9rem;
  .k {
    font-size: 0.72rem;
    color: #6b7280;
    margin-bottom: 0.2rem;
  }
  .v {
    font-size: 0.92rem;
    font-weight: 700;
    color: #111827;
  }
`;

const Gallery = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 0.6rem;
  margin: 1rem 0;
  img {
    width: 100%;
    height: 92px;
    object-fit: cover;
    border-radius: 12px;
  }
`;

const ActivityDetailModal = ({ activity, onClose, onAdd, adding, trips, selectedTripId, setSelectedTripId, dayIndex, setDayIndex, destinationCurrency, rates }) => {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!activity) return null;

  const activeTrip = (trips || []).find((t) => (t.id || t._id) === selectedTripId);
  const days = activeTrip?.itinerary || [];

  return (
    <Backdrop onClick={onClose} role="dialog" aria-modal="true" aria-label={activity.name}>
      <ModalCard onClick={(e) => e.stopPropagation()}>
        <Hero>
          <img
            src={activity.image}
            alt={activity.name}
            onError={(e) => {
              e.currentTarget.src = 'https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=900&q=80';
            }}
          />
          <CloseBtn onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </CloseBtn>
          <Attribution>{activity.imageAttribution || 'Photo via Unsplash'}</Attribution>
        </Hero>

        <Body>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: '0.6rem' }}>
            <span style={{ background: '#eef2ff', color: '#4338ca', fontSize: '0.75rem', fontWeight: 700, padding: '0.25rem 0.65rem', borderRadius: 999 }}>
              {activity.categoryLabel}
            </span>
            <span style={{ background: '#f1f5f9', color: '#334155', fontSize: '0.75rem', fontWeight: 600, padding: '0.25rem 0.65rem', borderRadius: 999, textTransform: 'capitalize' }}>
              <Sun size={11} style={{ verticalAlign: 'middle', marginRight: 4 }} />
              {activity.indoorOutdoor}
            </span>
            {activity.familyFriendly && (
              <span style={{ background: '#dcfce7', color: '#15803d', fontSize: '0.75rem', fontWeight: 600, padding: '0.25rem 0.65rem', borderRadius: 999 }}>
                Family-friendly
              </span>
            )}
            {activity.verifiedByProvider && (
              <span style={{ background: '#dcfce7', color: '#15803d', fontSize: '0.75rem', fontWeight: 600, padding: '0.25rem 0.65rem', borderRadius: 999 }}>
                <CheckCircle2 size={11} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                Verified Location
              </span>
            )}
          </div>

          <h2 style={{ fontSize: '1.65rem', fontWeight: 800, color: '#111827', margin: 0 }}>{activity.name}</h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#6b7280', fontSize: '0.9rem', marginTop: 4 }}>
            <MapPin size={14} />
            {activity.location?.address || activity.destination}
          </div>

          <MetaGrid>
            <MetaTile>
              <div className="k"><Clock size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />Duration</div>
              <div className="v">{activity.durationText}</div>
            </MetaTile>
            <MetaTile>
              <div className="k">Estimated Price</div>
              <div className="v">
                {(() => {
                  const destCur = activity.destinationCurrency || destinationCurrency || 'USD';
                  const dual = activity.priceInINR != null
                    ? {
                        primary: activity.priceInINR === 0 ? 'Free' : formatCurrency(activity.priceInINR, 'INR'),
                        secondary: activity.priceInINR > 0 && destCur !== 'INR' && activity.priceInDestination != null
                          ? `≈ ${formatCurrency(activity.priceInDestination, destCur)}`
                          : null
                      }
                    : formatDualPrice(activity.estimatedPrice, activity.currency || 'INR', destCur, rates);
                  return (
                    <>
                      <div>{dual.primary}</div>
                      {dual.secondary && (
                        <div style={{ fontSize: '0.76rem', color: '#6b7280', fontWeight: 600 }}>
                          {dual.secondary}
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>
            </MetaTile>
            <MetaTile>
              <div className="k"><Star size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />Rating</div>
              <div className="v">
                {activity.rating != null
                  ? `${activity.rating} (${activity.reviewCount || 0})`
                  : 'Not provided'}
              </div>
            </MetaTile>
            <MetaTile>
              <div className="k">Adventure Level</div>
              <div className="v" style={{ textTransform: 'capitalize' }}>{activity.adventureLevel}</div>
            </MetaTile>
          </MetaGrid>

          <p style={{ color: '#374151', lineHeight: 1.65, fontSize: '0.95rem' }}>
            {activity.fullDescription || activity.shortDescription}
          </p>

          {activity.highlights?.length > 0 && (
            <div style={{ marginTop: '1rem' }}>
              <h4 style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: '0.4rem' }}>Highlights</h4>
              <ul style={{ paddingLeft: '1.2rem', color: '#4b5563', fontSize: '0.88rem', lineHeight: 1.6 }}>
                {activity.highlights.map((h, i) => <li key={i}>{h}</li>)}
              </ul>
            </div>
          )}

          {activity.openingHours?.length > 0 && (
            <div style={{ marginTop: '1rem', background: '#f8fafc', borderRadius: 12, padding: '0.85rem 1rem', fontSize: '0.84rem', color: '#374151' }}>
              <strong>Opening Hours (Provider Data):</strong>
              <div style={{ marginTop: 4 }}>{activity.openingHours.slice(0, 4).join(' • ')}</div>
            </div>
          )}

          <div style={{ marginTop: '1rem', display: 'grid', gap: '0.5rem', fontSize: '0.84rem', color: '#4b5563' }}>
            <div><Ticket size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} /><strong>Tickets:</strong> {activity.ticketInfo}</div>
            <div><Info size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} /><strong>Availability:</strong> {activity.availabilityNote}</div>
          </div>

          {activity.gallery?.length > 1 && (
            <Gallery>
              {activity.gallery.map((img, i) => (
                <img key={i} src={img} alt={`${activity.name} view ${i + 1}`} loading="lazy" />
              ))}
            </Gallery>
          )}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', marginTop: '1.35rem', paddingTop: '1rem', borderTop: '1px solid #e5e7eb', alignItems: 'center' }}>
            {trips?.length > 0 && (
              <>
                <select
                  value={selectedTripId}
                  onChange={(e) => setSelectedTripId(e.target.value)}
                  style={{ padding: '0.55rem 0.7rem', borderRadius: 10, border: '1px solid #d1d5db', fontSize: '0.85rem' }}
                >
                  {trips.map((t) => (
                    <option key={t.id || t._id} value={t.id || t._id}>
                      {t.destination?.city} Trip
                    </option>
                  ))}
                </select>
                {days.length > 0 && (
                  <select
                    value={dayIndex}
                    onChange={(e) => setDayIndex(Number(e.target.value))}
                    style={{ padding: '0.55rem 0.7rem', borderRadius: 10, border: '1px solid #d1d5db', fontSize: '0.85rem' }}
                  >
                    {days.map((d, i) => (
                      <option key={d.date || i} value={i}>Day {i + 1} ({d.date})</option>
                    ))}
                  </select>
                )}
              </>
            )}

            <button
              onClick={() => onAdd(activity)}
              disabled={adding}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '0.6rem 1.1rem',
                borderRadius: 12,
                background: '#4361EE',
                color: '#fff',
                fontWeight: 600,
                fontSize: '0.88rem'
              }}
            >
              <Plus size={15} />
              {adding ? 'Adding...' : 'Add to My Trip'}
            </button>

            {activity.mapsUrl && (
              <a
                href={activity.mapsUrl}
                target="_blank"
                rel="noreferrer"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '0.6rem 1rem',
                  borderRadius: 12,
                  background: '#eef2ff',
                  color: '#4338ca',
                  fontWeight: 600,
                  fontSize: '0.86rem'
                }}
              >
                <ExternalLink size={14} /> Open in Maps
              </a>
            )}
          </div>
        </Body>
      </ModalCard>
    </Backdrop>
  );
};

export default ActivityDetailModal;
