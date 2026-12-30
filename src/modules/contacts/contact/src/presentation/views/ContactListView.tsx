/**
 * Contact List View
 *
 * Enterprise-grade People & Organizations directory workspace for Contacts.
 * Renders ContactsDirectoryView with full backwards compatibility.
 */
"use client";

import React from "react";
import { ContactsDirectoryView } from "./ContactsDirectoryView";

/**
 * Screen metadata for FLS and custom fields governance.
 */
export const CONTACT_SCREEN_CONFIG = {
  resource: "contacts",
  entityTypeKey: "contacts.contact",
} as const;

/**
 * Backward-compatible Contact List View wrapper around ContactsDirectoryView.
 */
export const ContactListView = React.memo(function ContactListView() {
  return <ContactsDirectoryView />;
});

export { ContactsDirectoryView };
