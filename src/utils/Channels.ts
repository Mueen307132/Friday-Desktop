const SETUP_DB = 'setup-db';
const QUIT_APP = 'quit-app';
const PRINT_COMPONENT = 'print-component';
const EXECUTE_COMMAND = 'execute-process';
const INSERT_MENU = 'insert-menu';
const INSERT_PRODUCTS = 'insert-products';
const INSERT_MODIFIERS = 'insert-modifiers';
const INSERT_VARIANT_OPTIONS = 'insert-variant-options';
const INSERT_DISCOUNTS = 'insert-discounts';
const INSERT_DEALS = 'insert-deals';
const INSERT_ORDER = 'insert-order';
const INSERT_EMPLOYEES = 'insert-employees';
const GET_MAC_ADDRESS = 'get-mac-address';
const SET_INTO_STORAGE = 'set-into-local-storage';
const GET_FROM_STORAGE = 'get-from-local-storage';
const REMOVE_STORAGE = 'remove-storage';
const VERIFY_EMPLOYEE = 'verify-employee';
const REFRESH = 'refresh-app';
const FETCH_ORDER_COUNT_BY_PREP_STATUS = 'order-count-by-prep';
const FETCH_ORDER_LISTING = 'order-listing';
const UPDATE_ORDER_PREP_STATUS = 'update-order-prep-status';
const GET_VALID_PRODUCT_LEVEL_DISCOUNT = 'get-valid-product-level-discount';
const GET_VALID_ORDER_LEVEL_DISCOUNT = 'get-valid-order-level-discount';
const GET_VALID_VOUCHER_LEVEL_DISCOUNTS = 'get-valid-voucher-discounts';
const GET_VALID_POS_LIMIT_DISCOUNTS = 'get-valid-pos-limit-discounts';
const SYNC_ORDERS = 'sync-orders';
const SHIFT_START = 'shift-start';
const SHIFT_CLOSE = 'shift-close';
const CLOCK_IN = 'clock-in';
const CLOCK_OUT = 'clock-out';
const FETCH_SINGLE_ORDER_BY_ID = 'fetch-signle-order-by-id';
const DELETE_SINGLE_ORDER_BY_ID = 'delete-signle-order-by-id';
const UPDATE_PAYMENT_FOR_UNPAID = 'update-payment-for-unpaid-orders';
const UPDATE_REPRINT_COUNT = 'update-reprint-count';
const UPDATE_ORDER_CODE_IN_SHIFT = 'update-order-code-in-shift';
const UPDATE_ORDER_REFUNDED_STATUS = 'update-order-refunded-status';
const UPDATE_PARK_MARK_AS_COMPLETE = 'update-park-order-mark-as-complete';
const GET_PRINTERS_LISTING = 'get-printer-listing';
const TEST_PRINT = 'test-print';
const ADD_KITCHEN_PRINTERS = 'add-kitchen-printers';
const ADD_KITCHEN_PRINTERS_CATEGORIES = 'add-kitchen-printers-categories';
const GET_APP_VERSION = 'get-app-version';
const UPDATE_KITCHEN_PRINTER_CONF = 'update-kitchen-printer-conf';
const KITCHEN_PRINTING_BY_CATEGORY = 'kitchen-printing-by-category';
const EMPTY_TABLES = 'empty-tables';
const CREATE_CDS_SCREEN = 'create-cds-screen';
const CLOSE_CDS_SCREEN = 'close-cds-screen';
const OPEN_CASH_DRAWER = 'open-cash-drawer';
const FETCH_SINGLE_REFUND_ORDER_BY_ID = 'fetch-single-refund-order';
const EMPLOYEES_COUNT = 'employees-count';
const SHOW_ALERT = 'show-alert';
const SET_TAX_INVOICE = 'set-tax-invoice';
const SEED_CUSTOMERS = 'seed-customers';
const ADD_CUSTOMER = 'add-customer';
const SEARCH_CUSTOMER_BY_NAME = 'search-customer-by-name';
const GET_CUSTOMERS = 'get-customers';
const SEARCH_CUSTOMER_BY_ID = 'search-customer-by-id';
const PRINT_KITCHEN = 'print-kicthen';
const GET_IP = 'get-ip';
const STOP_SERVER = 'stop-server';
const ENABLE_KEYBOARD = 'enable-keyboard';
const GET_LOCAL_URL = 'get-local-url';
const SAVE_IMAGE = 'save-image';
const INSERT_LOYALTY = 'insert-loyalty';
const GET_TONE_URL = 'get-tone-url';
const WINDOW_TOGGLE_FULL_SCREEN = 'window-toggle-full-screen';
const WINDOW_GET_FULL_SCREEN = 'window-get-full-screen';
const FULL_SCREEN_CHANGED = 'full-screen-changed';
const GET_PROMOTIONS = 'get-promotions';
const PG_GET_TERMINALS = 'pg-get-terminals';
const CALLER_ID_INIT = 'caller-id-init';
const CALLER_ID_INCOMING = 'caller-id-incoming';
const CALLER_ID_GET_LAST = 'caller-id-get-last';
const SEARCH_CUSTOMER_BY_PHONE = 'search-customer-by-phone';
const GET_PRODUCT_IMAGE_URLS = 'get-product-image-urls';
export default {
  SETUP_DB,
  QUIT_APP,
  PRINT_COMPONENT,
  INSERT_MENU,
  INSERT_PRODUCTS,
  INSERT_MODIFIERS,
  INSERT_VARIANT_OPTIONS,
  INSERT_DISCOUNTS,
  INSERT_DEALS,
  INSERT_ORDER,
  GET_MAC_ADDRESS,
  SET_INTO_STORAGE,
  GET_FROM_STORAGE,
  REMOVE_STORAGE,
  INSERT_EMPLOYEES,
  ADD_KITCHEN_PRINTERS,
  ADD_KITCHEN_PRINTERS_CATEGORIES,
  EXECUTE_COMMAND,
  VERIFY_EMPLOYEE,
  REFRESH,
  FETCH_ORDER_COUNT_BY_PREP_STATUS,
  FETCH_ORDER_LISTING,
  UPDATE_ORDER_PREP_STATUS,
  GET_VALID_PRODUCT_LEVEL_DISCOUNT,
  GET_VALID_ORDER_LEVEL_DISCOUNT,
  GET_VALID_VOUCHER_LEVEL_DISCOUNTS,
  GET_VALID_POS_LIMIT_DISCOUNTS,
  SYNC_ORDERS,
  SHIFT_START,
  SHIFT_CLOSE,
  CLOCK_IN,
  CLOCK_OUT,
  FETCH_SINGLE_ORDER_BY_ID,
  FETCH_SINGLE_REFUND_ORDER_BY_ID,
  DELETE_SINGLE_ORDER_BY_ID,
  UPDATE_PAYMENT_FOR_UNPAID,
  UPDATE_REPRINT_COUNT,
  UPDATE_ORDER_CODE_IN_SHIFT,
  UPDATE_ORDER_REFUNDED_STATUS,
  UPDATE_PARK_MARK_AS_COMPLETE,
  GET_PRINTERS_LISTING,
  TEST_PRINT,
  GET_APP_VERSION,
  UPDATE_KITCHEN_PRINTER_CONF,
  KITCHEN_PRINTING_BY_CATEGORY,
  EMPTY_TABLES,
  CREATE_CDS_SCREEN,
  CLOSE_CDS_SCREEN,
  OPEN_CASH_DRAWER,
  EMPLOYEES_COUNT,
  SHOW_ALERT,
  SET_TAX_INVOICE,
  SEED_CUSTOMERS,
  ADD_CUSTOMER,
  SEARCH_CUSTOMER_BY_NAME,
  GET_CUSTOMERS,
  SEARCH_CUSTOMER_BY_ID,
  PRINT_KITCHEN,
  GET_IP,
  STOP_SERVER,
  ENABLE_KEYBOARD,
  GET_LOCAL_URL,
  SAVE_IMAGE,
  INSERT_LOYALTY,
  GET_TONE_URL,
  WINDOW_TOGGLE_FULL_SCREEN,
  WINDOW_GET_FULL_SCREEN,
  FULL_SCREEN_CHANGED,
  GET_PROMOTIONS,
  PG_GET_TERMINALS,
  CALLER_ID_INIT,
  CALLER_ID_INCOMING,
  CALLER_ID_GET_LAST,
  SEARCH_CUSTOMER_BY_PHONE,
  GET_PRODUCT_IMAGE_URLS,
};
