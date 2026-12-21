import React, { useCallback, useEffect, useState } from 'react';
import { Modal, Button, Spinner, Alert, Badge } from 'react-bootstrap';
import {
  FaQrcode,
  FaDownload,
  FaPrint,
  FaCopy,
  FaSyncAlt,
  FaExternalLinkAlt,
  FaCheck,
  FaStore,
  FaUserTie,
} from 'react-icons/fa';
import { toast } from 'react-toastify';
import { placeService } from '../services/placeService';
import './PlaceQRCodeModal.css';

const PlaceQRCodeModal = ({ show, onHide, place, onPlaceUpdated }) => {
  const [qrImageUrl, setQrImageUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState(null);
  const [currentPlace, setCurrentPlace] = useState(place || null);

  useEffect(() => {
    setCurrentPlace(place || null);
  }, [place]);

  const loadQr = useCallback(async (placeId) => {
    setLoading(true);
    setError(null);
    try {
      const response = await placeService.getQrImage(placeId);
      const url = URL.createObjectURL(response.data);
      setQrImageUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
    } catch (err) {
      console.error('Failed to load place QR code:', err);
      setError('Could not load QR code for this place. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (show && place?.id) {
      loadQr(place.id);
    }
    if (!show) {
      setCopied(false);
      setError(null);
    }
  }, [show, place?.id, loadQr]);

  useEffect(() => {
    return () => {
      if (qrImageUrl) URL.revokeObjectURL(qrImageUrl);
    };
  }, [qrImageUrl]);

  const joinUrl =
    currentPlace?.qrJoinUrl ||
    (currentPlace?.qrToken ? `${window.location.origin}/join/${currentPlace.qrToken}` : '');

  const providerName = currentPlace?.createdByName || 'QFlow Provider';
  const placeName = currentPlace?.name || 'Place';

  const sanitizeFilename = (str) =>
    (str || 'qflow')
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'qflow';

  const handleDownloadPoster = async () => {
    if (!currentPlace?.id) return;
    setDownloading(true);
    try {
      const response = await placeService.downloadQrPoster(currentPlace.id);
      const url = URL.createObjectURL(new Blob([response.data], { type: 'image/png' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `${sanitizeFilename(placeName)}-${sanitizeFilename(providerName)}-qr.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      toast.success('QR Poster downloaded!');
    } catch (err) {
      console.error('Failed to download QR poster:', err);
      toast.error('Failed to download QR poster.');
    } finally {
      setDownloading(false);
    }
  };

  const handlePrint = async () => {
    if (!currentPlace?.id) return;
    try {
      const response = await placeService.downloadQrPoster(currentPlace.id);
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
            <title>${placeName} - QR Code</title>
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
      console.error('Failed to print QR poster:', err);
      toast.error('Could not prepare poster for printing.');
    }
  };

  const handleCopyLink = async () => {
    if (!joinUrl) return;
    try {
      await navigator.clipboard.writeText(joinUrl);
      setCopied(true);
      toast.success('Scan link copied!');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Could not copy link.');
    }
  };

  const handleRegenerate = async () => {
    if (!currentPlace?.id) return;
    const confirmed = window.confirm(
      'Regenerate QR code? Previously printed QR codes for this place will stop working.'
    );
    if (!confirmed) return;
    setRegenerating(true);
    try {
      const response = await placeService.regenerateQr(currentPlace.id);
      setCurrentPlace(response.data);
      if (onPlaceUpdated) onPlaceUpdated(response.data);
      await loadQr(currentPlace.id);
      toast.success('New QR code generated!');
    } catch (err) {
      console.error('Failed to regenerate QR:', err);
      toast.error('Failed to regenerate QR code.');
    } finally {
      setRegenerating(false);
    }
  };

  return (
    <Modal show={show} onHide={onHide} centered className="pqr-modal">
      <Modal.Header closeButton className="pqr-modal-header">
        <Modal.Title className="d-flex align-items-center gap-2 fs-5">
          <FaQrcode className="text-primary" />
          <span>Place QR Code</span>
        </Modal.Title>
      </Modal.Header>
      <Modal.Body className="pqr-modal-body">
        {currentPlace && (
          <div className="pqr-poster-preview">
            <div className="pqr-banner">
              <div className="pqr-brand">QFlow</div>
              <div className="pqr-tagline">Scan to Join Queue</div>
            </div>

            <div className="pqr-meta">
              <h4 className="pqr-place-name">
                <FaStore className="me-2 text-primary" />
                {placeName}
              </h4>
              <div className="pqr-provider-line">
                <FaUserTie className="me-1" />
                <span>Provider: <strong>{providerName}</strong></span>
              </div>
              {currentPlace.address && (
                <div className="pqr-address">{currentPlace.address}</div>
              )}
            </div>

            <div className="pqr-code-box">
              {loading ? (
                <div className="pqr-state">
                  <Spinner animation="border" variant="primary" />
                  <span className="small text-muted mt-2">Generating QR code...</span>
                </div>
              ) : error ? (
                <Alert variant="danger" className="mb-0 small">{error}</Alert>
              ) : qrImageUrl ? (
                <img src={qrImageUrl} alt={`QR Code for ${placeName}`} className="pqr-image" />
              ) : null}
            </div>

            {currentPlace.qrToken && (
              <div className="mt-2">
                <Badge bg="light" text="dark" className="pqr-code-pill">
                  CODE: {currentPlace.qrToken}
                </Badge>
              </div>
            )}

            <p className="pqr-hint mb-0 mt-2">
              Customers can scan this QR with any phone camera, fill their details, and get a live token.
            </p>
          </div>
        )}

        {joinUrl && (
          <div className="pqr-link-bar mt-3">
            <span className="pqr-link-text" title={joinUrl}>{joinUrl}</span>
            <div className="d-flex gap-1">
              <Button size="sm" variant="outline-secondary" onClick={handleCopyLink} title="Copy link">
                {copied ? <FaCheck className="text-success" /> : <FaCopy />}
              </Button>
              <Button
                size="sm"
                variant="outline-primary"
                as="a"
                href={currentPlace?.qrToken ? `/join/${currentPlace.qrToken}` : joinUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Open customer scan page"
              >
                <FaExternalLinkAlt />
              </Button>
            </div>
          </div>
        )}
      </Modal.Body>
      <Modal.Footer className="pqr-modal-footer">
        <Button
          variant="outline-secondary"
          size="sm"
          onClick={handleRegenerate}
          disabled={regenerating || loading}
          className="me-auto"
        >
          {regenerating ? <Spinner size="sm" animation="border" /> : <><FaSyncAlt className="me-1" /> Regenerate</>}
        </Button>
        <Button variant="outline-dark" size="sm" onClick={handlePrint} disabled={loading || !qrImageUrl}>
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

export default PlaceQRCodeModal;
