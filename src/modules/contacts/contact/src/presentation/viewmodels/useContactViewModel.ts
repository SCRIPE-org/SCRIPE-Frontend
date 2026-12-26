/**
 * Contact ViewModel
 *
 * Handles all state management for the Contact list view.
 * Uses useCrudViewModel for standard CRUD operations.
 */
"use client";

import { useCrudViewModel } from "@core/crud/hooks/useCrudViewModel";
import { qk } from "@core/common/query-keys";
import { getContactsContainer } from "../../../../di";
import type { Contact } from "../../domain/entities/Contact";

/**
 * Documentation for module export
 */
export function useContactViewModel() {
  const { contactRepository } = getContactsContainer();

  const vm = useCrudViewModel(
    [...qk.contacts.crud("contact")],
    {
      getAll: async (params) => {
        const res = await contactRepository.getAll({
          page: params.page,
          pageSize: params.pageSize,
          search: params.search,
        });
        return {
          items: res.items || [],
          pagination: {
            itemsCount: res.totalCount,
            pageSize: params.pageSize,
            page: params.page,
            pagesCount: res.totalPages,
          },
        };
      },
      create: async (data) => {
        const id = await contactRepository.create(data as Record<string, unknown>);
        return { id } as unknown as Contact;
      },
      update: async (id, data) => {
        await contactRepository.update(id, data as Record<string, unknown>);
        return { id } as unknown as Contact;
      },
      delete: async (id) => {
        await contactRepository.delete(id);
      },
    },
    { deferSuccessEffects: true },
  );

  return { vm };
}
