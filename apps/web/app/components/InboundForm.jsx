import React, { useState } from 'react';

export default function InboundForm({ onSubmit, loading }) {
  const [sku, setSku] = useState('');
  const [quantity, setQuantity] = useState('');
  const [location, setLocation] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!sku || !quantity || !location) return;
    onSubmit({ sku: sku.trim(), quantity: Number(quantity), location: location.trim() });
  };

  return (
    <form onSubmit={handleSubmit} style={styles.form}>
      <h2 style={{ marginTop: 0, marginBottom: '1rem', fontSize: '1.1rem' }}>
        Create Inbound Receipt
      </h2>

      <label style={styles.label}>SKU</label>
      <input
        style={styles.input}
        type="text"
        placeholder="e.g. SKU-00123"
        value={sku}
        onChange={(e) => setSku(e.target.value)}
        required
      />

      <label style={styles.label}>Quantity</label>
      <input
        style={styles.input}
        type="number"
        min="1"
        placeholder="e.g. 50"
        value={quantity}
        onChange={(e) => setQuantity(e.target.value)}
        required
      />

      <label style={styles.label}>Location</label>
      <input
        style={styles.input}
        type="text"
        placeholder="e.g. ZONE-A-01"
        value={location}
        onChange={(e) => setLocation(e.target.value)}
        required
      />

      <button type="submit" disabled={loading} style={styles.button}>
        {loading ? 'Submitting…' : 'Submit Receipt'}
      </button>
    </form>
  );
}

const styles = {
  form: {
    background: '#fff', borderRadius: 8, padding: '1.5rem',
    boxShadow: '0 1px 4px rgba(0,0,0,.08)', display: 'flex',
    flexDirection: 'column',
  },
  label: { fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem', color: '#444' },
  input: {
    marginBottom: '1rem', padding: '0.5rem 0.75rem', fontSize: '0.9rem',
    border: '1px solid #ddd', borderRadius: 4, outline: 'none',
  },
  button: {
    padding: '0.6rem 1rem', background: '#2563eb', color: '#fff',
    border: 'none', borderRadius: 4, fontSize: '0.9rem',
    cursor: 'pointer', fontWeight: 600, marginTop: '0.25rem',
  },
};
