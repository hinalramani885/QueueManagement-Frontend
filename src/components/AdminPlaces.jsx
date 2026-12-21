import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useLocation } from 'react-router-dom';
import { fetchAllAdminPlaces, fetchProviderPlaces, deletePlace } from '../redux/placeSlice';
import { Card, Button, Spinner, Alert, Row, Col, Modal, FormControl, InputGroup, Form } from 'react-bootstrap';
import { FaPlus, FaEdit, FaTrash, FaBuilding, FaInfoCircle, FaSearch, FaStar, FaQrcode } from 'react-icons/fa';
import { toast } from 'react-toastify';
import './AdminPlaces.css'; // The new CSS file for the enhanced design
import CreatorBadge from './catalog/CreatorBadge';
import CreatorFilter from './catalog/CreatorFilter';
import PlaceQRCodeModal from './PlaceQRCodeModal';
import { apiErrorMessage, creatorRole, editPlacePath, filterByCreator, newPlacePath, servicesPath } from '../utils/catalog';

/**
 * Places list shared by ADMIN (/admin/places: all places they own, including provider-created ones)
 * and PROVIDER (/provider/places: places they created or are assigned to).
 */

const AdminPlaces = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const location = useLocation();
    const { items: places, loading, error } = useSelector((state) => state.places);
    const { token, role, id: userId, name: userName } = useSelector((state) => state.auth);
    const isAdmin = role === 'ADMIN';
    const [creatorFilter, setCreatorFilter] = useState('ALL');

    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [placeToDelete, setPlaceToDelete] = useState(null);
    const [qrPlace, setQrPlace] = useState(null);
    const [showQrModal, setShowQrModal] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        if (token && role === 'ADMIN') {
            dispatch(fetchAllAdminPlaces());
        } else if (token && role === 'PROVIDER') {
            dispatch(fetchProviderPlaces());
        }
    }, [dispatch, token, role]);

    // Automatically open the newly generated QR code modal right after a place is created
    useEffect(() => {
        if (location.state?.newPlaceQr) {
            const newPlace = {
                ...location.state.newPlaceQr,
                createdByName: location.state.newPlaceQr.createdByName || userName || 'Provider',
            };
            setQrPlace(newPlace);
            setShowQrModal(true);
            navigate(location.pathname, { replace: true, state: {} });
        }
    }, [location.state, location.pathname, navigate, userName]);

    const handleOpenQr = (place) => {
        setQrPlace({
            ...place,
            createdByName: place.createdByName || (!isAdmin && place.createdBy === userId ? userName : 'Provider'),
        });
        setShowQrModal(true);
    };

    const handlePlaceQrUpdated = (updatedPlace) => {
        setQrPlace(updatedPlace);
        if (isAdmin) {
            dispatch(fetchAllAdminPlaces());
        } else {
            dispatch(fetchProviderPlaces());
        }
    };

    const handleEditPlace = (placeId) => {
        navigate(editPlacePath(role, placeId));
    };

    const handleDeletePlace = (place) => {
        setPlaceToDelete(place);
        setShowDeleteModal(true);
    };

    const confirmDeletePlace = async () => {
        try {
            await dispatch(deletePlace(placeToDelete.id)).unwrap();
            toast.success('Place deleted successfully!');
            setShowDeleteModal(false);
            setPlaceToDelete(null);
        } catch (error) {
            toast.error(`Failed to delete place: ${apiErrorMessage(error)}`);
        }
    };

    const handleManageServices = (placeId) => {
        navigate(servicesPath(role, placeId));
    };

    const searched = places.filter(place =>
        (place.name || '').toLowerCase().includes(searchQuery.toLowerCase())
    );
    const filteredPlaces = isAdmin ? filterByCreator(searched, creatorFilter) : searched;
    const creatorCounts = {
        ALL: searched.length,
        ADMIN: searched.filter((p) => creatorRole(p) === 'ADMIN').length,
        PROVIDER: searched.filter((p) => creatorRole(p) === 'PROVIDER').length,
    };

    if (loading) {
        return (
            <div className="d-flex justify-content-center align-items-center vh-100">
                <Spinner animation="border" role="status" className="text-primary">
                    <span className="visually-hidden">Loading places...</span>
                </Spinner>
            </div>
        );
    }

    if (error) {
        return (
            <div className="container mt-5">
                <Alert variant="danger" className="text-center">
                    <FaInfoCircle className="me-2" />
                    Error loading places: {apiErrorMessage(error)}
                </Alert>
            </div>
        );
    }

    return (
        <div className="container-fluid py-5 ql-ap-container">
            <header className="mb-5 d-flex flex-column flex-md-row justify-content-between align-items-center">
                <div className="mb-3 mb-md-0">
                    <h1 className="mb-1 ql-ap-heading">My Places</h1>
                    <p className="text-muted mb-0 small">
                        {isAdmin
                            ? 'All places across the platform, with creator details and QR codes.'
                            : 'Only places you created or that are assigned to you.'}
                    </p>
                </div>
                <div className="d-flex flex-column flex-sm-row gap-3 w-100 w-md-auto">
                    <InputGroup className="flex-grow-1">
                        <InputGroup.Text className="ql-ap-search-icon-bg">
                            <FaSearch className="ql-ap-search-icon" />
                        </InputGroup.Text>
                        <FormControl
                            placeholder="Search places..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="ql-ap-search-input"
                        />
                    </InputGroup>
                    <Button onClick={() => navigate(newPlacePath(role))} className="ql-ap-btn-add-place">
                        <FaPlus className="me-2" /> Add New Place
                    </Button>
                </div>
            </header>

            {isAdmin && places.length > 0 && (
                <div className="mb-4">
                    <CreatorFilter value={creatorFilter} onChange={setCreatorFilter} counts={creatorCounts} />
                </div>
            )}

            {places.length === 0 ? (
                <div className="ql-ap-empty-state-card text-center py-5 shadow-sm">
                    <FaInfoCircle size={40} className="mb-3 ql-ap-empty-state-icon" />
                    <h4 className="fw-bold">No Places Found</h4>
                    <p className="text-muted">
                        {isAdmin
                            ? "You haven't added any places yet. Get started by creating your first one!"
                            : 'Add your business place (name, address, opening hours). It is linked to your account, and then you can add its services and open queues.'}
                    </p>
                    <Button onClick={() => navigate(newPlacePath(role))} variant="primary" className="mt-3">
                        <FaPlus className="me-2" /> Create First Place
                    </Button>
                </div>
            ) : filteredPlaces.length === 0 ? (
                <Alert variant="info" className="text-center">No places match this filter.</Alert>
            ) : (
                <Row xs={1} md={2} lg={3} className="g-4">
                    {filteredPlaces.map((place) => (
                        <Col key={place.id}>
                            <Card className="ql-ap-place-card h-100 shadow-lg">
                                <div className="ql-ap-card-img-container">
                                    <Card.Img
                                        variant="top"
                                        src={place.imageUrls?.[0] || 'https://via.placeholder.com/400x250?text=No+Image'}
                                        alt={`Image of ${place.name}`}
                                        className="ql-ap-card-img-top"
                                    />
                                    <div className={`ql-ap-place-status-badge ${place.isActive ? 'active' : 'inactive'}`}>
                                        {place.isActive ? 'Active' : 'Inactive'}
                                    </div>
                                </div>
                                <Card.Body className="d-flex flex-column">
                                    <div className="d-flex justify-content-between align-items-start mb-2">
                                        <Card.Title className="mb-0">{place.name}</Card.Title>
                                        {place.rating !== undefined && (
                                            <span className="ql-ap-place-rating d-flex align-items-center">
                                                <FaStar className="me-1 text-warning" /> {place.rating.toFixed(1)}
                                            </span>
                                        )}
                                    </div>
                                    <Card.Text className="text-muted small">
                                        <FaBuilding className="me-1" />
                                        {place.address}
                                    </Card.Text>
                                    <div className="mb-2 d-flex align-items-center gap-2 small">
                                        <span className="text-muted">Created by</span>
                                        {!isAdmin && place.createdBy === userId
                                            ? <span className="fw-semibold">You</span>
                                            : <CreatorBadge item={place} />}
                                    </div>
                                    <Card.Text className="flex-grow-1 mb-3 ql-ap-card-description">
                                        {place.description}
                                    </Card.Text>
                                    <div className="mt-auto d-grid gap-2">
                                        <div className="d-flex gap-2">
                                            <Button
                                                variant="primary"
                                                onClick={() => handleOpenQr(place)}
                                                className="flex-fill"
                                            >
                                                <FaQrcode className="me-1" /> QR Code
                                            </Button>
                                            <Button
                                                variant="dark"
                                                onClick={() => handleManageServices(place.id)}
                                                className="flex-fill ql-ap-btn-manage-services"
                                            >
                                                Manage Services
                                            </Button>
                                        </div>
                                        <div className="d-flex gap-2">
                                            <Button
                                                variant="outline-secondary"
                                                onClick={() => handleEditPlace(place.id)}
                                                className="flex-fill ql-ap-btn-action"
                                            >
                                                <FaEdit className="me-1" /> Edit
                                            </Button>
                                            <Button
                                                variant="outline-danger"
                                                onClick={() => handleDeletePlace(place)}
                                                className="flex-fill ql-ap-btn-action"
                                            >
                                                <FaTrash className="me-1" /> Delete
                                            </Button>
                                        </div>
                                    </div>
                                </Card.Body>
                            </Card>
                        </Col>
                    ))}
                </Row>
            )}

            <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} centered>
                <Modal.Header closeButton>
                    <Modal.Title className="text-danger">Confirm Deletion</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <p>Are you sure you want to delete <strong>{placeToDelete?.name}</strong>?</p>
                    <p className="text-danger fw-bold">This action is permanent and cannot be undone.</p>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowDeleteModal(false)}>
                        Cancel
                    </Button>
                    <Button variant="danger" onClick={confirmDeletePlace}>
                        Delete Permanently
                    </Button>
                </Modal.Footer>
            </Modal>

            <PlaceQRCodeModal
                show={showQrModal}
                onHide={() => setShowQrModal(false)}
                place={qrPlace}
                onPlaceUpdated={handlePlaceQrUpdated}
            />
        </div>
    );
};

export default AdminPlaces;