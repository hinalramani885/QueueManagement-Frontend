import React, { useState } from 'react';
import { Modal, Button, Form, Alert, Spinner } from 'react-bootstrap';
import {
  FaUserPlus,
  FaCheckCircle,
  FaPrint,
  FaPlus,
  FaPhone,
  FaEnvelope,
  FaAmbulance,
} from 'react-icons/fa';
import { toast } from 'react-toastify';
import axiosInstance from '../utils/axiosInstance';
import { getShortTokenId } from '../utils/tokenUtils';
import './ManualTokenModal.css';

const ManualTokenModal = ({ show, onHide, queue, onTokenCreated }) => {
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    purpose: '',
    notes: '',
    isEmergency: false,
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [issuedToken, setIssuedToken] = useState(null);

  const resetAll = () => {
    setFormData({
      name: '',
      phone: '',
      email: '',
      purpose: '',
      notes: '',
      isEmergency: false,
    });
    setError(null);
    setIssuedToken(null);
  };

  const handleClose = () => {
    resetAll();
    onHide();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setError('Please enter the customer name.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const response = await axiosInstance.post(`/queues/${queue.id}/manual-token`, {
        name: formData.name.trim(),
        phone: formData.phone.trim() || null,
        email: formData.email.trim() || null,
        purpose: formData.purpose.trim() || null,
        notes: formData.notes.trim() || null,
        isEmergency: Boolean(formData.isEmergency),
      });
      setIssuedToken(response.data);
      toast.success(`Walk-in token ${getShortTokenId(response.data.tokenId)} issued!`);
      if (onTokenCreated) onTokenCreated(response.data);
    } catch (err) {
      const message =
        err.response?.data?.message ||
        err.response?.data?.error ||
        'Could not generate token. Please check details and try again.';
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handlePrintSlip = () => {
    if (!issuedToken) return;
    const shortId = getShortTokenId(issuedToken.tokenId);
    const issuedTime = issuedToken.issuedAt
      ? new Date(issuedToken.issuedAt).toLocaleString()
      : new Date().toLocaleString();
    const win = window.open('', '_blank', 'width=360,height=520');
    if (!win) {
      toast.info('Please allow pop-ups to print the token slip.');
      return;
    }
    win.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Token ${shortId}</title>
          <style>
            body { font-family: Arial, sans-serif; text-align: center; padding: 24px 16px; margin: 0; color: #0f172a; }
            .brand { font-size: 20px; font-weight: 800; color: #2563eb; margin-bottom: 4px; }
            .service { font-size: 14px; color: #475569; margin-bottom: 16px; }
            .divider { border-top: 2px dashed #cbd5e1; margin: 16px 0; }
            .label { font-size: 12px; text-transform: uppercase; letter-spacing: 1px; color: #64748b; }
            .token { font-size: 52px; font-weight: 900; margin: 8px 0; letter-spacing: 2px; }
            .name { font-size: 18px; font-weight: 700; margin: 6px 0; }
            .meta { font-size: 12px; color: #64748b; margin-top: 8px; }
          </style>
        </head>
        <body onload="window.print(); setTimeout(() => window.close(), 300);">
          <div class="brand">QFlow Token Slip</div>
          <div class="service">${queue?.serviceName || 'Queue'}</div>
          <div class="divider"></div>
          <div class="label">Your Token Number</div>
          <div class="token">${shortId}</div>
          <div class="name">${issuedToken.userName || formData.name}</div>
          <div class="divider"></div>
          <div class="meta">Issued: ${issuedTime}</div>
          <div class="meta">Please wait for your token number to be called.</div>
        </body>
      </html>
    `);
    win.document.close();
  };

  return (
    <Modal show={show} onHide={handleClose} centered className="mtm-modal">
      <Modal.Header closeButton>
        <Modal.Title className="d-flex align-items-center gap-2 fs-5">
          <FaUserPlus className="text-primary" />
          <span>{issuedToken ? 'Token Generated' : 'Issue Walk-in Token'}</span>
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {issuedToken ? (
          <div className="mtm-slip text-center">
            <FaCheckCircle className="text-success mb-2" size={38} />
            <div className="mtm-slip-label">Token Number</div>
            <div className="mtm-slip-number">{getShortTokenId(issuedToken.tokenId)}</div>
            <div className="mtm-slip-name">{issuedToken.userName}</div>
            <div className="text-muted small mb-3">{queue?.serviceName}</div>
            <div className="mtm-slip-note">
              Added to the live queue automatically. You can print this slip for customers without a phone.
            </div>
            <div className="d-flex gap-2 justify-content-center mt-4 flex-wrap">
              <Button variant="outline-dark" onClick={handlePrintSlip}>
                <FaPrint className="me-2" /> Print Slip
              </Button>
              <Button variant="primary" onClick={resetAll}>
                <FaPlus className="me-2" /> Issue Another
              </Button>
            </div>
          </div>
        ) : (
          <Form onSubmit={handleSubmit}>
            <p className="text-muted small mb-3">
              Generate a token on behalf of a walk-in customer who does not have a smartphone.
            </p>
            {error && <Alert variant="danger" className="small py-2">{error}</Alert>}

            <Form.Group className="mb-3">
              <Form.Label className="fw-semibold">Customer Name <span className="text-danger">*</span></Form.Label>
              <Form.Control
                type="text"
                placeholder="e.g., Suresh Kumar"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                minLength={2}
                autoFocus
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label className="fw-semibold">
                <FaPhone className="me-1 text-muted" /> Mobile Number <span className="text-muted fw-normal">(Optional)</span>
              </Form.Label>
              <Form.Control
                type="tel"
                placeholder="e.g., 9876543210"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label className="fw-semibold">
                <FaEnvelope className="me-1 text-muted" /> Email Address <span className="text-muted fw-normal">(Optional)</span>
              </Form.Label>
              <Form.Control
                type="email"
                placeholder="e.g., customer@example.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label className="fw-semibold">Purpose / Note <span className="text-muted fw-normal">(Optional)</span></Form.Label>
              <Form.Control
                type="text"
                placeholder="e.g., Follow-up consultation"
                value={formData.purpose}
                onChange={(e) => setFormData({ ...formData, purpose: e.target.value })}
              />
            </Form.Group>

            {queue?.emergencySupport && (
              <Form.Group className="mb-3">
                <Form.Check
                  type="switch"
                  id="manualEmergencySwitch"
                  label={<span><FaAmbulance className="me-1 text-danger" /> Priority / Emergency walk-in</span>}
                  checked={formData.isEmergency}
                  onChange={(e) => setFormData({ ...formData, isEmergency: e.target.checked })}
                />
              </Form.Group>
            )}

            <div className="d-flex justify-content-end gap-2 mt-4">
              <Button variant="outline-secondary" onClick={handleClose} disabled={submitting}>
                Cancel
              </Button>
              <Button variant="primary" type="submit" disabled={submitting}>
                {submitting ? (
                  <><Spinner size="sm" animation="border" className="me-2" />Generating...</>
                ) : (
                  <><FaUserPlus className="me-2" />Generate Token</>
                )}
              </Button>
            </div>
          </Form>
        )}
      </Modal.Body>
    </Modal>
  );
};

export default ManualTokenModal;
