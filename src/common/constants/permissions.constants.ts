export const PermissionsList = {
  // ==================== RBAC ====================
  CREATE_ROLE: 'create:role',
  FIND_ROLES: 'find:roles',
  FIND_ONE_ROLE: 'findOne:role',
  UPDATE_ROLE: 'update:role',
  REMOVE_ROLE: 'remove:role',

  CREATE_PERMISSION: 'create:permission',
  FIND_PERMISSIONS: 'find:permissions',
  FIND_ONE_PERMISSION: 'findOne:permission',
  UPDATE_PERMISSION: 'update:permission',
  REMOVE_PERMISSION: 'remove:permission',

  ASSIGN_PERMISSION_TO_ROLE: 'assign:permission_to_role',
  REMOVE_PERMISSION_FROM_ROLE: 'remove:permission_from_role',
  ASSIGN_ROLE_TO_USER: 'assign:role_to_user',

  // ==================== USER ====================
  CREATE_USER: 'create:user',
  FIND_USERS: 'find:users',
  FIND_ONE_USER: 'findOne:user',
  UPDATE_USER: 'update:user',
  REMOVE_USER: 'remove:user',
  BAN_USER: 'ban:user',
  UNBAN_USER: 'unban:user',
  MANAGE_USER_STATUS: 'manage:user_status',
  UPDATE_MY_PROFILE: 'update:my_profile',

  // ==================== FLIGHT ====================
  CREATE_FLIGHT: 'create:flight',
  FIND_FLIGHTS: 'find:flights',
  FIND_ONE_FLIGHT: 'findOne:flight',
  UPDATE_FLIGHT: 'update:flight',
  REMOVE_FLIGHT: 'remove:flight',
  DELETE_FLIGHT: 'delete_flight',
  RESTORE_FLIGHT: 'restore_flight',

  // ==================== AIRLINE ====================
  CREATE_AIRLINE: 'create:airline',
  FIND_AIRLINES: 'find:airlines',
  FIND_ONE_AIRLINE: 'findOne:airline',
  UPDATE_AIRLINE: 'update:airline',
  REMOVE_AIRLINE: 'remove:airline',
  RESTORE_AIRLINE: 'restore_airline',

  // ==================== FLIGHT FARE ====================
  CREATE_FLIGHT_FARE: 'create_flight_fare',
  FIND_FLIGHT_FARES: 'find_flight_fares',
  UPDATE_FLIGHT_FARE: 'update_flight_fare',
  CHANGE_FLIGHT_FARE_STATUS: 'change_flight_fare_status',
  REMOVE_FLIGHT_FARE: 'remove_flight_fare',
  RESTORE_FLIGHT_FARE: 'restore_flight_fare',
  FIND_DELETED_FLIGHT_FARES: 'find_deleted_flight_fares',
  MANAGE_FLIGHT_FARE_CANCELLATION_RULES:
    'manage_flight_fare_cancellation_rules',
  READ_FLIGHT_FARE_CANCELLATION_RULES: 'read_flight_fare_cancellation_rules',

  // ==================== CHAT ====================
  CREATE_CHAT_ROOM: 'create_chat_room',
  FIND_MY_CHAT_ROOMS: 'find_my_chat_rooms',
  FIND_CHAT_ROOM: 'find_chat_room',
  FIND_CHAT_MESSAGES: 'find_chat_messages',
  MARK_CHAT_MESSAGES_AS_READ: 'mark_chat_messages_as_read',
  FIND_CHAT_UNREAD_COUNT: 'find_chat_unread_count',
  CLOSE_CHAT_ROOM: 'close_chat_room',

  // ==================== AIRPORT ====================
  CREATE_AIRPORT: 'create:airport',
  FIND_AIRPORTS: 'find:airports',
  FIND_ONE_AIRPORT: 'findOne:airport',
  UPDATE_AIRPORT: 'update:airport',
  REMOVE_AIRPORT: 'remove:airport',
  RESTORE_AIRPORT: 'restore_airport',

  // ==================== AIRCRAFT ====================
  CREATE_AIRCRAFT: 'create_aircraft',
  UPDATE_AIRCRAFT: 'update_aircraft',
  TOGGLE_AIRCRAFT_STATUS: 'toggle_aircraft_status',
  REMOVE_AIRCRAFT: 'remove_aircraft',
  RESTORE_AIRCRAFT: 'restore_aircraft',

  // ==================== BOOKING ====================
  CREATE_BOOKING: 'create:booking',
  FIND_BOOKINGS: 'find:bookings',
  FIND_ONE_BOOKING: 'findOne:booking',
  UPDATE_BOOKING: 'update:booking',
  CANCEL_BOOKING: 'cancel:booking',
  REMOVE_BOOKING: 'remove:booking',
  FIND_MY_BOOKINGS: 'find_my_bookings',

  FIND_MY_TICKETS: 'find:my_tickets',
  FIND_ALL_FLIGHT_TICKETS: 'find_all_flight_tickets',
  FIND_FLIGHT_TICKET: 'find_flight_ticket',

  // ==================== TICKET CANCELLATION ====================
  TICKET_CANCELLATION_CREATE: 'ticket_cancellation:create',
  TICKET_CANCELLATION_APPROVE: 'ticket_cancellation:approve',
  TICKET_CANCELLATION_REJECT: 'ticket_cancellation:reject',
  TICKET_CANCELLATION_READ_ALL: 'ticket_cancellation:read_all',
  TICKET_CANCELLATION_READ: 'ticket_cancellation:read',
  TICKET_CANCELLATION_READ_MY: 'ticket_cancellation:read_my',

  // Wallet
  FIND_MY_WALLET: 'find_my_wallet',
  FIND_MY_WALLET_TRANSACTIONS: 'wallet:read_my_transactions',
  FIND_ALL_WALLET_TRANSACTIONS: 'find_all_wallet_transactions',
  ADMIN_DEPOSIT_WALLET: 'admin_deposit_wallet',

  // WithDraw
  FIND_MY_WITHDRAWALS: 'find_my_withdrawals',
  CREATE_WITHDRAWAL: 'create_withdrawal',
  FIND_ALL_WITHDRAWALS: 'find_all_withdrawals',
  UPDATE_WITHDRAWAL_STATUS: 'withdrawal:update-status',

  // Notifications
  CREATE_NOTIFICATION: 'create_notification',
  FIND_MY_NOTIFICATIONS: 'find_my_notifications',
  MARK_NOTIFICATION_AS_READ: 'mark_notification_as_read',
  MARK_ALL_NOTIFICATIONS_AS_READ: 'mark_all_notifications_as_read',
  FIND_MY_UNREAD_NOTIFICATIONS_COUNT: 'find_my_unread_notifications_count',
  DELETE_MY_NOTIFICATION: 'delete_my_notification',

  // ==================== TICKET ====================
  CREATE_TICKET: 'create:ticket',
  FIND_TICKETS: 'find:tickets',
  FIND_ONE_TICKET: 'findOne:ticket',
  UPDATE_TICKET: 'update:ticket',
  CANCEL_TICKET: 'cancel:ticket',

  // ==================== PASSENGER ====================
  CREATE_PASSENGER: 'create:passenger',
  FIND_PASSENGERS: 'find:passengers',
  FIND_ONE_PASSENGER: 'findOne:passenger',
  UPDATE_PASSENGER: 'update:passenger',
  REMOVE_PASSENGER: 'remove:passenger',
  DELETE_PASSENGER: 'delete:passenger',
  RESTORE_PASSENGER: 'restore:passenger',

  CREATE_CITY: 'create_city',
  UPDATE_CITY: 'update_city',
  DELETE_CITY: 'delete_city',
  VIEW_CITY: 'view_city',
  RESTORE_CITY: 'restore_city',

  // ==================== PAYMENT ====================
  CREATE_PAYMENT: 'create:payment',
  FIND_PAYMENTS: 'find:payments',
  FIND_ONE_PAYMENT: 'findOne:payment',
  VERIFY_PAYMENT: 'verify:payment',
  REFUND_PAYMENT: 'refund:payment',

  // ==================== DISCOUNT ====================
  CREATE_DISCOUNT: 'create:discount',
  FIND_DISCOUNTS: 'find:discounts',
  FIND_ONE_DISCOUNT: 'findOne:discount',
  UPDATE_DISCOUNT: 'update:discount',
  REMOVE_DISCOUNT: 'remove:discount',
  APPLY_DISCOUNT: 'apply:discount',

  // ==================== SUPPORT ====================
  FIND_SUPPORT_TICKETS: 'find:support_tickets',
  FIND_ONE_SUPPORT_TICKET: 'findOne:support_ticket',
  CREATE_SUPPORT_TICKET: 'create:support_ticket',
  UPDATE_SUPPORT_TICKET: 'update:support_ticket',
  CLOSE_SUPPORT_TICKET: 'close:support_ticket',

  // ==================== REPORT ====================
  FIND_REPORTS: 'find:reports',
  FIND_SALES_REPORTS: 'find:sales_reports',
  FIND_BOOKING_REPORTS: 'find:booking_reports',
} as const;

export type PermissionType =
  (typeof PermissionsList)[keyof typeof PermissionsList];
