import React from 'react';

export default function ActivityLog({ activities }) {
  return (
    <div style={styles.container}>
      <h2 style={{ marginTop: 0, marginBottom: '1rem', fontSize: '1.1rem' }}>
        🗂 Activity Log
      </h2>

      {activities.length === 0 ? (
        <p style={{ color: '#999', fontSize: '0.875rem' }}>
          No activity yet. Submit a receipt to see events here.
        </p>
      ) : (
        <ul style={styles.list}>
          {[...activities].reverse().map((entry) => (
            <li key={entry.id} style={styles.item}>
              <div style={styles.action}>{entry.action}</div>
              <div style={styles.meta}>
                <span>Entity: {entry.entityId.slice(0, 8)}…</span>
                <span>{new Date(entry.createdAt).toLocaleTimeString()}</span>
              </div>
              {entry.meta && (
                <div style={styles.metaDetail}>
                  {entry.meta.sku} · qty {entry.meta.quantity} · {entry.meta.location}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const styles = {
  container: {
    background: '#fff', borderRadius: 8, padding: '1.5rem',
    boxShadow: '0 1px 4px rgba(0,0,0,.08)', maxHeight: 480,
    overflowY: 'auto',
  },
  list: { listStyle: 'none', padding: 0, margin: 0 },
  item: {
    padding: '0.75rem', borderBottom: '1px solid #f0f0f0',
  },
  action: { fontWeight: 600, fontSize: '0.85rem', color: '#1a1a2e' },
  meta: {
    display: 'flex', justifyContent: 'space-between',
    fontSize: '0.75rem', color: '#888', marginTop: '0.2rem',
  },
  metaDetail: { fontSize: '0.75rem', color: '#555', marginTop: '0.2rem' },
};
