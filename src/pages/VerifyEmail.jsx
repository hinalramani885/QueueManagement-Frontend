// src/pages/VerifyEmail.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { useDispatch } from 'react-redux';
import { useLocation, useNavigate } from 'react-router-dom';
import AuthFormWrapper from '../components/AuthFormWrapper';
import OtpInput from '../components/OtpInput';
import { toast } from 'react-toastify';
import { loginSuccess } from '../redux/authSlice';
import axiosInstance from '../utils/axiosInstance';
import './VerifyEmail.css';

const dashboardForRole = (role) => {
  switch (role) {
    case 'ADMIN':
      return '/admin/dashboard';
    case 'PROVIDER':
      return '/provider/queues';
    case 'USER':
      return '/user/dashboard';
    default:
      return '/';
  }
};

const VerifyEmail = () => {
  const dispatch = useDispatch();
  const location = useLocation();
  const navigate = useNavigate();
  const email = location.state?.email;
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [timer, setTimer] = useState(60);
  const [resending, setResending] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!email) {
      navigate('/register', { replace: true });
    }
  }, [email, navigate]);

  useEffect(() => {
    if (timer <= 0) return undefined;
    const countdown = setInterval(() => {
      setTimer((t) => (t <= 1 ? 0 : t - 1));
    }, 1000);
    return () => clearInterval(countdown);
  }, [timer]);

  const handleVerify = useCallback(async (otpValue) => {
    if (!email || submitting) return;
    if (!/^\d{6}$/.test(otpValue)) {
      toast.error('Please enter the 6-digit OTP');
      return;
    }
    setSubmitting(true);
    try {
      const response = await axiosInstance.post('/auth/verify-email', { email, otp: otpValue });
      const data = response?.data;
      if (data?.token && data?.role) {
        dispatch(
          loginSuccess({
            token: data.token,
            role: data.role,
            userId: data.userId,
            name: data.name,
            phoneNumber: data.phoneNumber,
            profileImageUrl: data.profileImageUrl || null,
            placeId: data.placeId || null,
            isVerified: data.isVerified ?? true,
            preferences: data.preferences || {
              emailNotifications: true,
              pushNotifications: true,
              darkMode: false,
              favoritePlaceIds: [],
            },
            ownedPlaceIds: data.ownedPlaceIds || [],
          })
        );
        toast.success(`Email verified! Welcome to QFlow, ${data.name}!`);
        navigate(dashboardForRole(data.role), { replace: true });
      } else {
        toast.success('Email verified! You can now log in.');
        navigate('/login', { replace: true });
      }
    } catch (err) {
      toast.error(err?.message || 'Verification failed');
      setSubmitting(false); // allow retry on failure
    }
  }, [dispatch, email, navigate, submitting]);

  const handleResend = async () => {
    setResending(true);
    try {
      await axiosInstance.post(`/auth/resend-verification?email=${encodeURIComponent(email)}`);
      toast.success('OTP resent!');
      setOtp(['', '', '', '', '', '']);
      setTimer(60);
    } catch (err) {
      toast.error(err?.message || 'Resend failed');
    } finally {
      setResending(false);
    }
  };

  const otpValue = otp.join('');

  return (
    <AuthFormWrapper title="Verify Your Email">
      <form
        className="verify-email-container"
        onSubmit={(e) => {
          e.preventDefault();
          handleVerify(otpValue);
        }}
      >
        <p>
          We've sent a 6‑digit code to <strong>{email}</strong>. Enter it below.
        </p>
        <OtpInput
          otp={otp}
          setOtp={setOtp}
          autoSubmit={handleVerify}
          onSubmit={handleVerify}
        />
        <button
          type="submit"
          className="btn btn-primary w-100 mt-4"
          disabled={submitting || otpValue.length !== 6}
        >
          {submitting ? 'Verifying...' : 'Verify Email'}
        </button>
        <div className="text-center mt-3">
          {timer > 0 ? (
            <span className="text-muted">Resend OTP in {timer}s</span>
          ) : (
            <button
              type="button"
              className="btn btn-link p-0"
              onClick={handleResend}
              disabled={resending}
            >
              {resending ? 'Resending...' : 'Resend OTP'}
            </button>
          )}
        </div>
      </form>
    </AuthFormWrapper>
  );
};

export default VerifyEmail;