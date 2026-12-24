import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import "./Footer.css";
import { SUPPORT_EMAIL } from "../config";

const Footer = () => {
  const [showBackToTop, setShowBackToTop] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setShowBackToTop(window.scrollY > 400);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="footer-section">
      <div className="footer-container">
        {/* Brand Section */}
        <div className="footer-brand">
          <Link to="/" className="qf-brand footer-brand-link d-inline-flex align-items-center" aria-label="QFlow home">
            <span className="qf-brand-mark">
              <img src="/qflow-mark.png" alt="" width="46" height="35" />
            </span>
            <span className="qf-brand-text">Q<span>Flow</span></span>
          </Link>
          <p className="brand-tagline">
            Making your waiting experience simple, smart, and seamless.
          </p>
          <p className="brand-description">Join queues, track wait times, and get notified when it's your turn.</p>

        </div>

        {/* Quick Links Section */}
        <div className="footer-links">
          <h4>Quick Links</h4>
          <ul>
            <li><Link to="/about">About Us</Link></li>
            <li><Link to="/how-to-use">How to Use</Link></li>
            <li><Link to="/documentation">Documentation</Link></li>
            <li><Link to="/legal">Privacy Policy</Link></li>
          </ul>
        </div>

        {/* Contact & Follow Us Section */}
        <div className="footer-contact">
          <h4>Contact Us</h4>
          <div className="contact-info">
            <a href={`mailto:${SUPPORT_EMAIL}`} className="contact-link">
              <i className="fas fa-envelope"></i> {SUPPORT_EMAIL}
            </a>
            {/* <span className="contact-phone">
              <i className="fas fa-phone-alt"></i> +1 (555) 123-4567
            </span> */}
          </div>
        </div>
      </div>

      <div className="footer-bottom">
        <p>&copy; {new Date().getFullYear()} <strong>QFlow</strong>. All rights reserved.</p>
        <small>Crafted with ❤️ for a smoother queuing experience.</small>
      </div>

      {showBackToTop && (
        <button className="back-to-top" onClick={scrollToTop} aria-label="Back to top">
          ↑
        </button>
      )}
    </footer>
  );
};

export default Footer;