export enum AuthMessages {
  // Register
  PASSWORD_MISMATCH = 'کلمه عبور و تکرار آن مطابقت ندارند',
  EMAIL_ALREADY_EXISTS = 'این ایمیل قبلاً ثبت شده است',
  USERNAME_ALREADY_EXISTS = 'این نام کاربری در دسترس نمی‌باشد',
  PHONE_ALREADY_EXISTS = 'این شماره تلفن قبلاً ثبت شده است',
  REGISTER_SUCCESS = 'ثبت‌نام با موفقیت انجام شد',
  // Login
  INVALID_CREDENTIALS = 'نام کاربری یا رمز عبور اشتباه است',
  LOGIN_SUCCESS = 'ورود با موفقیت انجام شد',
  // Token
  TOKEN_CONFIGURATION_ERROR = 'تنظیمات توکن احراز هویت انجام نشده است',
  INVALID_TOKEN = 'توکن نامعتبر یا منقضی شده است',
  TOKEN_NOT_FOUND = 'توکن احراز هویت یافت نشد',
  // Logout
  LOGOUT_SUCCESS = 'خروج از حساب کاربری با موفقیت انجام شد',
  // Forgot Password
  FORGOT_PASSWORD_SUCCESS = 'اگر این ایمیل در سیستم ثبت شده باشد، کد بازیابی ارسال خواهد شد',
  OTP_GENERATED = 'کد بازیابی رمز عبور با موفقیت ایجاد شد',
  OTP_NOT_FOUND = 'کد بازیابی یافت نشد',
  OTP_INVALID = 'کد بازیابی نامعتبر است',
  OTP_EXPIRED = 'کد بازیابی منقضی شده است',
  // Reset Password
  PASSWORD_RESET_SUCCESS = 'رمز عبور با موفقیت تغییر کرد',
}

export enum UserMessages {
  USER_NOT_FOUND = 'کاربر با آیدی مورد نظر یافت نشد',
  INVALID_ROLE = 'نقش معتبر نیست',
  ROLE_UPDATED = 'نقش کاربر با موفقیت تغییر یافت',
  USER_ALREADY_EXISTS = 'کاربری با این مشخصات قبلاً ثبت‌نام کرده است',
  USER_BANNED = 'کاربر با موفقیت مسدود شد',
  USER_UNBANNED = 'کاربر از حالت مسدود خارج شد',
  USER_DELETED = 'کاربر مورد نظر با موفقیت حذف شد',
  USER_UNAUTHORIZED = 'لطفا ابتدا وارد شوید',
  USER_PROFILE_RETRIEVED = 'اطلاعات کاربر با موفقیت دریافت شد',
  USER_PROFILE_UPDATED = 'اطلاعات کاربر با موفقیت به‌روزرسانی شد',
  USERNAME_ALREADY_EXISTS = 'این نام کاربری قبلاً ثبت شده است',
  NO_PROFILE_CHANGES = 'حداقل یک فیلد برای ویرایش ارسال کنید',
  EMAIL_CHANGE_OTP_SENT = 'کد تأیید تغییر ایمیل با موفقیت ایجاد شد.',
  EMAIL_CHANGE_SUCCESS = 'آدرس ایمیل شما با موفقیت تغییر کرد.',
  EMAIL_ALREADY_EXISTS = 'این آدرس ایمیل قبلاً توسط کاربر دیگری ثبت شده است.',
  EMAIL_SAME_AS_CURRENT = 'ایمیل جدید با ایمیل فعلی شما یکسان است.',
  EMAIL_OTP_NOT_FOUND = 'کد تأیید تغییر ایمیل یافت نشد.',
  EMAIL_OTP_INVALID = 'کد تأیید واردشده نامعتبر است.',
  EMAIL_OTP_EXPIRED = 'مهلت اعتبار کد تأیید به پایان رسیده است.',
  CURRENT_PASSWORD_INVALID = 'Current password is incorrect',
  PASSWORD_MISMATCH = 'Password confirmation does not match',
  NEW_PASSWORD_SAME_AS_CURRENT = 'New password must be different from current password',
  PASSWORD_UPDATED = 'Password updated successfully',
  PASSWORD_RESET_OTP_SENT = 'Password reset OTP generated successfully',
  USER_EMAIL_NOT_FOUND = 'User email address not found',
  USER_RETRIEVED = 'User retrieved successfully',
  USER_ALREADY_BANNED = 'این کاربر قبلاً مسدود شده است',
  USER_ALREADY_ACTIVE = 'این کاربر در حال حاضر مسدود نیست',
  CANNOT_BAN_YOURSELF = 'امکان تغییر وضعیت حساب کاربری خودتان وجود ندارد',
  CANNOT_CHANGE_SUPER_ADMIN_STATUS = 'امکان تغییر وضعیت سوپر ادمین وجود ندارد',
  USER_UPDATED = 'اطلاعات کاربر با موفقیت ویرایش شد',
  PHONE_ALREADY_EXISTS = 'این شماره تلفن قبلاً ثبت شده است',
}

export enum RbacMessages {
  ROLE_NOT_FOUND = 'نقش مورد نظر پیدا نشد',
  PERMISSION_NOT_FOUND = 'دسترسی مورد نظر پیدا نشد',
  PERMISSION_ALREADY_ASSIGNED = 'این دسترسی قبلاً به نقش مورد نظر اختصاص داده شده است',
  PERMISSION_ASSIGNED_SUCCESSFULLY = 'دسترسی با موفقیت به نقش اختصاص داده شد',
  PERMISSION_REMOVED_SUCCESSFULLY = 'دسترسی با موفقیت از نقش حذف شد',
  ROLE_CREATED_SUCCESSFULLY = 'نقش جدید با موفقیت ساخته شد',
  ROLE_UPDATED_SUCCESSFULLY = 'نقش با موفقیت به‌روزرسانی شد',
  ROLE_DELETED_SUCCESSFULLY = 'نقش با موفقیت حذف شد',
  ACCESS_DENIED = 'شما دسترسی لازم برای این عملیات را ندارید',
  ALREADY_PERMISSION = 'این دسترسی قبلا به نقش مورد نظر اختصاص داده شده است',
  NOTFOUND_ROLE = 'نقش مورد نظر یافت نشد',
  NOTFOUND_PERMISSION = 'دسترسی مورد نظر یافت نشد',
  PERMISSION_ALREADY_EXISTS = 'این دسترسی قبلاً وجود دارد',
  UNAUTHORIZED = 'لطفا ابتدا وارد شوید',
  INVALID_TOKEN = 'توکن نامعتبر یا منقضی شده است',
  INVALID_TOKEN_PAYLOAD = 'اطلاعات توکن نامعتبر است',
  USER_NOT_FOUND = 'کاربر یافت نشد',
  FORBIDDEN = 'شما دسترسی به این عملیات ندارید',
}

export enum PassengerMessages {
  // Create Passenger
  PASSENGER_CREATED = 'مسافر با موفقیت ثبت شد',
  PASSENGER_CREATE_FAILED = 'ثبت مسافر با خطا مواجه شد',

  // Validation
  BIRTH_DATE_CANNOT_BE_FUTURE = 'تاریخ تولد نمی‌تواند در آینده باشد',
  INVALID_BIRTH_DATE = 'تاریخ تولد معتبر نیست',
  INVALID_NATIONAL_CODE = 'کد ملی واردشده معتبر نیست',

  // Authentication
  USER_UNAUTHORIZED = 'لطفاً ابتدا وارد حساب کاربری خود شوید',

  // Find Passenger
  PASSENGER_NOT_FOUND = 'مسافر مورد نظر یافت نشد',
  PASSENGERS_RETRIEVED = 'لیست مسافران با موفقیت دریافت شد',
  PASSENGER_RETRIEVED = 'اطلاعات مسافر با موفقیت دریافت شد',

  // Update Passenger
  PASSENGER_UPDATED = 'اطلاعات مسافر با موفقیت ویرایش شد',
  NO_PASSENGER_CHANGES = 'حداقل یک فیلد برای ویرایش ارسال کنید',

  // Delete Passenger
  PASSENGER_DELETED = 'مسافر با موفقیت حذف شد',

  // Ownership
  PASSENGER_ACCESS_DENIED = 'شما اجازه دسترسی به اطلاعات این مسافر را ندارید',

  INVALID_PASSENGER_DATA = 'اطلاعات ارسالی برای ویرایش معتبر نیست',

  PASSENGER_RESTORED = 'مسافر با موفقیت بازیابی شد',
  PASSENGER_ALREADY_ACTIVE = 'این مسافر قبلاً بازیابی شده است',
}

export enum CityMessages {
  CITY_CREATED = 'شهر با موفقیت ثبت شد',
  CITY_ALREADY_EXISTS = 'این شهر در استان موردنظر قبلاً ثبت شده است',
  CITY_NOT_FOUND = 'شهر موردنظر یافت نشد',
  CITIES_RETRIEVED = 'لیست شهرها با موفقیت دریافت شد',
  CITY_RETRIEVED = 'اطلاعات شهر با موفقیت دریافت شد',
  CITY_UPDATED = 'اطلاعات شهر با موفقیت ویرایش شد',
  CITY_DELETED = 'شهر با موفقیت حذف شد',
  CITY_ALREADY_INACTIVE = 'این شهر قبلاً غیرفعال شده است',
  CITY_ACTIVATED = 'شهر با موفقیت فعال شد',
  CITY_ALREADY_ACTIVE = 'این شهر قبلاً فعال شده است',
  NO_CITY_CHANGES = 'حداقل یک فیلد برای ویرایش ارسال کنید',
  NOT_FOUND = 'شهر مورد نظر یافت نشد',
  ALREADY_EXISTS = 'این شهر در استان و کشور مورد نظر قبلاً ثبت شده است',
  UPDATED_SUCCESSFULLY = 'اطلاعات شهر با موفقیت ویرایش شد',
  CITY_RESTORED = 'شهر با موفقیت بازیابی شد',
}

export enum AirportMessages {
  // Create Airport
  AIRPORT_CREATED = 'فرودگاه با موفقیت ثبت شد',
  AIRPORT_CREATE_FAILED = 'ثبت فرودگاه با خطا مواجه شد',

  // Validation
  AIRPORT_NOT_FOUND = 'فرودگاه مورد نظر یافت نشد',
  AIRPORT_ALREADY_EXISTS = 'این فرودگاه قبلاً ثبت شده است',
  IATA_CODE_ALREADY_EXISTS = 'این کد یاتا قبلاً ثبت شده است',
  ICAO_CODE_ALREADY_EXISTS = 'این کد ایکائو قبلاً ثبت شده است',
  IATA_OR_ICAO_ALREADY_EXISTS = 'کد IATA یا ICAO قبلاً ثبت شده است',
  CITY_NOT_FOUND_OR_INACTIVE = 'شهر مورد نظر یافت نشد یا غیرفعال است',

  // Find Airport
  AIRPORTS_RETRIEVED = 'لیست فرودگاه‌ها با موفقیت دریافت شد',
  AIRPORT_RETRIEVED = 'اطلاعات فرودگاه با موفقیت دریافت شد',

  // Update Airport
  AIRPORT_UPDATED = 'اطلاعات فرودگاه با موفقیت ویرایش شد',
  NO_AIRPORT_CHANGES = 'حداقل یک فیلد برای ویرایش ارسال کنید',

  // Delete Airport
  AIRPORT_DELETED = 'فرودگاه با موفقیت حذف شد',
  AIRPORT_ALREADY_DELETED = 'این فرودگاه قبلاً حذف شده است',

  // Restore Airport
  AIRPORT_RESTORED = 'فرودگاه با موفقیت بازیابی شد',
  AIRPORT_ALREADY_ACTIVE = 'این فرودگاه قبلاً بازیابی شده است',

  // Status
  AIRPORT_ACTIVATED = 'فرودگاه با موفقیت فعال شد',
  AIRPORT_DEACTIVATED = 'فرودگاه با موفقیت غیرفعال شد',
  AIRPORT_ALREADY_ACTIVE_STATUS = 'این فرودگاه در حال حاضر فعال است',
  AIRPORT_ALREADY_INACTIVE = 'این فرودگاه در حال حاضر غیرفعال است',
}

export enum AirlineMessages {
  CREATED_SUCCESSFULLY = 'ایرلاین با موفقیت ایجاد شد.',
  UPDATED_SUCCESSFULLY = 'اطلاعات ایرلاین با موفقیت ویرایش شد.',
  AIRLINE_DELETED_SUCCESSFULLY = 'ایرلاین با موفقیت حذف شد.',
  AIRLINE_RESTORED_SUCCESSFULLY = 'ایرلاین با موفقیت بازیابی شد.',
  IATA_CODE_ALREADY_EXISTS = 'کد یاتای واردشده قبلاً ثبت شده است.',
  ICAO_CODE_ALREADY_EXISTS = 'کد ایکائوی واردشده قبلاً ثبت شده است.',
  CREATION_FAILED = 'ایجاد ایرلاین با خطا مواجه شد.',
  AIRLINE_NOT_FOUND = 'ایرلاین موردنظر یافت نشد.',
  UPDATE_FAILED = 'ویرایش اطلاعات ایرلاین با خطا مواجه شد.',
  AIRLINE_RESTORE_FAILED = 'بازیابی ایرلاین با خطا مواجه شد.',
  AIRLINE_ALREADY_ACTIVE = 'ایرلاین در حال حاضر حذف نشده و فعال است.',
}

export enum AircraftMessages {
  CREATED_SUCCESSFULLY = 'هواپیما با موفقیت ایجاد شد.',
  IATA_CODE_ALREADY_EXISTS = 'کد IATA این هواپیما قبلاً ثبت شده است.',
  ICAO_CODE_ALREADY_EXISTS = 'کد ICAO این هواپیما قبلاً ثبت شده است.',
  AIRCRAFT_MODEL_ALREADY_EXISTS = 'این مدل هواپیما قبلاً ثبت شده است.',
  CREATION_FAILED = 'ایجاد هواپیما با خطا مواجه شد.',
  NOT_FOUND = 'هواپیمای موردنظر یافت نشد.',
  UPDATED_SUCCESSFULLY = 'اطلاعات هواپیما با موفقیت ویرایش شد.',
  UPDATE_FAILED = 'ویرایش اطلاعات هواپیما با خطا مواجه شد.',
  STATUS_UPDATED_SUCCESSFULLY = 'وضعیت هواپیما با موفقیت تغییر کرد.',
  STATUS_UPDATE_FAILED = 'تغییر وضعیت هواپیما با خطا مواجه شد.',
  REMOVED_SUCCESSFULLY = 'هواپیما با موفقیت حذف شد.',
  REMOVE_FAILED = 'حذف هواپیما با خطا مواجه شد.',
  RESTORED_SUCCESSFULLY = 'هواپیما با موفقیت بازیابی شد.',
  RESTORE_FAILED = 'بازیابی هواپیما با خطا مواجه شد.',
  ALREADY_DELETED = 'این هواپیما قبلاً حذف شده است.',
  NOT_DELETED = 'این هواپیما حذف نشده است.',
}

export enum FlightMessages {
  CREATED_SUCCESSFULLY = 'پرواز با موفقیت ایجاد شد.',
  CREATION_FAILED = 'ایجاد پرواز با خطا مواجه شد.',
  NOT_FOUND = 'پرواز موردنظر یافت نشد.',
  AIRLINE_NOT_FOUND = 'ایرلاین موردنظر یافت نشد.',
  AIRLINE_NOT_ACTIVE = 'ایرلاین انتخاب‌شده غیرفعال است.',
  AIRCRAFT_NOT_FOUND = 'هواپیمای موردنظر یافت نشد.',
  AIRCRAFT_NOT_ACTIVE = 'هواپیمای انتخاب‌شده غیرفعال است.',
  ORIGIN_AIRPORT_NOT_FOUND = 'فرودگاه مبدأ یافت نشد.',
  ORIGIN_AIRPORT_NOT_ACTIVE = 'فرودگاه مبدأ غیرفعال است.',
  DESTINATION_AIRPORT_NOT_FOUND = 'فرودگاه مقصد یافت نشد.',
  DESTINATION_AIRPORT_NOT_ACTIVE = 'فرودگاه مقصد غیرفعال است.',
  SAME_AIRPORT = 'فرودگاه مبدأ و مقصد نمی‌توانند یکسان باشند.',
  INVALID_FLIGHT_TIME = 'زمان رسیدن باید بعد از زمان حرکت باشد.',
  FLIGHT_ALREADY_EXISTS = 'این شماره پرواز در زمان حرکت مشخص‌شده قبلاً ثبت شده است.',
  FOUND_SUCCESSFULLY = 'اطلاعات پرواز با موفقیت دریافت شد.',
  UPDATED_SUCCESSFULLY = 'اطلاعات پرواز با موفقیت ویرایش شد.',
  UPDATE_FAILED = 'ویرایش اطلاعات پرواز با خطا مواجه شد.',
  DELETED_SUCCESSFULLY = 'پرواز با موفقیت حذف شد.',
  NOT_DELETED = 'این پرواز حذف نشده است.',
  RESTORED_SUCCESSFULLY = 'پرواز با موفقیت بازیابی شد.',
  RESTORE_FAILED = 'بازیابی پرواز با خطا مواجه شد.',
}

export enum FlightFareMessages {
  INVALID_FLIGHT_ID = 'شناسه پرواز نامعتبر است.',
  FLIGHT_NOT_FOUND_OR_INACTIVE = 'پرواز موردنظر یافت نشد یا غیرفعال است.',
  FLIGHT_FARES_RETRIEVED = 'نرخ‌های پرواز با موفقیت دریافت شدند.',
  DELETED_FLIGHT_FARES_RETRIEVED = 'نرخ‌های حذف‌شده پرواز با موفقیت دریافت شدند.',
  INVALID_FLIGHT_FARE_ID = 'شناسه نرخ پرواز نامعتبر است.',
  FLIGHT_FARE_NOT_FOUND = 'نرخ پرواز موردنظر یافت نشد.',
  FLIGHT_FARE_NOT_DELETED = 'نرخ پرواز موردنظر حذف نشده است.',
  FLIGHT_FARE_RESTORED = 'نرخ پرواز با موفقیت بازیابی شد.',
  FLIGHT_FARE_DELETED = 'نرخ پرواز با موفقیت حذف شد.',
  FLIGHT_FARE_ACTIVATED = 'نرخ پرواز با موفقیت فعال شد.',
  FLIGHT_FARE_DEACTIVATED = 'نرخ پرواز با موفقیت غیرفعال شد.',
  INVALID_FLIGHT_FARE_PRICE = 'قیمت نرخ پرواز باید بیشتر از صفر باشد.',
  FLIGHT_FARE_FLIGHT_NOT_FOUND = 'پرواز جدید یافت نشد یا غیرفعال است.',
  FLIGHT_FARE_UPDATED = 'نرخ پرواز با موفقیت ویرایش شد.',
  FLIGHT_FARE_CREATED = 'نرخ پرواز با موفقیت ایجاد شد.',
  DUPLICATE_CANCELLATION_RULE_HOURS = 'برای تعداد ساعت یکسان نمی‌توان چند قانون استرداد تعریف کرد.',
  CANCELLATION_RULES_UPDATED = 'قوانین استرداد بلیت با موفقیت ثبت یا ویرایش شدند.',
}

export enum BookingMessages {
  UNAUTHORIZED = 'کاربر احراز هویت نشده است.',
  INVALID_FLIGHT_ID = 'شناسه پرواز نامعتبر است.',
  INVALID_FLIGHT_FARE_ID = 'شناسه نرخ پرواز نامعتبر است.',
  INVALID_PASSENGER_IDS = 'لیست مسافران نامعتبر است.',
  FLIGHT_NOT_FOUND = 'پرواز موردنظر یافت نشد.',
  FLIGHT_NOT_AVAILABLE = 'این پرواز در حال حاضر قابل رزرو نیست.',
  FLIGHT_ALREADY_DEPARTED = 'زمان حرکت این پرواز گذشته است.',
  FLIGHT_CAPACITY_NOT_DEFINED = 'ظرفیت هواپیمای این پرواز مشخص نشده است.',
  FLIGHT_CAPACITY_EXCEEDED = 'ظرفیت باقی‌مانده پرواز برای این تعداد مسافر کافی نیست.',
  FLIGHT_FARE_NOT_FOUND = 'نرخ انتخاب‌شده برای این پرواز یافت نشد یا غیرفعال است.',
  PASSENGERS_NOT_FOUND = 'برخی از مسافران یافت نشدند یا متعلق به شما نیستند.',
  INVALID_FLIGHT_FARE_PRICE = 'قیمت نرخ پرواز نامعتبر است.',
  BOOKING_CREATED = 'رزرو شما با موفقیت ثبت شد.',
  BOOKING_NOT_FOUND = 'رزرو موردنظر یافت نشد.',
  BOOKING_DETAILS_RETRIEVED = 'جزئیات رزرو با موفقیت دریافت شد.',
  BOOKINGS_RETRIEVED = 'لیست رزروها با موفقیت دریافت شد.',
  INVALID_BOOKING_ID = 'شناسه رزرو نامعتبر است.',
  BOOKING_ALREADY_CANCELLED = 'این رزرو قبلاً لغو شده است.',
  BOOKING_NOT_PENDING = 'فقط رزروهای در انتظار پرداخت قابل لغو هستند.',
  BOOKING_EXPIRED = 'مهلت پرداخت این رزرو به پایان رسیده است.',
  BOOKING_CANCELLED = 'رزرو با موفقیت لغو شد.',
}

export enum FlightTicketMessages {
  USER_NOT_AUTHENTICATED = 'User not authenticated',
  INVALID_FLIGHT_TICKET_ID = 'Invalid flight ticket ID',
  FLIGHT_TICKET_NOT_FOUND = 'Flight ticket not found',
}

export enum FlightSearchMessages {
  ORIGIN_DESTINATION_MUST_BE_DIFFERENT = 'فرودگاه مبدأ و مقصد نمی‌توانند یکسان باشند',
  INFANTS_CANNOT_EXCEED_ADULTS = 'تعداد نوزادان نمی‌تواند بیشتر از تعداد بزرگسالان باشد',
  MAXIMUM_PASSENGERS_EXCEEDED = 'حداکثر تعداد مسافران مجاز ۹ نفر است',
  MIN_PRICE_CANNOT_EXCEED_MAX_PRICE = 'حداقل قیمت نمی‌تواند بیشتر از حداکثر قیمت باشد',
  INVALID_DEPARTURE_DATE = 'تاریخ حرکت واردشده معتبر نیست',
  DEPARTURE_DATE_MUST_BE_IN_FUTURE = 'تاریخ حرکت باید در آینده باشد',
  FLIGHT_NOT_FOUND = 'پرواز مورد نظر پیدا نشد یا در حال حاضر قابل رزرو نیست',
}

export enum TicketCancellationMessages {
  // Create
  REQUEST_CREATED = 'درخواست لغو بلیت با موفقیت ثبت شد.',

  // Ticket and Booking
  TICKET_NOT_FOUND = 'بلیت موردنظر پیدا نشد.',
  BOOKING_NOT_FOUND = 'رزرو مربوط به بلیت پیدا نشد.',
  TICKET_NOT_OWNED = 'این بلیت متعلق به شما نیست.',
  TICKET_NOT_ISSUED = 'فقط بلیت صادرشده قابلیت ثبت درخواست لغو دارد.',

  // Authentication
  USER_NOT_AUTHENTICATED = 'کاربر احراز هویت نشده است.',

  // Cancellation Request
  REQUEST_NOT_FOUND = 'درخواست لغو بلیت پیدا نشد.',
  ACTIVE_REQUEST_EXISTS = 'برای این بلیت قبلاً درخواست لغو ثبت شده است.',
  REQUEST_CANNOT_BE_APPROVED = 'این درخواست در وضعیت قابل تأیید قرار ندارد.',
  REQUEST_CANNOT_BE_REJECTED = 'این درخواست در وضعیت قابل رد شدن قرار ندارد.',
  REQUEST_APPROVED = 'درخواست لغو بلیت با موفقیت تأیید شد.',
  REQUEST_REJECTED = 'درخواست لغو بلیت با موفقیت رد شد.',

  // Refund Validation
  REFUND_INFORMATION_NOT_FOUND = 'اطلاعات مبلغ استرداد برای این درخواست ثبت نشده است.',
  REFUND_AMOUNT_INVALID = 'مبلغ استرداد درخواست معتبر نیست.',
  PAYMENT_NOT_FOUND = 'پرداخت مربوط به رزرو این بلیت پیدا نشد.',
  PAYMENT_NOT_SUCCESSFUL = 'پرداخت این رزرو موفق نبوده و امکان ثبت استرداد وجود ندارد.',
  SUCCESSFUL_PAYMENT_ATTEMPT_NOT_FOUND = 'تراکنش موفقی برای پرداخت این رزرو پیدا نشد.',
  REFUND_ALREADY_EXISTS = 'برای این درخواست لغو، قبلاً رکورد استرداد ثبت شده است.',

  // Lists and Details
  REQUEST_LIST_RETRIEVED = 'لیست درخواست‌های لغو بلیت با موفقیت دریافت شد.',
  REQUEST_RETRIEVED = 'اطلاعات درخواست لغو بلیت با موفقیت دریافت شد.',
  MY_REQUEST_LIST_RETRIEVED = 'لیست درخواست‌های لغو بلیت شما با موفقیت دریافت شد.',
  MY_REQUEST_NOT_FOUND = 'درخواست لغو موردنظر یافت نشد.',
  MY_REQUEST_RETRIEVED = 'جزئیات درخواست لغو بلیت با موفقیت دریافت شد.',

  // Quote
  QUOTE_RETRIEVED = 'محاسبه مبلغ استرداد با موفقیت انجام شد.',
  CANCELLATION_RULES_NOT_CONFIGURED = 'قوانین استرداد برای این نرخ پرواز تعریف نشده است.',
  CANCELLATION_NOT_ALLOWED_AFTER_DEPARTURE = 'پس از زمان حرکت پرواز امکان لغو بلیت وجود ندارد.',
  FLIGHT_NOT_FOUND = 'پرواز موردنظر پیدا نشد.',
  FLIGHT_FARE_NOT_FOUND = 'نرخ بلیت موردنظر پیدا نشد.',
  CANCELLATION_NOT_ALLOWED = 'این تعرفه امکان استرداد بلیت را ندارد.',

  USER_NOT_AUTHORIZED_FOR_TICKET = 'این بلیت متعلق به این درخواست لغو نیست.',
  REFUND_CURRENCY_INVALID = 'واحد پول استرداد معتبر نیست.',
  REFUND_AMOUNT_EXCEEDS_PAYMENT = 'مبلغ استرداد از مبلغ پرداخت‌شده بیشتر است.',
  TICKET_CANNOT_BE_CANCELLED = 'وضعیت فعلی بلیت برای استرداد معتبر نیست.',
  FIND_ALL_TRANSACTIONS_SUCCESS = 'تراکنش‌های کیف پول با موفقیت دریافت شدند.',
}

export enum WalletMessages {
  FIND_MY_WALLET_SUCCESS = 'اطلاعات کیف پول با موفقیت دریافت شد.',
  WALLET_NOT_FOUND = 'کیف پولی برای حساب کاربری شما یافت نشد.',
  USER_NOT_AUTHENTICATED = 'کاربر احراز هویت نشده است.',
  FIND_MY_TRANSACTIONS_SUCCESS = 'تاریخچه تراکنش‌های کیف پول با موفقیت دریافت شد.',
  WALLET_INACTIVE = 'کیف پول غیرفعال است.',
  WALLET_BALANCE_INVALID = 'موجودی کیف پول معتبر نیست.',
  WALLET_BALANCE_LIMIT_EXCEEDED = 'موجودی کیف پول از حد مجاز بیشتر می‌شود.',
  FIND_ALL_TRANSACTIONS_SUCCESS = 'تراکنش‌های کیف پول با موفقیت دریافت شدند.',
  INVALID_USER_ID = 'شناسه کاربر معتبر نیست.',
  INVALID_DEPOSIT_AMOUNT = 'مبلغ شارژ کیف پول معتبر نیست.',
  ADMIN_DEPOSIT_SUCCESS = 'کیف پول کاربر با موفقیت شارژ شد.',
}

export enum WithDrawMessages {
  FIND_MY_WITHDRAWALS_SUCCESS = 'درخواست‌های برداشت شما با موفقیت دریافت شدند.',
  INVALID_WITHDRAWAL_ID = 'شناسه درخواست برداشت معتبر نیست.',
  WITHDRAWAL_NOT_FOUND = 'درخواست برداشت پیدا نشد.',
  WALLET_NOT_FOUND = 'کیف پول مربوط به درخواست برداشت پیدا نشد.',
  FIND_ONE_FOR_ADMIN_SUCCESS = 'جزئیات درخواست برداشت با موفقیت دریافت شد.',
  ADMIN_NOT_AUTHENTICATED = 'ادمین احراز هویت نشده است.',
  REJECTION_REASON_REQUIRED = 'دلیل رد یا ناموفق شدن درخواست الزامی است.',
  INVALID_STATUS_TRANSITION = 'تغییر وضعیت درخواست برداشت امکان‌پذیر نیست.',
  WALLET_CURRENCY_MISMATCH = 'واحد پول کیف پول با درخواست برداشت مطابقت ندارد.',
  ORIGINAL_TRANSACTION_NOT_FOUND = 'تراکنش اصلی برداشت پیدا نشد.',
  TRANSACTION_ALREADY_PROCESSED = 'تراکنش برداشت قبلاً تعیین تکلیف شده است.',
  INVALID_WALLET_BALANCE = 'موجودی کیف پول معتبر نیست.',
  WALLET_BALANCE_LIMIT_EXCEEDED = 'موجودی کیف پول از حداکثر مقدار مجاز بیشتر می‌شود.',
  UPDATE_WITHDRAWAL_STATUS_SUCCESS = 'وضعیت درخواست برداشت با موفقیت تغییر کرد.',
  FIND_ALL_FOR_ADMIN_SUCCESS = 'لیست درخواست‌های برداشت با موفقیت دریافت شد.',
  USER_NOT_AUTHENTICATED = 'کاربر احراز هویت نشده است.',
  INVALID_AMOUNT = 'مبلغ برداشت معتبر نیست.',
  INVALID_SHEBA_NUMBER = 'شماره شبای واردشده معتبر نیست.',
  INVALID_ACCOUNT_HOLDER_NAME = 'نام صاحب حساب معتبر نیست.',
  USER_WALLET_NOT_FOUND = 'کیف پول شما پیدا نشد.',
  WALLET_INACTIVE = 'کیف پول شما غیرفعال است.',
  UNSUPPORTED_WITHDRAWAL_CURRENCY = 'واحد پول کیف پول برای برداشت پشتیبانی نمی‌شود.',
  INSUFFICIENT_WALLET_BALANCE = 'موجودی کیف پول برای این برداشت کافی نیست.',
  INVALID_BALANCE_AFTER_WITHDRAWAL = 'موجودی کیف پول پس از برداشت معتبر نیست.',
  CREATE_WITHDRAWAL_SUCCESS = 'درخواست برداشت شما با موفقیت ثبت شد.',
}

export enum NotificationMessages {
  USER_NOT_AUTHENTICATED = 'کاربر احراز هویت نشده است.',
  MY_NOTIFICATIONS_RETRIEVED = 'نوتیفیکیشن‌های شما با موفقیت دریافت شدند.',
  INVALID_NOTIFICATION_ID = 'شناسه نوتیفیکیشن معتبر نیست.',
  NOTIFICATION_NOT_FOUND = 'نوتیفیکیشن موردنظر یافت نشد.',
  NOTIFICATION_ALREADY_READ = 'این نوتیفیکیشن قبلاً خوانده شده است.',
  NOTIFICATION_MARKED_AS_READ = 'نوتیفیکیشن با موفقیت خوانده شد.',
  ALL_NOTIFICATIONS_MARKED_AS_READ = 'تمام نوتیفیکیشن‌های خوانده‌نشده با موفقیت خوانده شدند.',
  UNREAD_COUNT_RETRIEVED = 'تعداد نوتیفیکیشن‌های خوانده‌نشده با موفقیت دریافت شد.',
  NOTIFICATION_DELETED = 'نوتیفیکیشن با موفقیت حذف شد.',
}

export enum TicketMessages {
  // Authentication
  USER_NOT_AUTHENTICATED = 'اطلاعات کاربر احراز هویت‌شده معتبر نیست.',

  // Create Ticket
  TICKET_CREATED = 'تیکت با موفقیت ایجاد شد.',
  USER_NOT_FOUND = 'کاربر موردنظر پیدا نشد.',

  // Find Tickets
  TICKETS_RETRIEVED = 'لیست تمام تیکت‌ها با موفقیت دریافت شد.',
  MY_TICKETS_RETRIEVED = 'لیست تیکت‌های شما با موفقیت دریافت شد.',
  TICKET_RETRIEVED = 'اطلاعات تیکت با موفقیت دریافت شد.',
  TICKET_NOT_FOUND = 'تیکت موردنظر پیدا نشد.',

  // Update Ticket
  TICKET_UPDATED = 'تیکت با موفقیت ویرایش شد.',
  NO_TICKET_CHANGES = 'حداقل یک فیلد برای ویرایش ارسال کنید.',
  TICKET_UPDATE_FORBIDDEN = 'شما اجازه ویرایش این تیکت را ندارید.',
  TICKET_CANNOT_BE_UPDATED = 'امکان ویرایش تیکت بسته‌شده یا حل‌شده وجود ندارد.',

  // Update Ticket Status
  TICKET_STATUS_UPDATED = 'وضعیت تیکت با موفقیت تغییر کرد.',

  // Update Ticket Priority
  TICKET_PRIORITY_UPDATED = 'اولویت تیکت با موفقیت تغییر کرد.',

  // Delete Ticket
  TICKET_DELETED = 'تیکت با موفقیت حذف شد.',
  TICKET_DELETE_FORBIDDEN = 'شما اجازه حذف این تیکت را ندارید.',

  // Close Ticket
  TICKET_CLOSED = 'تیکت با موفقیت بسته شد.',
  TICKET_CLOSE_FORBIDDEN = 'شما اجازه بستن این تیکت را ندارید.',
  TICKET_ALREADY_CLOSED = 'این تیکت قبلاً بسته شده است.',
  TICKET_ALREADY_RESOLVED = 'این تیکت قبلاً حل شده است و نیازی به بستن مجدد ندارد.',
}

export enum ChatMessages {
  ROOM_CREATED = 'اتاق گفتگوی خصوصی با موفقیت ایجاد شد.',
  ROOM_ALREADY_EXISTS = 'اتاق گفتگوی خصوصی از قبل وجود دارد.',
  ROOM_RETRIEVED = 'اتاق گفتگوی خصوصی با موفقیت دریافت شد.',
  ROOM_FETCHED = 'اطلاعات اتاق گفتگو با موفقیت دریافت شد.',
  ROOM_NOT_FOUND = 'اتاق گفتگوی موردنظر پیدا نشد.',
  ROOM_CLOSED = 'امکان ارسال پیام در گفتگوی بسته وجود ندارد.',
  ROOM_ALREADY_CLOSED = 'این اتاق گفتگو قبلاً بسته شده است.',
  TICKET_NOT_FOUND = 'تیکت موردنظر پیدا نشد.',
  TICKET_ID_INVALID = 'شناسه تیکت معتبر نیست.',
  TICKET_CLOSED = 'امکان ایجاد گفتگوی جدید برای تیکت بسته‌شده وجود ندارد.',
  USER_NOT_FOUND = 'کاربر موردنظر پیدا نشد.',
  CANNOT_CHAT_WITH_SELF = 'امکان ایجاد گفتگو با خودتان وجود ندارد.',
  UNAUTHORIZED = 'شما اجازه دسترسی به این بخش را ندارید.',
  MY_ROOMS_FETCHED = 'لیست گفتگوهای شما با موفقیت دریافت شد.',
  MESSAGE_SENT = 'پیام با موفقیت ارسال شد.',
  MESSAGE_CONTENT_REQUIRED = 'متن پیام الزامی است.',
  MESSAGE_CONTENT_TOO_LONG = 'متن پیام نمی‌تواند بیشتر از ۵۰۰۰ کاراکتر باشد.',
  MESSAGES_FETCHED = 'پیام‌های گفتگو با موفقیت دریافت شدند.',
  MESSAGES_MARKED_AS_READ = 'پیام‌های اتاق با موفقیت خوانده شدند.',
  MESSAGE_PAGE_INVALID = 'شماره صفحه معتبر نیست.',
  MESSAGE_LIMIT_INVALID = 'تعداد پیام‌ها باید بین ۱ تا ۱۰۰ باشد.',
  ROOM_ID_INVALID = 'شناسه اتاق گفتگو معتبر نیست.',
  UNREAD_COUNT_FETCHED = 'تعداد پیام‌های خوانده‌نشده با موفقیت دریافت شد.',
  QUEUE_ROOM_NOT_FOUND = 'اتاق گفتگوی موردنظر برای ورود به صف پیدا نشد.',
  QUEUE_ROOM_NOT_OPEN = 'امکان افزودن اتاق گفتگو به صف وجود ندارد؛ اتاق باز نیست.',
  QUEUE_ROOM_ALREADY_ASSIGNED = 'این اتاق گفتگو قبلاً به کارشناس پشتیبانی اختصاص داده شده است.',
  QUEUE_ROOM_CANNOT_REENQUEUE = 'امکان افزودن مجدد این اتاق به صف وجود ندارد.',
  QUEUE_JOB_NOT_FOUND = 'درخواست تخصیص کارشناس برای این اتاق پیدا نشد.',
  QUEUE_JOB_COMPLETED_CANNOT_CANCEL = 'درخواست تخصیص تکمیل شده است و امکان لغو آن وجود ندارد.',
  QUEUE_JOB_ALREADY_PROCESSING = 'درخواست تخصیص کارشناس در حال پردازش است و امکان لغو آن وجود ندارد.',
}
