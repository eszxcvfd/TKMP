import React, { useState, useEffect } from 'react';
import InboundForm from './components/InboundForm.jsx';
import ActivityLog from './components/ActivityLog.jsx';

const API_BASE = '/api';

export default function App() {
  const [activities, setActivities] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [submitError, setSubmitError] = useState(null);
  const [submitSuccess, setSubmitSuccess] = useState(null);
  const [loading, setLoading] = useState(false);

  // Fetch current inventory and audit log on mount and after each submit
  const refreshData = async () => {
    try {
      const [invRes, auditRes] = await Promise.all([
        fetch(`${API_BASE}/inventory`),
        fetch(`${API_BASE}/audit`),
      ]);
      const invJson = await invRes.json();
      const auditJson = await auditRes.json();
      if (invJson.success) setInventory(invJson.data);
      if (auditJson.success) setActivities(auditJson.data);
    } catch {
      // silently ignore on initial load if API is not yet up
    }
  };

  useEffect(() => { refreshData(); }, []);

  const handleSubmit = async (formData) => {
    setLoading(true);
    setSubmitError(null);
    setSubmitSuccess(null);

    try {
      const res = await fetch(`${API_BASE}/inbound`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const json = await res.json();
      if (json.success) {
        setSubmitSuccess(json.data);
        await refreshData();
      } else {
        setSubmitError(json.error?.message || 'Unknown error');
      }
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 900, margin: '0 auto', padding: '2rem 1rem' }}>
      <header style={{ marginBottom: '2rem' }}>
        <h1 style={{ margin: 0, fontSize: '1.6rem', color: '#1a1a2e' }}>
          📦 SPX Warehouse – Inbound Management
        </h1>
        <p style={{ margin: '0.25rem 0 0', color: '#666', fontSize: '0.9rem' }}>
          Event-driven architecture template · Node.js + React
        </p>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        <div>
          <InboundForm onSubmit={handleSubmit} loading={loading} />
          {submitError && (
            <div style={styles.errorBox}>{submitError}</div>
          )}
          {submitSuccess && (
            <div style={styles.successBox}>
              ✅ Receipt created: <code>{submitSuccess.id}</code>
            </div>
          )}

          {inventory.length > 0 && (
            <div style={{ marginTop: '1.5rem' }}>
              <h3 style={{ marginBottom: '0.5rem' }}>📊 Current Stock</h3>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th>SKU</th><th>Location</th><th>Qty</th>
                  </tr>
                </thead>
                <tbody>
                  {inventory.map((item) => (
                    <tr key={`${item.sku}:${item.location}`}>
                      <td>{item.sku}</td>
                      <td>{item.location}</td>
                      <td>{item.quantity}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <ActivityLog activities={activities} />
      </div>
    </div>
  );
}

const styles = {
  errorBox: {
    marginTop: '1rem', padding: '0.75rem 1rem',
    background: '#fff0f0', border: '1px solid #fca5a5',
    borderRadius: 6, color: '#b91c1c', fontSize: '0.9rem',
  },
  successBox: {
    marginTop: '1rem', padding: '0.75rem 1rem',
    background: '#f0fdf4', border: '1px solid #86efac',
    borderRadius: 6, color: '#166534', fontSize: '0.9rem',
  },
  table: {
    width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem',
    background: '#fff', borderRadius: 6, overflow: 'hidden',
    boxShadow: '0 1px 3px rgba(0,0,0,.08)',
  },
};
