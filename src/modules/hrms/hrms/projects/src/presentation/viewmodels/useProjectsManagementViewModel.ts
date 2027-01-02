import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useI18n } from "@core/providers/i18n-provider";
import { useCurrentTenantId } from "@core/providers/tenant-context-provider";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { hrmsContainer } from "@modules/hrms/di";

export interface ProjectFormState {
  code: string;
  name: string;
  nameAr: string;
  clientName: string;
  contractReference: string;
  startDate: string;
  plannedEndDate: string;
  budgetAmount: string;
  projectManagerStaffId: string;
}

export interface SiteFormState {
  projectId: string;
  code: string;
  name: string;
  nameAr: string;
  city: string;
  address: string;
  latitude: string;
  longitude: string;
  geofenceRadiusMeters: string;
  requireGeofenceCheck: boolean;
  siteSupervisorStaffId: string;
  timeZone: string;
}

export interface AssignFormState {
  projectId: string;
  constructionSiteId: string;
  staffMemberId: string;
  roleOnProject: string;
  allocationPercentage: string;
  effectiveFrom: string;
  isPrimary: boolean;
}

const INITIAL_PROJECT_FORM: ProjectFormState = {
  code: "",
  name: "",
  nameAr: "",
  clientName: "",
  contractReference: "",
  startDate: "",
  plannedEndDate: "",
  budgetAmount: "",
  projectManagerStaffId: "",
};

const INITIAL_SITE_FORM: SiteFormState = {
  projectId: "",
  code: "",
  name: "",
  nameAr: "",
  city: "",
  address: "",
  latitude: "30.013056",
  longitude: "31.491318",
  geofenceRadiusMeters: "250",
  requireGeofenceCheck: true,
  siteSupervisorStaffId: "",
  timeZone: "Africa/Cairo",
};

const createInitialAssignForm = (): AssignFormState => ({
  projectId: "",
  constructionSiteId: "",
  staffMemberId: "",
  roleOnProject: "",
  allocationPercentage: "100",
  effectiveFrom: new Date().toISOString().slice(0, 10),
  isPrimary: true,
});

export function useProjectsManagementViewModel() {
  const { t } = useI18n();
  const tenantScope = useCurrentTenantId() ?? "platform";
  const toast = useEnhancedToast();
  const qc = useQueryClient();

  const [activeTab, setActiveTab] = useState("projects");
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [search, setSearch] = useState("");
  const [projectDialogOpen, setProjectDialogOpen] = useState(false);
  const [siteDialogOpen, setSiteDialogOpen] = useState(false);
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);

  const [projForm, setProjForm] = useState<ProjectFormState>(INITIAL_PROJECT_FORM);
  const [siteForm, setSiteForm] = useState<SiteFormState>(INITIAL_SITE_FORM);
  const [assignForm, setAssignForm] = useState<AssignFormState>(createInitialAssignForm);

  const projectsQ = useQuery({
    queryKey: ["hrms-projects", tenantScope, search],
    queryFn: () =>
      hrmsContainer.projectsRepository.listProjects({ search: search || undefined, pageSize: 100 }),
  });
  const projects = projectsQ.data?.items ?? [];
  const effectiveProjectId = selectedProjectId || projects[0]?.id || "";

  const sitesQ = useQuery({
    queryKey: ["hrms-sites", tenantScope, activeTab === "sites" ? "" : effectiveProjectId],
    queryFn: () => hrmsContainer.projectsRepository.listSites(undefined),
  });
  const sites = sitesQ.data ?? [];

  const assignmentsQ = useQuery({
    queryKey: ["hrms-project-assignments", tenantScope, effectiveProjectId],
    queryFn: () => hrmsContainer.projectsRepository.listAssignments(effectiveProjectId),
    enabled: Boolean(effectiveProjectId),
  });
  const assignments = assignmentsQ.data ?? [];

  const invalidateAll = () => {
    void qc.invalidateQueries({ queryKey: ["hrms-projects", tenantScope] });
    void qc.invalidateQueries({ queryKey: ["hrms-sites", tenantScope] });
    void qc.invalidateQueries({ queryKey: ["hrms-project-assignments", tenantScope] });
  };

  const createProjectM = useMutation({
    mutationFn: () =>
      hrmsContainer.projectsRepository.createProject({
        code: projForm.code,
        name: projForm.name,
        nameAr: projForm.nameAr || undefined,
        clientName: projForm.clientName || undefined,
        contractReference: projForm.contractReference || undefined,
        startDate: projForm.startDate || undefined,
        plannedEndDate: projForm.plannedEndDate || undefined,
        budgetAmount: projForm.budgetAmount ? Number(projForm.budgetAmount) : undefined,
        projectManagerStaffId: projForm.projectManagerStaffId || undefined,
      }),
    onSuccess: () => {
      toast.success(t("hrmsProjects.messages.created"));
      setProjectDialogOpen(false);
      setProjForm(INITIAL_PROJECT_FORM);
      invalidateAll();
    },
    onError: (e: unknown) =>
      toast.error(e instanceof Error ? e.message : t("hrmsProjects.messages.error")),
  });

  const statusM = useMutation({
    mutationFn: ({ id, status }: { id: string; status: number }) =>
      hrmsContainer.projectsRepository.changeProjectStatus(id, status),
    onSuccess: () => {
      toast.success(t("hrmsProjects.messages.statusChanged"));
      invalidateAll();
    },
    onError: (e: unknown) =>
      toast.error(e instanceof Error ? e.message : t("hrmsProjects.messages.error")),
  });

  const deleteProjectM = useMutation({
    mutationFn: (id: string) => hrmsContainer.projectsRepository.deleteProject(id),
    onSuccess: () => {
      toast.success(t("hrmsProjects.messages.deleted"));
      invalidateAll();
    },
    onError: (e: unknown) =>
      toast.error(e instanceof Error ? e.message : t("hrmsProjects.messages.error")),
  });

  const createSiteM = useMutation({
    mutationFn: () =>
      hrmsContainer.projectsRepository.createSite({
        projectId: siteForm.projectId || effectiveProjectId,
        code: siteForm.code,
        name: siteForm.name,
        nameAr: siteForm.nameAr || undefined,
        city: siteForm.city || undefined,
        address: siteForm.address || undefined,
        latitude: siteForm.latitude ? Number(siteForm.latitude) : undefined,
        longitude: siteForm.longitude ? Number(siteForm.longitude) : undefined,
        geofenceRadiusMeters: Number(siteForm.geofenceRadiusMeters || 200),
        requireGeofenceCheck: siteForm.requireGeofenceCheck,
        siteSupervisorStaffId: siteForm.siteSupervisorStaffId || undefined,
        timeZone: siteForm.timeZone || "Africa/Cairo",
      }),
    onSuccess: () => {
      toast.success(t("hrmsProjects.messages.created"));
      setSiteDialogOpen(false);
      setSiteForm(INITIAL_SITE_FORM);
      invalidateAll();
    },
    onError: (e: unknown) =>
      toast.error(e instanceof Error ? e.message : t("hrmsProjects.messages.error")),
  });

  const assignM = useMutation({
    mutationFn: () =>
      hrmsContainer.projectsRepository.assignStaff({
        projectId: assignForm.projectId || effectiveProjectId,
        constructionSiteId: assignForm.constructionSiteId || undefined,
        staffMemberId: assignForm.staffMemberId,
        roleOnProject: assignForm.roleOnProject || undefined,
        allocationPercentage: Number(assignForm.allocationPercentage || 100),
        effectiveFrom: assignForm.effectiveFrom,
        isPrimary: assignForm.isPrimary,
      }),
    onSuccess: () => {
      toast.success(t("hrmsProjects.messages.created"));
      setAssignDialogOpen(false);
      setAssignForm(createInitialAssignForm());
      invalidateAll();
    },
    onError: (e: unknown) =>
      toast.error(e instanceof Error ? e.message : t("hrmsProjects.messages.error")),
  });

  const endAssignM = useMutation({
    mutationFn: (id: string) =>
      hrmsContainer.projectsRepository.endAssignment(id, new Date().toISOString().slice(0, 10)),
    onSuccess: () => {
      toast.success(t("hrmsProjects.messages.ended"));
      invalidateAll();
    },
    onError: (e: unknown) =>
      toast.error(e instanceof Error ? e.message : t("hrmsProjects.messages.error")),
  });

  return {
    activeTab,
    setActiveTab,
    effectiveProjectId,
    setSelectedProjectId,
    search,
    setSearch,
    projects,
    isLoadingProjects: projectsQ.isLoading,
    sites,
    isLoadingSites: sitesQ.isLoading,
    assignments,
    isLoadingAssignments: assignmentsQ.isLoading,
    projectDialogOpen,
    setProjectDialogOpen,
    siteDialogOpen,
    setSiteDialogOpen,
    assignDialogOpen,
    setAssignDialogOpen,
    projForm,
    setProjForm,
    siteForm,
    setSiteForm,
    assignForm,
    setAssignForm,
    createProject: () => createProjectM.mutate(),
    isCreatingProject: createProjectM.isPending,
    changeProjectStatus: (id: string, status: number) => statusM.mutate({ id, status }),
    deleteProject: (id: string) => deleteProjectM.mutate(id),
    createSite: () => createSiteM.mutate(),
    isCreatingSite: createSiteM.isPending,
    assignStaff: () => assignM.mutate(),
    isAssigningStaff: assignM.isPending,
    endAssignment: (id: string) => endAssignM.mutate(id),
  };
}
