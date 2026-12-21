import React, { useCallback, useEffect, useState } from 'react';
import { Button, Spinner, Badge } from 'react-bootstrap';
import {
  FaQrcode,
  FaDownload,
  FaCopy,
  FaCheck,
  FaExternalLinkAlt,
  FaExpand,
} from 'react-icons/fa';
import { toast } from 'react-toastify';
import axiosInstance from '../utils/axiosInstance';
import './QueueQrCard.css';

const sanitizeFilename = (str) =>
  (str || 'qflow')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'qflow';

const QueueQrCard = ({ queueId, queueName, qrToken, providerName, onOpenFull }) => {
  const [qrImageUrl, setQrImageUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [copied, setCopied] = useState(false);

  const loadQr = useCallback(async () => {
    if (!queueId) return;
    setLoading(true);
    try {
      const response = await axiosInstance.get(`/queues/${queueId}/qr`, {
        responseType: 'blob',
      });
      const url = URL.createObjectURL(response.data);
      setQrImageUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
    } catch (err) {
      console.error('Failed to load queue QR image:', err);
    } finally {
      setLoading(false);
    }
  }, [queueId]);

  useEffect(() => {
    loadQr();
  }, [loadQr, qrToken]);

  useEffect(() => {
    return () => {
      if (qrImageUrl) URL.revokeObjectURL(qrImageUrl);
    };
  }, [qrImageUrl]);

  const joinPath = qrToken ? `/join/queue/${qrToken}` : '';
  const joinUrl = joinPath ? `${window.location.origin}${joinPath}` : '';

  const handleCopy = async () => {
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

  const handleDownload = async () => {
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

  return (
    <div className="qqc-card">
      <div className="qqc-preview" onClick={onOpenFull} role="button" tabIndex={0} title="Click to enlarge QR code">
        {loading ? (
          <Spinner animation="border" size="sm" variant="primary" />
        ) : qrImageUrl ? (
          <img src={qrImageUrl} alt={`QR code for ${queueName || 'queue'}`} className="qqc-img" />
        ) : (
          <FaQrcode size={42} className="text-muted" />
        )}
      </div>

      <div className="qqc-content">
        <div className="d-flex align-items-center gap-2 flex-wrap mb-1">
          <h5 className="qqc-title mb-0">
            <FaQrcode className="me-2 text-primary" />
            Queue QR Code
          </h5>
          {qrToken && (
            <Badge bg="light" text="dark" className="qqc-badge">
              {qrToken}
            </Badge>
          )}
        </div>
        <p className="qqc-desc mb-3">
          Customers scan this QR code with their phone camera to enter their details and join <strong>{queueName || 'this queue'}</strong> directly.
        </p>
        <div className="d-flex flex-wrap gap-2">
          <Button variant="primary" size="sm" onClick={handleDownload} disabled={downloading}>
            {downloading ? <Spinner size="sm" animation="border" className="me-1" /> : <FaDownload className="me-1" />}
            Download Poster
          </Button>
          {joinUrl && (
            <>
              <Button variant="outline-secondary" size="sm" onClick={handleCopy}>
                {copied ? <><FaCheck className="me-1 text-success" />Copied</> : <><FaCopy className="me-1" />Copy Link</>}
              </Button>
              <Button
                variant="outline-primary"
                size="sm"
                as="a"
                href={joinPath}
                target="_blank"
                rel="noopener noreferrer"
              >
                <FaExternalLinkAlt className="me-1" /> Open
              </Button>
            </>
          )}
          <Button variant="outline-dark" size="sm" onClick={onOpenFull}>
            <FaExpand className="me-1" /> Full View
          </Button>
        </div>
      </div>
    </div>
  );
};

export default QueueQrCard;
