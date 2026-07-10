import * as yup from 'yup';
import { isValidPhoneNumber } from 'react-phone-number-input';

const EMAIL_REGEX =
  /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/;

const addressItemSchema = yup.object().shape({
  streetLine1: yup
    .string()
    .transform((v) => (v == null ? '' : String(v).trim()))
    .optional()
    .default(''),
  streetLine2: yup
    .string()
    .transform((v) => (v == null ? '' : String(v).trim()))
    .default(''),
  zip: yup
    .string()
    .transform((v) => (v == null ? '' : String(v).trim()))
    .optional()
    .default(''),
  city: yup.number().optional().nullable(),
});

const CustomerValidationSchema = yup.object().shape({
  firstName: yup.string().required('First Name is Required!'),
  email: yup
    .string()
    .transform((value) => (typeof value === 'string' ? value.trim() : value))
    .matches(EMAIL_REGEX, {
      message: 'Please enter a valid email address',
      excludeEmptyString: true,
    }),
  mobileNumber: yup
    .string()
    .required('Mobile number is Required!')
    .test('is-valid-phone', 'Invalid phone number', (value) =>
      value ? isValidPhoneNumber(value) : false,
    ),
  addresses: yup.array().of(addressItemSchema).optional(),
});

export default CustomerValidationSchema;
