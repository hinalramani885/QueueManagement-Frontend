import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchUserTokenHistory, resetHistory } from '../redux/userTokenHistorySlice';
import { Card, Table, Badge, Spinner, Alert, Button } from 'react-bootstrap';
import { FaHistory, FaStar, FaClock, FaCheckCircle, FaTimesCircle } from 'react-icons/fa';
import './UserTokenHistoryList.css';
import { getShortTokenId } from '../utils/tokenUtils';
import TokenHistorySkeleton from './TokenHistorySkeleton'; // optional
import FeedbackForm from './FeedbackForm';

const UserTokenHistoryList = ({ days = 30, refreshKey = 0 }) => {
  const dispatch = useDispatch();
  const { tokens, loading, loadingMore, error, hasMore, page, size } = useSelector((state) => state.userTokenHistory);
  const [feedbackTarget, setFeedbackTarget] = useState(null);

  useEffect(() => {
    dispatch(resetHistory());
    dispatch(fetchUserTokenHistory({ days, page: 0, size }));
  }, [dispatch, days, size, refreshKey]);

  const loadMore = () => {
    if (!loadingMore && hasMore) {
      dispatch(fetchUserTokenHistory({ days, page, size }));
    }
  };

  const formatDateTime = (dateString) => {
    if (!dateString) return '—';
    const d = new Date(dateString);
    return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString();
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'COMPLETED':
        return <Badge bg="success"><FaCheckCircle className="me-1" /> Completed</Badge>;
      case 'CANCELLED':
        return <Badge bg="danger"><FaTimesCircle className="me-1" /> Cancelled</Badge>;
      case 'IN_SERVICE':
        return <Badge bg="primary"><FaClock className="me-1" /> In Service</Badge>;
      case 'WAITING':
        return <Badge bg="warning" text="dark"><FaClock className="me-1" /> Waiting</Badge>;
      case 'PENDING':
        return <Badge bg="secondary">Pending</Badge>;
      default:
        return <Badge bg="secondary">{status || 'Unknown'}</Badge>;
    }
  };

  const getRatingStars = (token) => {
    if (token.rating) {
      return (
        <span>
          {[...Array(5)].map((_, i) => (
            <FaStar key={i} className={i < token.rating ? 'text-warning' : 'text-muted'} />
          ))}
        </span>
      );
    }
    if (token.status === 'COMPLETED' && token.tokenId && token.queueId) {
      return (
        <Button
          size="sm"
          variant="outline-warning"
          className="text-dark fw-semibold"
          onClick={() => setFeedbackTarget({ tokenId: token.tokenId, queueId: token.queueId })}
        >
          <FaStar className="text-warning me-1" /> Rate
        </Button>
      );
    }
    return <span className="text-muted small">Not rated</span>;
  };

  if (loading) {
    return <TokenHistorySkeleton />; // or a simple spinner
  }

  if (error) {
    return (
      <Alert variant="danger">
        Error: {error}
        <Button
          variant="outline-danger"
          size="sm"
          className="ms-3"
          onClick={() => {
            dispatch(resetHistory());
            dispatch(fetchUserTokenHistory({ days, page: 0, size }));
          }}
        >
          Retry
        </Button>
      </Alert>
    );
  }

  if (tokens.length === 0) {
    return (
      <Card className="text-center py-5 mb-4 user-token-history-card">
        <Card.Body>
          <FaHistory size={48} className="text-muted mb-3" />
          <h5>No token history found</h5>
          <p className="text-muted mb-0">You haven't generated any tokens in the last {days} days.</p>
        </Card.Body>
      </Card>
    );
  }

  return (
    <Card className="user-token-history-card">
      <Card.Header>
        <h5 className="mb-0"><FaHistory className="me-2" /> Your Token History (Last {days} Days)</h5>
      </Card.Header>
      <Card.Body className="p-0">
        <div className="table-responsive">
          <Table hover className="token-history-table mb-0">
            <thead>
              <tr>
                <th>Token</th>
                <th>Service</th>
                <th>Place</th>
                <th>Status</th>
                <th>Issued At</th>
                <th>Wait Time</th>
                <th>Service Duration</th>
                <th>Your Rating</th>
              </tr>
            </thead>
            <tbody>
              {tokens.map((token) => (
                <tr key={token.tokenId}>
                  <td className="fw-semibold">{getShortTokenId(token.tokenId)}</td>
                  <td>{token.serviceName}</td>
                  <td>{token.placeName}</td>
                  <td>{getStatusBadge(token.status)}</td>
                  <td>{formatDateTime(token.issuedAt)}</td>
                  <td>
                    {token.waitTimeMinutes != null ? (
                      <span><FaClock className="me-1" /> {token.waitTimeMinutes} min</span>
                    ) : '—'}
                  </td>
                  <td>
                    {token.serviceDurationMinutes != null ? (
                      <span><FaClock className="me-1" /> {token.serviceDurationMinutes} min</span>
                    ) : '—'}
                  </td>
                  <td>{getRatingStars(token)}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
        {hasMore && (
          <div className="text-center p-3">
            <Button
              variant="outline-primary"
              onClick={loadMore}
              disabled={loadingMore}
            >
              {loadingMore ? <Spinner animation="border" size="sm" /> : 'Load More'}
            </Button>
          </div>
        )}
      </Card.Body>

      <FeedbackForm
        show={Boolean(feedbackTarget)}
        onHide={() => setFeedbackTarget(null)}
        tokenId={feedbackTarget?.tokenId}
        queueId={feedbackTarget?.queueId}
        onFeedbackSubmitted={() => {
          dispatch(resetHistory());
          dispatch(fetchUserTokenHistory({ days, page: 0, size }));
        }}
      />
    </Card>
  );
};

export default UserTokenHistoryList;