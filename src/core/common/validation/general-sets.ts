import { required, minLength, maxLength, pattern, custom } from "./engine";
import { email, phone, username, url, name, passwordStrength } from "./identity";
import { number, minNumber, maxNumber } from "./numbers";
import { arrayOf } from "./collections";

export const generalSets = {
  // Registration form validation
  REGISTRATION_FORM: {
    firstName: [required(), name(), minLength(2), maxLength(50)],
    lastName: [required(), name(), minLength(2), maxLength(50)],
    email: [required(), email()],
    username: [required(), username()],
    password: [required(), passwordStrength({ minLength: 8 })],
    confirmPassword: [required()],
    phoneNumber: [required(), phone()],
    termsAccepted: [
      required(),
      custom((value: boolean) => value === true, "You must accept the terms"),
    ],
  },

  // Profile form validation
  PROFILE_FORM: {
    firstName: [required(), name(), minLength(2), maxLength(50)],
    lastName: [required(), name(), minLength(2), maxLength(50)],
    phoneNumber: [required(), phone()],
    email: [required(), email()],
  },

  // Password change form validation
  PASSWORD_CHANGE_FORM: {
    currentPassword: [required()],
    newPassword: [required(), passwordStrength()],
    confirmPassword: [required()],
  },

  // Contact form validation
  CONTACT_FORM: {
    name: [required(), name(), minLength(2), maxLength(100)],
    email: [required(), email()],
    phone: [phone()], // Optional
    subject: [required(), minLength(5), maxLength(200)],
    message: [required(), minLength(10), maxLength(2000)],
  },

  // Settings form validation
  SETTINGS_FORM: {
    appName: [required(), minLength(2), maxLength(100)],
    appUrl: [required(), url()],
    adminEmail: [required(), email()],
    supportEmail: [email()], // Optional
    phoneNumber: [phone()], // Optional
    maxFileSize: [required(), number(), minNumber(1), maxNumber(100)],
    allowedFileTypes: [required(), minLength(1)],
  },

  // Search form validation
  SEARCH_FORM: {
    query: [required(), minLength(2), maxLength(100)],
    category: [required()],
    minPrice: [number(), minNumber(0)],
    maxPrice: [number(), minNumber(0)],
  },

  // File upload validation
  FILE_UPLOAD_FORM: {
    file: [required(), custom((value: File) => value instanceof File, "Please select a file")],
    description: [minLength(0), maxLength(500)],
    tags: [arrayOf([minLength(2), maxLength(20)], "All tags must be 2-20 characters")],
  },

  // Address form validation
  ADDRESS_FORM: {
    street: [required(), minLength(5), maxLength(200)],
    city: [required(), name(), minLength(2), maxLength(100)],
    state: [required(), name(), minLength(2), maxLength(100)],
    zipCode: [required(), pattern(/^\d{5}(-\d{4})?$/, "Please enter a valid zip code")],
    country: [required(), name(), minLength(2), maxLength(100)],
  },

  // Payment form validation
  PAYMENT_FORM: {
    cardNumber: [
      required(),
      pattern(/^\d{4}\s?\d{4}\s?\d{4}\s?\d{4}$/, "Please enter a valid card number"),
    ],
    expiryDate: [
      required(),
      pattern(/^(0[1-9]|1[0-2])\/\d{2}$/, "Please enter a valid expiry date (MM/YY)"),
    ],
    cvv: [required(), pattern(/^\d{3,4}$/, "Please enter a valid CVV")],
    cardholderName: [required(), name(), minLength(2), maxLength(100)],
    billingAddress: [required(), minLength(10), maxLength(200)],
  },

  // User management form validation
  USER_MANAGEMENT_FORM: {
    firstName: [required(), name(), minLength(2), maxLength(50)],
    lastName: [required(), name(), minLength(2), maxLength(50)],
    email: [required(), email()],
    username: [required(), username()],
    role: [required()],
    department: [required(), minLength(2), maxLength(100)],
    phoneNumber: [phone()], // Optional
    isActive: [
      required(),
      custom((value: boolean) => typeof value === "boolean", "Please select a status"),
    ],
  },

  // Generic form validation sets
  EMAIL_FIELD: [required(), email()],
  USERNAME_FIELD: [required(), username()],
  PHONE_FIELD: [required(), phone()],
  NAME_FIELD: [required(), name(), minLength(2), maxLength(50)],
  URL_FIELD: [required(), url()],
  NUMBER_FIELD: [required(), number()],
  PASSWORD_FIELD: [required(), passwordStrength()],
  TEXT_FIELD: [required(), minLength(1), maxLength(255)],
  LONG_TEXT_FIELD: [required(), minLength(10), maxLength(2000)],
  SHORT_TEXT_FIELD: [required(), minLength(1), maxLength(50)],

  // Optional field validation sets
  OPTIONAL_EMAIL: [email()],
  OPTIONAL_PHONE: [phone()],
  OPTIONAL_NAME: [name(), minLength(2), maxLength(50)],
  OPTIONAL_URL: [url()],
  OPTIONAL_NUMBER: [number()],
  OPTIONAL_TEXT: [minLength(0), maxLength(255)],

  // Date validation sets
  DATE_FIELD: [
    required(),
    custom((value: string) => !isNaN(Date.parse(value)), "Please enter a valid date"),
  ],
  FUTURE_DATE_FIELD: [
    required(),
    custom((value: string) => new Date(value) > new Date(), "Date must be in the future"),
  ],
  PAST_DATE_FIELD: [
    required(),
    custom((value: string) => new Date(value) < new Date(), "Date must be in the past"),
  ],

  // File validation sets
  IMAGE_FILE: [
    required(),
    custom(
      (value: File) => typeof value?.type === "string" && value.type.startsWith("image/"),
      "Please select an image file",
    ),
  ],
  DOCUMENT_FILE: [
    required(),
    custom(
      (value: File) =>
        typeof value?.type === "string" &&
        (value.type.includes("pdf") || value.type.includes("document")),
      "Please select a document file",
    ),
  ],
  ANY_FILE: [required(), custom((value: File) => value instanceof File, "Please select a file")],

  // Array validation sets
  TAGS_FIELD: [arrayOf([minLength(2), maxLength(20)], "All tags must be 2-20 characters")],
  MULTIPLE_SELECT_FIELD: [
    required(),
    custom(
      (value: any[]) => Array.isArray(value) && value.length > 0,
      "Please select at least one option",
    ),
  ],

  // Boolean validation sets
  CHECKBOX_FIELD: [
    required(),
    custom((value: boolean) => value === true, "This field must be checked"),
  ],
  OPTIONAL_CHECKBOX_FIELD: [
    custom((value: boolean) => typeof value === "boolean", "Please select a valid option"),
  ],
};
