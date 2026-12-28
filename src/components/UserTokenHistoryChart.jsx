// src/components/UserTokenHistoryChart.jsx
import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Card, Spinner, Alert, Badge } from 'react-bootstrap';
import { FaChartBar } from 'react-icons/fa';
import './UserTokenHistoryChart.css';

const formatShortDate = (isoDate) => {
  if (!isoDate) return '';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
};

const UserTokenHistoryChart = ({ data, loading, error }) => {
  if (loading) {
    return (
      <Card className="mb-4 user-token-history-card text-center py-4">
        <Card.Body>
          <Spinner animation="border" variant="primary" />
        </Card.Body>
      </Card>
    );
  }

  if (error) {
    const errorMsg = typeof error === 'string' ? error : error?.message || 'Failed to load token usage.';
    return <Alert variant="danger">{errorMsg}</Alert>;
  }

  if (!data || !Array.isArray(data.dates) || data.dates.length === 0) {
    return (
      <Card className="mb-4 user-token-history-card">
        <Card.Header className="d-flex justify-content-between align-items-center">
          <span><FaChartBar className="me-2" /> Your Token Usage (Last 30 Days)</span>
        </Card.Header>
        <Card.Body className="text-center text-muted py-4">
          No token usage data available yet.
        </Card.Body>
      </Card>
    );
  }

  const counts = Array.isArray(data.counts) ? data.counts : [];
  const chartData = data.dates.map((date, index) => ({
    date: formatShortDate(date),
    fullDate: date,
    tokens: Number(counts[index] || 0),
  }));

  const totalTokens = data.totalTokens != null
    ? data.totalTokens
    : chartData.reduce((sum, d) => sum + d.tokens, 0);

  return (
    <Card className="mb-4 user-token-history-card">
      <Card.Header className="d-flex justify-content-between align-items-center flex-wrap gap-2">
        <span><FaChartBar className="me-2" /> Your Token Usage (Last 30 Days)</span>
        <Badge bg="primary" pill>{totalTokens} {totalTokens === 1 ? 'token' : 'tokens'}</Badge>
      </Card.Header>
      <Card.Body style={{ height: 300 }}>
        {totalTokens === 0 ? (
          <div className="d-flex flex-column align-items-center justify-content-center h-100 text-muted">
            <FaChartBar size={36} className="mb-2 opacity-50" />
            <p className="mb-0">No tokens used in the last 30 days.</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.4} />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} minTickGap={16} />
              <YAxis allowDecimals={false} width={36} tick={{ fontSize: 12 }} />
              <Tooltip
                labelFormatter={(_, payload) => payload?.[0]?.payload?.fullDate || ''}
                formatter={(value) => [value, 'Tokens']}
              />
              <Bar dataKey="tokens" name="Tokens" fill="#2563eb" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </Card.Body>
    </Card>
  );
};

export default UserTokenHistoryChart;
