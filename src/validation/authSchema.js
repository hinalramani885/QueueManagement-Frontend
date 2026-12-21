import * as Yup from 'yup';

export const MOBILE_REGEX = /^[6-9]\d{9}$/;
export const MOBILE_ERROR_MESSAGE = 'Phone number must be a valid 10-digit number starting with 6, 7, 8, or 9';

export const TRUSTED_DOMAINS = [
  'gmail.com',
  'yahoo.com',
  'outlook.com',
  'hotmail.com',
  'protonmail.com',
  'zoho.com',
  'icloud.com',
];

export const registerSchema = Yup.object().shape({
  name: Yup.string()
    .min(2, 'Name must be at least 2 characters')
    .required('Name is required'),
  email: Yup.string()
    .trim()
    .email('Invalid email address')
    .required('Email is required')
    .test('is-trusted-domain', 'Only trusted email providers (gmail, yahoo, outlook, hotmail, protonmail, zoho, icloud) are allowed.', (value) => {
      if (!value) return false;
      const domain = value.trim().split('@')[1]?.toLowerCase();
      return !!domain && TRUSTED_DOMAINS.includes(domain);
    }),
  phoneNumber: Yup.string()
    .matches(MOBILE_REGEX, MOBILE_ERROR_MESSAGE)
    .required('Phone number is required'),
  password: Yup.string()
    .min(8, 'Password must be at least 8 characters')
    .matches(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).*$/,
      'Password must contain at least one uppercase letter, one lowercase letter, and one number'
    )
    .required('Password is required'),
  role: Yup.string()
    .oneOf(['USER', 'PROVIDER', 'ADMIN'], 'Invalid role')
    .required('Role is required'),
});

export const loginSchema = Yup.object().shape({
  email: Yup.string().email('Invalid email').required('Email is required'),
  password: Yup.string().required('Password is required'),
});