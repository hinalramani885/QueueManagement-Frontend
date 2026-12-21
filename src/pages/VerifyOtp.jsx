//src/pages/VerifyOtp.jsx
import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import AuthFormWrapper from '../components/AuthFormWrapper';
import passwordAxios from '../utils/passwordAxios';
import { toast } from 'react-toastify';
import OtpInput from '../components/OtpInput';
import './VerifyOtp.css';

const extractErrorMessage = (err, fallback) => {
  const data = err?.response?.data;
  if (typeof data === 'string' && data.trim()) return data;
  if (data?.message) return data.message;
  return err?.message || fallback;
};

const VerifyOtp = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const email = location.state?.email;
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [timer, setTimer] = useState(60);
  const [resending, setResending] = useState(false);
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    if (!email) {
      navigate('/forgot-password', { replace: true });
    }
  }, [email, navigate]);

  useEffect(() => {
    if (timer <= 0) return undefined;
    const countdown = setInterval(() => {
      setTimer((t) => (t <= 1 ? 0 : t - 1));
    }, 1000);
    return () => clearInterval(countdown);
  }, [timer]);

  const handleResend = async () => {
    if (!email) return;
    try {
      setResending(true);
      await passwordAxios.post('/forgot', { email });
      toast.success('OTP resent!');
      setOtp(['', '', '', '', '', '']);
      setTimer(60);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Resend failed'));
    } finally {
      setResending(false);
    }
  };

  const handleVerify = useCallback(async (finalOtp) => {
    if (!email || verifying) return;
    if (!/^\d{6}$/.test(finalOtp)) {
      toast.error('Please enter the 6-digit OTP');
      return;
    }
    try {
      setVerifying(true);
      await passwordAxios.post('/verify-otp', { email, otp: finalOtp });
      toast.success('OTP verified!');
      navigate('/reset-password', { state: { email } });
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Invalid OTP'));
    } finally {
      setVerifying(false);
    }
  }, [email, navigate, verifying]);

  const otpValue = otp.join('');

  return (
    <AuthFormWrapper title="Verify OTP">
      <form
        className="verify-otp-container"
        onSubmit={(e) => {
          e.preventDefault();
          handleVerify(otpValue);
        }}
      >
        <p className="text-center text-muted">
          Enter the OTP sent to {email ? <strong>{email}</strong> : 'your email'}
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
          disabled={verifying || otpValue.length !== 6}
        >
          {verifying ? 'Verifying...' : 'Verify OTP'}
        </button>
        <div className="text-center mt-3">
          {timer > 0 ? (
            <span className="text-muted">Resend OTP in {timer}s</span>
          ) : (
            <button type="button" className="btn btn-link p-0" onClick={handleResend} disabled={resending}>
              {resending ? 'Resending...' : 'Resend OTP'}
            </button>
          )}
        </div>
      </form>
    </AuthFormWrapper>
  );
};

export default VerifyOtp;