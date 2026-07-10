const APP_ROUTES = {
  // PUBLIC ROUTES
  publicWildcard: '/public/*',
  public: '/public',

  // AUTH
  login: '/login',
  terminalLogin: '/terminal-login',

  // PROTECTED ROUTES
  protectedWildcard: '/protected/*',
  protected: '/protected',
  initial: '/',

  // EMPLOYEE
  employeeLogin: '/employee/login',
  employeeLoginFull: '/protected/employee/login',

  // MENU
  menuWildCard: '/menu/*',
  menu: '/menu',
  menuFullPath: '/protected/menu',
  advanceOrders: '/advance-orders',
  advanceOrdersFull: '/protected/advance-orders',
  variantAndModifer: '/variant-modifier',
  variantAndModiferFull: '/menu/variant-modifier',
  variantAndModiferFullProtected: '/protected/menu/variant-modifier',
  parkList: '/parked-order',
  parkListfullPath: '/protected/parked-order/',

  // SETTINGS
  settings: '/settings',
  settingsFull: '/protected/settings',

  // ORDER
  payOrder: '/pay-order',
  payOrderFull: '/protected/pay-order',
  orderStatus: '/order/status',
  orderStatusFull: '/protected/order/status',

  // PRINT
  printReciept: '/print-reciept',
  printRecieptFull: '/protected/print-reciept',

  // CUSTOMER
  customer: '/customer',
  customerFull: '/protected/customer',
  addCustomer: '/customer/add',
  addCustomerFull: '/protected/customer/add',
  editCustomer: '/customer/edit/:id',
  editCustomerFull: '/protected/customer/edit',
  customerHistory: '/customer/history/:id',
  customerHistoryFull: '/protected/customer/history/:id',

  // REPORTS
  reportsWildCard: '/reports/*',
  xzReport: '/reports',
  xzReportFull: '/protected/reports',
  salesReport: '/reports/sales',
  salesReportFull: '/protected/reports/sales',
  transactionReport: '/reports/transaction',
  transactionReportFull: '/protected/reports/transaction',

  // PROFILE
  profileWildCard: '/profile/*',
  profile: '/profile',
  profileFull: '/protected/profile',
  team: '/team',
  teamFull: '/protected/profile/team',
  editProfile: '/edit/:id',
  editProfileFull: '/protected/profile/edit',
  schedule: '/schedule',
  scheduleFull: '/protected/profile/schedule',

  // NOTIFICATIONS
  notifications: '/notification',
  notificationsFull: '/protected/notification',

  // HISTORY
  history: '/history',
  historyFull: '/protected/history',
  // CDS
  cdsfull: '/protected/cdsDisplay',
};

export default APP_ROUTES;
