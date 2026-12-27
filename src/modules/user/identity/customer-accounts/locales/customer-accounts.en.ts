export const en = {
  customerAccounts: {
    title: "Customer accounts",
    description: "Manage customer accounts created through self-registration or Data Exchange",
    empty: "No customer accounts yet",
    emptyDesc: "Customer accounts appear here after self-registration or Data Exchange bulk import",
    searchPlaceholder: "Search customer accounts...",

    // Column headers
    columns: {
      username: "Username",
      name: "Name",
      firstName: "First Name",
      lastName: "Last Name",
      middleName: "Middle Name",
      email: "Email",
      status: "Status",
      createdAt: "Joined",
      country: "Country",
      government: "Governorate",
      city: "City",
      notes: "Notes",
    },

    // Placeholders
    placeholders: {
      firstName: "Enter first name",
      lastName: "Enter last name",
      middleName: "Enter middle name",
      country: "Enter country",
      government: "Enter governorate",
      city: "Enter city",
      notes: "Optional notes...",
    },

    // Status labels
    status: {
      active: "Active",
      inactive: "Inactive",
    },

    // Row actions
    actions: {
      edit: "Edit Profile",
      delete: "Delete",
      activate: "Activate",
      deactivate: "Deactivate",
      unlock: "Unlock Account",
      view: "View Details",
    },

    // Bulk actions
    bulk: {
      activate: "Activate Selected",
      deactivate: "Deactivate Selected",
      delete: "Delete Selected",
    },

    // Toast messages
    updated: "Customer Account Updated",
    updatedDesc: "Customer account profile updated successfully.",
    deleted: "Customer Account Deleted",
    deletedDesc: "Customer account has been deleted successfully.",
    activated: "Customer Account Activated",
    activatedDesc: "Customer account has been activated.",
    deactivated: "Customer Account Deactivated",
    deactivatedDesc: "Customer account has been deactivated.",
    deactivateConfirmDesc: "Are you sure you want to deactivate this customer account?",
    unlocked: "Account Unlocked",
    unlockedDesc: "Customer account has been unlocked.",
    bulkActivated: "Bulk Activated",
    customerAccountsActivated: "customer accounts activated",
    bulkDeactivated: "Bulk Deactivated",
    customerAccountsDeactivated: "customer accounts deactivated",
    bulkDeleted: "Bulk Deleted",
    customerAccountsDeleted: "customer accounts deleted",

    // Dialog titles
    editTitle: "Edit Customer Account Profile",
    deleteTitle: "Delete Customer Account",
    deleteConfirm:
      "Are you sure you want to delete this customer account? This action cannot be undone.",

    // Stats
    totalCustomerAccounts: "Total Customer Accounts",
    activeCustomerAccounts: "Active",
  },
};
