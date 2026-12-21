//src/pages/ForgotPassword.jsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AuthFormWrapper from '../components/AuthFormWrapper';
import passwordAxios from '../utils/passwordAxios';
import { toast } from 'react-toastify';
import './ForgotPassword.css';

const extractErrorMessage = (err, fallback) => {
  const data = err?.response?.data;
  if (typeof data === 'string' && data.trim()) return data;
  if (data?.message) return data.message;
  return err?.message || fallback;
};

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedEmail = email.trim().toLowerCase();
    setSubmitting(true);
    try {
      await passwordAxios.post('/forgot', { email: trimmedEmail });
      toast.success('OTP sent to your email!');
      navigate('/verify-otp', { state: { email: trimmedEmail } });
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to send OTP'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthFormWrapper title="Forgot Password">
       <div className="forgot-password-container">
      <form onSubmit={handleSubmit}>
        <div className="mb-3">
         <label className="form-label">Email</label>
          <input
            type="email"
            className="form-control"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder='Enter Your Email Here'
            required
          />
        </div>
        <button className="btn btn-primary w-100" type="submit" disabled={submitting}>
          {submitting ? 'Sending OTP...' : 'Send OTP'}
        </button>
      </form>
      </div>
    </AuthFormWrapper>
  );
};

export default ForgotPassword;
