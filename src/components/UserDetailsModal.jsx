import React, { useState, useEffect, useCallback } from 'react';
import { Modal, Button, Spinner, Alert, Badge } from 'react-bootstrap';
import { FaUser, FaInfoCircle, FaEye, FaEyeSlash, FaPhone, FaEnvelope, FaClock } from 'react-icons/fa';
import axiosInstance from '../utils/axiosInstance';
import './UserDetailsModal.css';
import { getShortTokenId } from '../utils/tokenUtils';

const UserDetailsModal = ({ show, onHide, queueId, tokenId }) => {
  const [userDetails, setUserDetails] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchUserDetails = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axiosInstance.get(
        `/queues/${queueId}/token/${tokenId}/user-details`
      );
      setUserDetails(response.data);
    } catch (err) {
      setError('Failed to fetch user details');
      console.error('Error fetching user details:', err);
    } finally {
      setLoading(false);
    }
  }, [queueId, tokenId]);

  useEffect(() => {
    if (show && tokenId) {
      fetchUserDetails();
    }
  }, [show, tokenId, fetchUserDetails]);

  return (
   <Modal show={show} onHide={onHide} size="lg" className="user-details-modal">
      <Modal.Header closeButton>
        <Modal.Title>
          <FaUser className="me-2" />
          User Details for Token {getShortTokenId(tokenId)}
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {loading ? (
          <div className="text-center">
            <Spinner animation="border" variant="primary" />
            <p>Loading user details...</p>
          </div>
        ) : error ? (
          <Alert variant="danger">
            <FaInfoCircle className="me-2" />
            {error}
          </Alert>
        ) : userDetails ? (
          <div>
            <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
              <div>
                <h5 className="mb-1">{userDetails.userName || 'Customer'}</h5>
                <div className="d-flex align-items-center gap-2 flex-wrap">
                  {userDetails.entrySource === 'QR_GUEST' && (
                    <Badge bg="info" text="dark">QR Guest</Badge>
                  )}
                  {userDetails.entrySource === 'MANUAL' && (
                    <Badge bg="secondary">Walk-in (Manual)</Badge>
                  )}
                  {(!userDetails.entrySource || userDetails.entrySource === 'APP') && (
                    <Badge bg="primary">App User</Badge>
                  )}
                  {userDetails.status && (
                    <Badge bg={userDetails.status === 'IN_SERVICE' ? 'success' : userDetails.status === 'WAITING' ? 'warning' : 'secondary'}>
                      {userDetails.status}
                    </Badge>
                  )}
                </div>
              </div>
              <span className={`badge ${userDetails.detailsVisible ? 'bg-success' : 'bg-secondary'}`}>
                {userDetails.detailsVisible ? <FaEye /> : <FaEyeSlash />}
                {userDetails.detailsVisible ? ' Details Visible' : ' Details Private'}
              </span>
            </div>

            {(userDetails.phone || userDetails.email || userDetails.issuedAt) && (
              <div className="mb-3 p-3 bg-light rounded border">
                {userDetails.phone && (
                  <div className="d-flex align-items-center gap-2 mb-2">
                    <FaPhone className="text-primary" />
                    <span className="fw-semibold">Mobile:</span>
                    <a href={`tel:${userDetails.phone}`} className="text-decoration-none">{userDetails.phone}</a>
                  </div>
                )}
                {userDetails.email && (
                  <div className="d-flex align-items-center gap-2 mb-2">
                    <FaEnvelope className="text-primary" />
                    <span className="fw-semibold">Email:</span>
                    <a href={`mailto:${userDetails.email}`} className="text-decoration-none">{userDetails.email}</a>
                  </div>
                )}
                {userDetails.issuedAt && (
                  <div className="d-flex align-items-center gap-2">
                    <FaClock className="text-muted" />
                    <span className="fw-semibold">Issued At:</span>
                    <span>{new Date(userDetails.issuedAt).toLocaleString()}</span>
                  </div>
                )}
              </div>
            )}
            
            {userDetails.detailsVisible ? (
              <div>
                {userDetails.purpose && (
                  <div className="mb-3">
                    <h6>Purpose</h6>
                    <p>{userDetails.purpose}</p>
                  </div>
                )}
                
                {userDetails.condition && (
                  <div className="mb-3">
                    <h6>Condition</h6>
                    <p>{userDetails.condition}</p>
                  </div>
                )}
                
                {userDetails.notes && (
                  <div className="mb-3">
                    <h6>Notes</h6>
                    <p>{userDetails.notes}</p>
                  </div>
                )}
                
                {userDetails.customFields && Object.keys(userDetails.customFields).length > 0 && (
                  <div className="mb-3">
                    <h6>Additional Information</h6>
                    {Object.entries(userDetails.customFields).map(([key, value]) => (
                      <div key={key} className="d-flex justify-content-between border-bottom py-2">
                        <span className="fw-semibold">{key}:</span>
                        <span>{value}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <Alert variant="info">
                <FaInfoCircle className="me-2" />
                User has chosen to keep their details private.
              </Alert>
            )}
          </div>
        ) : null}
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={onHide}>
          Close
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

export default UserDetailsModal;