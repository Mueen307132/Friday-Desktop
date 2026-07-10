import * as yup from 'yup';

const ProfileValidationScema = yup.object().shape({
  name: yup.string().required('First Name is Required!'),
  surName: yup.string().required('Last Name is Required!'),
  stores: yup.array().min(1, 'Store is required').required('Store is required'),
  phoneNumber: yup
    .string()
    .min(5, 'Phone number is Required!')
    .required('Phone number is Required!'),
  address: yup.string().required('Address is Required'),
  type: yup.number().required('Please Select Employee Type'),
  title: yup.number().required('Please Select Title'),
  email: yup
    .string()
    .required('Please enter Email')
    .email('Please Enter Valid Email')
    .matches(
      /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|.(".+"))@((\[[0-9]{1,}\.[0-9]{1,}\.[0-9]{1,}\.[0-9]{1,}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{1,}))$/,
      'Invalid email',
    ),
  annualSalary: yup.number().when('payType', {
    is: (payType: number) => payType === 1,
    then: () =>
      yup
        .number()
        .required('Annual Salary Is Required')
        .positive()
        .integer()
        .typeError('Annual Salary is required.'),
    otherwise: () => yup.number().notRequired(),
  }),
  monthlySalary: yup.number().when('payType', {
    is: (payType: number) => payType === 1,
    then: () =>
      yup.number().when('payDetail', {
        is: (payDetail: number) => payDetail === 1,
        then: () =>
          yup
            .number()
            .required('Monthly Salary Is Required')
            .positive()
            .integer()
            .typeError('Monthly Salary is required.'),
        otherwise: () => yup.number().notRequired(),
      }),

    otherwise: () => yup.number().notRequired(),
  }),
  primaryRole: yup.string().required('Primary Role is Required'),
  nic: yup
    .string()
    .required(`NIC is required`)
    .min(1, 'NIC is Required')
    .min(13, 'NIC must be at least 13 characters')
    .max(13, 'NIC must be at most 13 characters')
    .matches(/^[0-9]+$/, 'NIC can only contain digits'),
  payType: yup.string().required(`Pay Type is Required`),
  hiringDate: yup.string().required(`Hiring Date is Required`),
  weeklySalary: yup.number().when('payType', {
    is: (payType: number) => Number(payType) === 1,
    then: () =>
      yup.number().when('payDetail', {
        is: (payDetail: number) => payDetail === 0,
        then: () =>
          yup
            .number()
            .required('Weekly Salary is required.')
            .positive()
            .integer()
            .typeError('Weekly Salary is required.'),
        otherwise: () => yup.number().notRequired(),
      }),

    otherwise: () => yup.number().notRequired(),
  }),
  totalHours: yup
    .number()
    .positive('Hours must be positive.')
    .typeError('Hours are required')
    .required('Hours are required'),
  hourlyRate: yup.number().when('payType', {
    is: (payType: number) => payType === 0,
    then: () =>
      yup
        .number()
        .required('Hourly Rate is required.')
        .positive('Hourly Rate is Required')
        .integer('Hourly Rate is Required')
        .typeError('Hourly Rate is required.'),
    otherwise: () => yup.number().notRequired(),
  }),
  pin: yup.string().required(`Pin Is Required`).min(4).max(4),
});

export default ProfileValidationScema;
