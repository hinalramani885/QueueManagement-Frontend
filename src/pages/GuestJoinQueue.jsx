import React, { useCallback, useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Spinner, Alert, Button, Form, Badge } from 'react-bootstrap';
import {
  FaStore,
  FaUserTie,
  FaMapMarkerAlt,
  FaUsers,
  FaClock,
  FaTicketAlt,
  FaCheckCircle,
  FaTimesCircle,
  FaSyncAlt,
  FaPhone,
  FaEnvelope,
  FaUser,
  FaExclamationCircle,
  FaStar,
} from 'react-icons/fa';
import { toast } from 'react-toastify';
import { placeService } from '../services/placeService';
import axiosInstance from '../utils/axiosInstance';
import FeedbackForm from '../components/FeedbackForm';
import './GuestJoinQueue.css';

const storageKey = (mode, qrToken) => `qflow_guest_ticket_${mode}_${qrToken}`;

const GuestJoinQueue = ({ mode = 'place' }) => {
  const isQueueMode = mode === 'queue';
  const { qrToken } = useParams();
  const navigate = useNavigate();

  const [placeInfo, setPlaceInfo] = useState(null);
  const [selectedQueueId, setSelectedQueueId] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    purpose: '',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);

  const [ticket, setTicket] = useState(null);
  const [refreshingTicket, setRefreshingTicket] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);

  const loadPlaceInfo = useCallback(async () => {
    try {
      const response = isQueueMode
        ? await axiosInstance.get(`/queues/qr/${encodeURIComponent(qrToken)}/info`)
        : await placeService.getPlaceByQrToken(qrToken);
      setPlaceInfo(response.data);
      const queues = response.data.queues || [];
      const firstActive = queues.find((q) => q.isActive) || queues[0];
      setSelectedQueueId((prev) => {
        if (prev && queues.some((q) => q.id === prev)) return prev;
        return firstActive?.id || '';
      });
      setLoadError(null);
    } catch (err) {
      setLoadError(err.response?.data?.message || 'Invalid or expired QR code.');
    } finally {
      setLoading(false);
    }
  }, [qrToken, isQueueMode]);

  const refreshTicketStatus = useCallback(
    async (currentTicket, showSpinner = false) => {
      if (!currentTicket?.tokenId) return;
      if (showSpinner) setRefreshingTicket(true);
      try {
        const res = isQueueMode
          ? await axiosInstance.get(
              `/queues/qr/${encodeURIComponent(qrToken)}/ticket/${encodeURIComponent(currentTicket.tokenId)}`
            )
          : await placeService.getGuestTicketStatus(qrToken, currentTicket.tokenId);
        const merged = { ...res.data, ticketCode: currentTicket.ticketCode };
        setTicket(merged);
        localStorage.setItem(storageKey(mode, qrToken), JSON.stringify(merged));
      } catch (err) {
        if (err.response?.status === 404) {
          localStorage.removeItem(storageKey(mode, qrToken));
          setTicket(null);
        }
      } finally {
        if (showSpinner) setRefreshingTicket(false);
      }
    },
    [qrToken, isQueueMode, mode]
  );

  // Restore saved guest ticket from this phone's browser
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey(mode, qrToken));
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.tokenId) {
          setTicket(parsed);
          refreshTicketStatus(parsed);
        }
      }
    } catch {
      localStorage.removeItem(storageKey(mode, qrToken));
    }
  }, [mode, qrToken, refreshTicketStatus]);

  useEffect(() => {
    loadPlaceInfo();
  }, [loadPlaceInfo]);

  // Live auto-refresh every 5 seconds while customer waits
  useEffect(() => {
    const interval = setInterval(() => {
      if (ticket && (ticket.status === 'WAITING' || ticket.status === 'IN_SERVICE')) {
        refreshTicketStatus(ticket);
      } else {
        loadPlaceInfo();
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [ticket, refreshTicketStatus, loadPlaceInfo]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedQueueId) {
      setFormError('Please select a service queue first.');
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      const payload = {
        queueId: selectedQueueId,
        name: formData.name.trim(),
        phone: formData.phone.trim(),
        email: formData.email.trim(),
        purpose: formData.purpose.trim() || null,
        notes: formData.notes.trim() || null,
      };
      const response = isQueueMode
        ? await axiosInstance.post(`/queues/qr/${encodeURIComponent(qrToken)}/join`, payload)
        : await placeService.joinPlaceByQr(qrToken, payload);
      setTicket(response.data);
      localStorage.setItem(storageKey(mode, qrToken), JSON.stringify(response.data));
      toast.success(`Token ${response.data.shortTokenId} generated!`);
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        (err.response?.data && typeof err.response.data === 'object'
          ? Object.values(err.response.data).join(', ')
          : null) ||
        'Could not generate token. Please check your details.';
      setFormError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelTicket = async () => {
    if (!ticket?.tokenId || !ticket?.ticketCode) return;
    if (!window.confirm('Are you sure you want to cancel your token?')) return;
    setCancelling(true);
    try {
      const res = isQueueMode
        ? await axiosInstance.delete(
            `/queues/qr/${encodeURIComponent(qrToken)}/ticket/${encodeURIComponent(ticket.tokenId)}`,
            { params: { ticketCode: ticket.ticketCode } }
          )
        : await placeService.cancelGuestTicket(qrToken, ticket.tokenId, ticket.ticketCode);
      setTicket(res.data);
      localStorage.removeItem(storageKey(mode, qrToken));
      toast.info('Your token has been cancelled.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not cancel token.');
    } finally {
      setCancelling(false);
    }
  };

  const handleStartNew = () => {
    localStorage.removeItem(storageKey(mode, qrToken));
    setTicket(null);
    setFormData({ name: '', phone: '', email: '', purpose: '', notes: '' });
    loadPlaceInfo();
  };

  if (loading) {
    return (
      <div className="gjq-page gjq-center">
        <Spinner animation="border" variant="primary" />
        <p className="mt-3 text-muted">Loading queue details...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="gjq-page gjq-center px-3">
        <div className="gjq-card text-center p-4">
          <FaExclamationCircle size={44} className="text-danger mb-3" />
          <h4 className="fw-bold">QR Code Unavailable</h4>
          <p className="text-muted mb-4">{loadError}</p>
          <Button variant="primary" onClick={() => navigate('/')}>Go to Home</Button>
        </div>
      </div>
    );
  }

  const queues = placeInfo?.queues || [];
  const selectedQueue = queues.find((q) => q.id === selectedQueueId);

  return (
    <div className="gjq-page">
      <div className="gjq-shell">
        {/* Place Header */}
        <div className="gjq-hero">
          <div className="gjq-brand-row">
            <span className="gjq-brand">QFlow</span>
            {placeInfo.placeType && (
              <Badge bg="light" text="dark" className="gjq-type-badge">
                {placeInfo.placeType}
              </Badge>
            )}
          </div>
          <h1 className="gjq-place-title">
            <FaStore className="me-2" />
            {placeInfo.placeName}
          </h1>
          <div className="gjq-meta-line">
            <FaUserTie className="me-1" /> {placeInfo.providerName}
          </div>
          {placeInfo.address && (
            <div className="gjq-meta-line gjq-address">
              <FaMapMarkerAlt className="me-1" /> {placeInfo.address}
            </div>
          )}
        </div>

        {/* Live Ticket View */}
        {ticket ? (
          <div className="gjq-card gjq-ticket-card">
            <div className="text-center">
              <span
                className={`gjq-status-pill ${
                  ticket.status === 'IN_SERVICE'
                    ? 'serving'
                    : ticket.status === 'COMPLETED'
                    ? 'done'
                    : ticket.status === 'CANCELLED'
                    ? 'cancelled'
                    : 'waiting'
                }`}
              >
                {ticket.status === 'IN_SERVICE'
                  ? 'Your Turn Now!'
                  : ticket.status === 'COMPLETED'
                  ? 'Completed'
                  : ticket.status === 'CANCELLED'
                  ? 'Cancelled'
                  : 'In Queue • Waiting'}
              </span>

              <div className="gjq-ticket-label mt-3">Your Token Number</div>
              <div className="gjq-ticket-number">{ticket.shortTokenId}</div>
              <div className="gjq-ticket-customer">{ticket.customerName}</div>
              <div className="text-muted small">{ticket.queueName}</div>
            </div>

            {ticket.status === 'IN_SERVICE' && (
              <Alert variant="success" className="mt-3 mb-0 text-center fw-semibold">
                <FaCheckCircle className="me-2" />
                Please proceed to the counter now!
              </Alert>
            )}

            {ticket.status === 'WAITING' && (
              <div className="gjq-stats-grid mt-4">
                <div className="gjq-stat">
                  <div className="gjq-stat-val">{ticket.position ?? '-'}</div>
                  <div className="gjq-stat-lbl">Position</div>
                </div>
                <div className="gjq-stat">
                  <div className="gjq-stat-val">{ticket.peopleAhead ?? 0}</div>
                  <div className="gjq-stat-lbl">Ahead</div>
                </div>
                <div className="gjq-stat">
                  <div className="gjq-stat-val">{ticket.estimatedWaitTime ?? 0}m</div>
                  <div className="gjq-stat-lbl">Est. Wait</div>
                </div>
              </div>
            )}

            {(ticket.status === 'WAITING' || ticket.status === 'IN_SERVICE') && (
              <div className="gjq-now-serving mt-3">
                <span>Now Serving:</span>
                <strong>{ticket.nowServingToken || 'Queue has not started yet'}</strong>
              </div>
            )}

            {ticket.status === 'WAITING' && (
              <div className="text-center text-muted small mt-2">
                Email &amp; SMS alerts will be sent when you are next turn and after completion.
              </div>
            )}

            <div className="d-flex flex-column gap-2 mt-4">
              {(ticket.status === 'WAITING' || ticket.status === 'IN_SERVICE') && (
                <Button
                  variant="outline-primary"
                  onClick={() => refreshTicketStatus(ticket, true)}
                  disabled={refreshingTicket}
                >
                  <FaSyncAlt className={`me-2 ${refreshingTicket ? 'fa-spin' : ''}`} />
                  Refresh Live Status
                </Button>
              )}

              {ticket.status === 'WAITING' && ticket.ticketCode && (
                <Button variant="outline-danger" onClick={handleCancelTicket} disabled={cancelling}>
                  <FaTimesCircle className="me-2" />
                  {cancelling ? 'Cancelling...' : 'Cancel My Token'}
                </Button>
              )}

              {(ticket.status === 'COMPLETED' || ticket.status === 'CANCELLED') && (
                <>
                  {ticket.status === 'COMPLETED' && !feedbackSubmitted && (
                    <Button variant="warning" className="fw-semibold" onClick={() => setShowFeedbackModal(true)}>
                      <FaStar className="me-2" /> Rate Your Experience (1–5★)
                    </Button>
                  )}
                  {feedbackSubmitted && (
                    <Alert variant="success" className="text-center small py-2 mb-0">
                      <FaCheckCircle className="me-1" /> Thank you for rating your visit!
                    </Alert>
                  )}
                  <Button variant="primary" onClick={handleStartNew}>
                    <FaTicketAlt className="me-2" /> Get a New Token
                  </Button>
                </>
              )}
            </div>

            <FeedbackForm
              show={showFeedbackModal}
              onHide={() => setShowFeedbackModal(false)}
              tokenId={ticket.tokenId}
              queueId={ticket.queueId}
              isGuest={true}
              onFeedbackSubmitted={() => setFeedbackSubmitted(true)}
            />

            <p className="text-center text-muted small mt-3 mb-0">
              This page updates automatically every 5 seconds.
            </p>
          </div>
        ) : (
          /* Join Form View */
          <div className="gjq-card">
            {!placeInfo.isActive && (
              <Alert variant="warning">This place is currently closed.</Alert>
            )}

            {queues.length === 0 ? (
              <div className="text-center py-3">
                <FaClock size={36} className="text-muted mb-2" />
                <h5 className="fw-bold">No Active Queue Yet</h5>
                <p className="text-muted small mb-0">
                  The provider has not opened a queue for this place yet. Please check back shortly or ask at the counter.
                </p>
              </div>
            ) : (
              <>
                {queues.length > 1 && (
                  <div className="mb-3">
                    <div className="gjq-section-label">Select Queue / Service</div>
                    <div className="gjq-queue-list">
                      {queues.map((q) => (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => setSelectedQueueId(q.id)}
                          disabled={!q.isActive}
                          className={`gjq-queue-option ${selectedQueueId === q.id ? 'selected' : ''}`}
                        >
                          <div>
                            <div className="fw-semibold">{q.serviceName}</div>
                            <div className="small text-muted">
                              {q.waitingCount} waiting • ~{q.estimatedWaitTime} min
                            </div>
                          </div>
                          <Badge bg={q.isActive ? 'success' : 'secondary'}>
                            {q.isActive ? 'Open' : 'Paused'}
                          </Badge>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {selectedQueue && (
                  <div className="gjq-stats-grid mb-3">
                    <div className="gjq-stat">
                      <div className="gjq-stat-val">
                        <FaUsers className="me-1 text-primary" size={14} />
                        {selectedQueue.waitingCount}
                      </div>
                      <div className="gjq-stat-lbl">Waiting</div>
                    </div>
                    <div className="gjq-stat">
                      <div className="gjq-stat-val">
                        <FaClock className="me-1 text-info" size={14} />
                        {selectedQueue.estimatedWaitTime}m
                      </div>
                      <div className="gjq-stat-lbl">Est. Wait</div>
                    </div>
                    <div className="gjq-stat">
                      <div className="gjq-stat-val">{selectedQueue.nowServingToken || '--'}</div>
                      <div className="gjq-stat-lbl">Serving</div>
                    </div>
                  </div>
                )}

                {selectedQueue && (
                  <div className="text-center text-muted small mb-3">
                    {selectedQueue.nowServingToken
                      ? <>Currently serving <strong>{selectedQueue.nowServingToken}</strong></>
                      : <span>Queue has not started yet</span>}
                    {' '}&bull; Est. time per token: <strong>~{selectedQueue.perTokenMinutes || 5} min</strong>
                  </div>
                )}

                <h5 className="fw-bold mb-1">Get Your Queue Token</h5>
                <p className="text-muted small mb-3">
                  Name, mobile number, and email are required so we can send your token, next-turn, and thank-you alerts.
                </p>

                {formError && <Alert variant="danger" className="small py-2">{formError}</Alert>}

                {selectedQueue && !selectedQueue.isActive && (
                  <Alert variant="warning" className="small py-2">
                    This queue is currently paused by the provider.
                  </Alert>
                )}

                <Form onSubmit={handleSubmit}>
                  <Form.Group className="mb-3">
                    <Form.Label className="fw-semibold small">
                      <FaUser className="me-1 text-primary" /> Full Name <span className="text-danger">*</span>
                    </Form.Label>
                    <Form.Control
                      type="text"
                      size="lg"
                      placeholder="Enter your full name"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      required
                      minLength={2}
                    />
                  </Form.Group>

                  <Form.Group className="mb-3">
                    <Form.Label className="fw-semibold small">
                      <FaPhone className="me-1 text-primary" /> Mobile Number <span className="text-danger">*</span>
                    </Form.Label>
                    <Form.Control
                      type="tel"
                      size="lg"
                      placeholder="Enter your mobile number"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      required
                    />
                  </Form.Group>

                  <Form.Group className="mb-3">
                    <Form.Label className="fw-semibold small">
                      <FaEnvelope className="me-1 text-primary" /> Email Address <span className="text-danger">*</span>
                    </Form.Label>
                    <Form.Control
                      type="email"
                      size="lg"
                      placeholder="Enter your email address"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      required
                    />
                  </Form.Group>

                  <Form.Group className="mb-3">
                    <Form.Label className="fw-semibold small">
                      Purpose <span className="text-muted fw-normal">(Optional)</span>
                    </Form.Label>
                    <Form.Control
                      type="text"
                      placeholder="Brief reason for visit"
                      value={formData.purpose}
                      onChange={(e) => setFormData({ ...formData, purpose: e.target.value })}
                    />
                  </Form.Group>

                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    className="w-100 gjq-submit-btn"
                    disabled={submitting || !placeInfo.isActive || !selectedQueue?.isActive}
                  >
                    {submitting ? (
                      <>
                        <Spinner size="sm" animation="border" className="me-2" />
                        Generating Token...
                      </>
                    ) : (
                      <>
                        <FaTicketAlt className="me-2" />
                        Generate Token
                      </>
                    )}
                  </Button>
                </Form>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default GuestJoinQueue;
