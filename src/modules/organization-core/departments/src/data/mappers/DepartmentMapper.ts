import { Department } from "../../domain/entities/Department";
import type { DepartmentDto } from "../models/DepartmentModel";

/**
 * Department Mapper
 *
 * Converts DepartmentDto (API response) to immutable Department domain entity.
 */
export class DepartmentMapper {
  static toEntity(dto: DepartmentDto): Department {
    const fallbackName = dto.name ?? dto.nameEn ?? dto.nameAr ?? "";
    return new Department({
      id: dto.id,
      code: dto.code ?? "",
      name: fallbackName,
      nameEn: dto.nameEn ?? fallbackName,
      nameAr: dto.nameAr ?? "",
      branchId: dto.branchId ?? "",
      branchName: dto.branchName ?? null,
      parentDepartmentId: dto.parentDepartmentId ?? null,
      parentDepartmentName: dto.parentDepartmentName ?? null,
      description: dto.description ?? null,
      isActive: dto.isActive ?? true,
      createdAt: dto.createdAt ?? null,
      modifiedAt: dto.modifiedAt ?? null,
    });
  }
}
