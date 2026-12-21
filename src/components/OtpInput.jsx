// src/components/OtpInput.jsx
import { useEffect, useRef } from 'react';

const OtpInput = ({ otp, setOtp, autoSubmit, onSubmit }) => {
  const inputs = useRef([]);
  const lastSubmittedRef = useRef('');

  const handleChange = (value, index) => {
    if (!/^\d?$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    if (value && index < 5) inputs.current[index + 1]?.focus();
  };

  const handlePaste = (e) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    const next = ['', '', '', '', '', ''];
    for (let i = 0; i < pasted.length; i++) {
      next[i] = pasted[i];
    }
    setOtp(next);
    const focusIndex = Math.min(pasted.length, 5);
    inputs.current[focusIndex]?.focus();
  };

  const handleKeyDown = (e, index) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputs.current[index - 1]?.focus();
    } else if (e.key === 'Enter' && onSubmit) {
      e.preventDefault();
      onSubmit(otp.join(''));
    }
  };

  useEffect(() => {
    inputs.current[0]?.focus();
  }, []);

  useEffect(() => {
    const code = otp.join('');
    if (code.length < 6) {
      lastSubmittedRef.current = '';
      return;
    }
    if (autoSubmit && code !== lastSubmittedRef.current) {
      lastSubmittedRef.current = code;
      autoSubmit(code);
    }
  }, [otp, autoSubmit]);

  return (
    <div className="d-flex gap-2 justify-content-center" onPaste={handlePaste}>
      {otp.map((value, i) => (
        <input
          key={i}
          maxLength="1"
          value={value}
          type="text"
          inputMode="numeric"
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          aria-label={`OTP digit ${i + 1}`}
          ref={(el) => (inputs.current[i] = el)}
          onChange={(e) => handleChange(e.target.value, i)}
          onKeyDown={(e) => handleKeyDown(e, i)}
          className="form-control text-center"
          style={{ width: '3rem', height: '3rem', fontSize: '1.5rem' }}
        />
      ))}
    </div>
  );
};

export default OtpInput;