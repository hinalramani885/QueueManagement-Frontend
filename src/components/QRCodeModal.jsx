import React, { useState, useEffect, useCallback } from 'react';
import { Modal, Button, Spinner, Alert, Badge } from 'react-bootstrap';
import {
  FaQrcode,
  FaDownload,
  FaPrint,
  FaCopy,
  FaCheck,
  FaSyncAlt,
  FaExternalLinkAlt,
  FaTasks,
  FaUserTie,
  FaStore,
} from 'react-icons/fa';
import { toast } from 'react-toastify';
import axiosInstance from '../utils/axiosInstance';
import './QRCodeModal.css';

const sanitizeFilename = (str) =>
  (str || 'qflow')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'qflow';

const QRCodeModal = ({
  show,
  onHide,
  queueId,
  queueName,
  placeName,
  providerName,
  qrToken: initialQrToken,
  onQueueUpdated,
}) => {
  const [qrImage, setQrImage] = useState(null);
  const [qrToken, setQrToken] = useState(initialQrToken || '');
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    setQrToken(initialQrToken || '');
  }, [initialQrToken]);

  const fetchQRCode = useCallback(async () => {
    if (!queueId) return;
    setLoading(true);
    setError(null);
    try {
      const response = await axiosInstance.get(`/queues/${queueId}/qr`, {
        responseType: 'blob',
      });
      const url = URL.createObjectURL(response.data);
      setQrImage((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
    } catch (err) {
      setError('Failed to load queue QR code');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [queueId]);

  useEffect(() => {
    if (show && queueId) {
      fetchQRCode();
    }
    if (!show) {
      setCopied(false);
      setError(null);
    }
  }, [show, queueId, fetchQRCode]);

  useEffect(() => {
    return () => {
      if (qrImage) URL.revokeObjectURL(qrImage);
    };
  }, [qrImage]);

  const joinPath = qrToken ? `/join/queue/${qrToken}` : '';
  const joinUrl = joinPath ? `${window.location.origin}${joinPath}` : '';

  const handleDownloadPoster = async () => {
    if (!queueId) return;
    setDownloading(true);
    try {
      const response = await axiosInstance.get(`/queues/${queueId}/qr/download`, {
        responseType: 'blob',
      });
      const url = URL.createObjectURL(new Blob([response.data], { type: 'image/png' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `${sanitizeFilename(queueName)}-${sanitizeFilename(providerName || 'qflow')}-qr.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      toast.success('Queue QR Poster downloaded!');
    } catch (err) {
      console.error('Failed to download queue QR poster:', err);
      toast.error('Failed to download QR poster.');
    } finally {
      setDownloading(false);
    }
  };

  const handlePrint = async () => {
    if (!queueId) return;
    try {
      const response = await axiosInstance.get(`/queues/${queueId}/qr/download`, {
        responseType: 'blob',
      });
      const url = URL.createObjectURL(new Blob([response.data], { type: 'image/png' }));
      const win = window.open('', '_blank', 'width=720,height=920');
      if (!win) {
        toast.info('Please allow pop-ups to print the QR poster.');
        URL.revokeObjectURL(url);
        return;
      }
      win.document.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>${queueName || 'Queue'} - QR Code</title>
            <style>
              body { margin: 0; display: flex; align-items: center; justify-content: center; min-height: 100vh; background: #fff; }
              img { max-width: 96vw; max-height: 96vh; object-fit: contain; }
              @media print { body { min-height: auto; } img { width: 100%; max-height: none; } }
            </style>
          </head>
          <body>
            <img src="${url}" onload="window.print(); setTimeout(() => window.close(), 300);" />
          </body>
        </html>
      `);
      win.document.close();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch (err) {
      console.error('Failed to print queue QR poster:', err);
      toast.error('Could not prepare poster for printing.');
    }
  };

  const handleCopyLink = async () => {
    if (!joinUrl) return;
    try {
      await navigator.clipboard.writeText(joinUrl);
      setCopied(true);
      toast.success('Queue scan link copied!');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Could not copy link.');
    }
  };

  const handleRegenerate = async () => {
    if (!queueId) return;
    if (!window.confirm('Regenerate QR code? Previously printed QR codes for this queue will stop working.')) {
      return;
    }
    setRegenerating(true);
    try {
      const response = await axiosInstance.post(`/queues/${queueId}/qr/regenerate`);
      setQrToken(response.data.qrToken || '');
      if (onQueueUpdated) onQueueUpdated(response.data);
      await fetchQRCode();
      toast.success('New queue QR code generated!');
    } catch (err) {
      console.error('Failed to regenerate queue QR:', err);
      toast.error('Failed to regenerate QR code.');
    } finally {
      setRegenerating(false);
    }
  };

  return (
    <Modal show={show} onHide={onHide} centered className="qr-modal">
      <Modal.Header closeButton>
        <Modal.Title>
          <FaQrcode className="me-2" />
          Queue QR Code
        </Modal.Title>
      </Modal.Header>
      <Modal.Body className="qr-modal-body-styled">
        <div className="qqr-poster-preview">
          <div className="qqr-banner">
            <div className="qqr-brand">QFlow</div>
            <div className="qqr-tagline">Scan to Join This Queue</div>
          </div>

          <div className="qqr-meta">
            <h4 className="qqr-title">
              <FaTasks className="me-2 text-primary" />
              {queueName || 'Queue'}
            </h4>
            {placeName && (
              <div className="qqr-sub">
                <FaStore className="me-1" /> {placeName}
              </div>
            )}
            {providerName && (
              <div className="qqr-sub">
                <FaUserTie className="me-1" /> Provider: <strong>{providerName}</strong>
              </div>
            )}
          </div>

          <div className="qqr-img-frame">
            {loading && <Spinner animation="border" />}
            {error && <Alert variant="danger" className="mb-0 small">{error}</Alert>}
            {!loading && !error && qrImage && (
              <img src={qrImage} alt={`QR Code for ${queueName || 'Queue'}`} className="qqr-img" />
            )}
          </div>

          {qrToken && (
            <div className="mt-2">
              <Badge bg="light" text="dark" className="qqr-code-pill">
                CODE: {qrToken}
              </Badge>
            </div>
          )}

          <p className="qqr-hint mb-0 mt-2">
            Customers scan with any phone camera, enter their details, and join <strong>{queueName || 'this queue'}</strong> directly.
          </p>
        </div>

        {joinUrl && (
          <div className="qqr-link-bar mt-3">
            <span className="qqr-link-text" title={joinUrl}>{joinUrl}</span>
            <div className="d-flex gap-1">
              <Button size="sm" variant="outline-secondary" onClick={handleCopyLink} title="Copy link">
                {copied ? <FaCheck className="text-success" /> : <FaCopy />}
              </Button>
              <Button
                size="sm"
                variant="outline-primary"
                as="a"
                href={joinPath}
                target="_blank"
                rel="noopener noreferrer"
                title="Open customer join page"
              >
                <FaExternalLinkAlt />
              </Button>
            </div>
          </div>
        )}
      </Modal.Body>
      <Modal.Footer className="qqr-footer">
        <Button
          variant="outline-secondary"
          size="sm"
          onClick={handleRegenerate}
          disabled={regenerating || loading}
          className="me-auto"
        >
          {regenerating ? <Spinner size="sm" animation="border" /> : <><FaSyncAlt className="me-1" /> Regenerate</>}
        </Button>
        <Button variant="outline-dark" size="sm" onClick={handlePrint} disabled={loading || !qrImage}>
          <FaPrint className="me-1" /> Print
        </Button>
        <Button variant="primary" size="sm" onClick={handleDownloadPoster} disabled={downloading || loading}>
          {downloading ? (
            <Spinner size="sm" animation="border" className="me-1" />
          ) : (
            <FaDownload className="me-1" />
          )}
          Download Poster
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

export default QRCodeModal;
