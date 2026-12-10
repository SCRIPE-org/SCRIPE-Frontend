export const en = {
  academy: {
    sportsSetup: {
      title: "Sports Setup",
      subtitle:
        "Configure supported sports and disciplines without duplicating canonical sport definitions.",
      breadcrumbs: {
        academy: "Academy Operations",
        settings: "Settings & Locations",
        current: "Sports Setup",
      },
      actions: {
        syncRegistry: "Refresh Registry",
        addSport: "Add Sport",
        enableSport: "Enable Sport",
        disableSport: "Disable Sport",
        enable: "Enable",
        close: "Close",
      },
      kpi: {
        configuredSports: "Configured Sports",
        activeDisciplines: "Active Disciplines",
        linkedPrograms: "Sport-linked Programs",
        catalogParity: "Catalog Status",
        verified: "Canonical",
        unavailable: "Unavailable",
      },
      registry: {
        title: "Sport Registry",
        sportsCount: "{count} sports",
        searchPlaceholder: "Search sport or discipline...",
        emptySearch: "No sports match your search.",
        canonicalUnavailable:
          "The canonical SportsCore registry is empty. Ask an administrator to run the approved SportsCore production seed before configuring Academy sports.",
        disciplinesAndPrograms: "{disciplines} disciplines · {programs} programs",
      },
      config: {
        title: "Sport Configuration",
        selectedSport: "Selected Sport",
        defaultDescription: "Canonical sport mapping · tenant configuration",
        tabs: {
          overview: "Sport Overview",
          disciplines: "Disciplines",
          programs: "Programs",
        },
        metrics: {
          disciplines: "Disciplines",
          programs: "Programs",
          status: "Status",
        },
        supportedDisciplines: "Supported Disciplines",
        noDisciplines: "No active disciplines loaded for this sport.",
        disciplineActive: "Sanctioned",
        canonicalNote:
          "Sports Setup configures Academy sport use from SportsCore. Sport-specific evaluations remain decoupled from the generic catalog.",
        selectPrompt: "Select a sport from the registry.",
        noProgramsSummary: "{count} active programs linked to this sport.",
      },
      status: {
        enabled: "Enabled",
        disabled: "Disabled",
        active: "Active",
      },
      dialog: {
        title: "Add & Enable Sport",
        subtitle: "Search and enable canonical sports from the SportsCore registry.",
        searchPlaceholder: "Search canonical sports...",
        availableTitle: "Available to Enable ({count})",
        allEnabled: "All matching canonical sports are already enabled.",
        noMatches: "No canonical sports match this search.",
        canonicalUnavailable:
          "No canonical sports are available. Refreshing cannot create global taxonomy; an administrator must run the approved SportsCore seed.",
        alreadyEnabledTitle: "Already Enabled ({count})",
        codeLabel: "Code: {code}",
      },
      confirm: {
        disableTitle: "Disable Sport",
        disableDescription:
          'Disable "{name}" for this academy? Existing programs will remain intact, but new offerings will not allow this sport until re-enabled.',
        confirmDisable: "Disable Sport",
      },
      toast: {
        enabled: 'Sport "{name}" enabled and ready across programs and athlete intake.',
        disabled: 'Sport "{name}" disabled for this academy.',
        loadFailed: "Failed to load sports setup catalog.",
        actionFailed: "Failed to update sport status.",
      },
      unauthorized: {
        title: "Unauthorized",
        description: "You do not have permission to manage Academy sports configuration.",
      },
    },
  },
};
