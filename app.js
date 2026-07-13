(function () {
  "use strict";

  var DB_NAME = "theater-manager-db";
  var DB_VERSION = 6;
  var STORES = ["shows", "events", "resources", "rooms", "unavailability", "contacts", "quotes", "requests", "technicalSheets", "notes"];
  var START_HOUR = 7;
  var END_HOUR = 24;
  var TOTAL_MINUTES = (END_HOUR - START_HOUR) * 60;

  var RESOURCE_CATEGORIES = [
    { id: "audiovisivi", label: "Audiovisivi" },
    { id: "attrezzeria", label: "Attrezzeria" },
    { id: "direzione-di-scena", label: "Direzione di Scena" },
    { id: "elettricisti", label: "Elettricisti" },
    { id: "macchinisti", label: "Macchinisti" },
    { id: "sartoria", label: "Sartoria" }
  ];

  var RESOURCE_GROUPS = [
    {
      type: "person",
      label: "Persone",
      categories: RESOURCE_CATEGORIES
    },
    {
      type: "material",
      label: "Materiali",
      categories: RESOURCE_CATEGORIES
    }
  ];

  var DEFAULT_ROOMS = [
    { id: "room-main", name: "Sala Grande", capacity: 820 },
    { id: "room-ridotto", name: "Ridotto", capacity: 180 },
    { id: "room-prove", name: "Sala Prove", capacity: 90 },
    { id: "room-palco", name: "Palco Esterno", capacity: 420 }
  ];

  var DEFAULT_RESOURCES = [
    { id: "res-electricians", type: "person", category: "elettricisti", name: "Squadra elettricisti", firstName: "Squadra", lastName: "elettricisti", phone: "", email: "" },
    { id: "res-stage", type: "person", category: "macchinisti", name: "Squadra macchinisti", firstName: "Squadra", lastName: "macchinisti", phone: "", email: "" },
    { id: "res-av-tech", type: "person", category: "audiovisivi", name: "Tecnici audiovisivi", firstName: "Tecnici", lastName: "audiovisivi", phone: "", email: "" },
    { id: "res-costume-studio", type: "person", category: "sartoria", name: "Sartoria costumi", firstName: "Sartoria", lastName: "costumi", phone: "", email: "" },
    { id: "res-electric-kit", type: "material", category: "elettricisti", name: "Quadro elettrico mobile", brand: "Quadro", model: "elettrico mobile", quantity: 1 },
    { id: "res-stage-kit", type: "material", category: "macchinisti", name: "Attrezzatura di palco", brand: "Attrezzatura", model: "di palco", quantity: 1 },
    { id: "res-av-kit", type: "material", category: "audiovisivi", name: "Impianto audio/video", brand: "Impianto", model: "audio/video", quantity: 1 },
    { id: "res-costume-rack", type: "material", category: "sartoria", name: "Stand costumi", brand: "Stand", model: "costumi", quantity: 1 }
  ];

  var COLORS = [
    "#8d1f2d",
    "#246a5f",
    "#5f4a8b",
    "#965f1f",
    "#2f5f95",
    "#a44a3f",
    "#386641",
    "#6d597a",
    "#bc6c25",
    "#4d7c8a",
    "#7f5539",
    "#3d405b"
  ];

  // Palette di colori per ogni sala
  var ROOM_COLOR_PALETTES = {
    "room-main": {
      show: "#8d1f2d",
      prova: "#a44a3f",
      replica: "#c2596a",
      allestimento: "#d17f7f",
      appointment: "#e6b3b3"
    },
    "room-ridotto": {
      show: "#2f5f95",
      prova: "#4d7c8a",
      replica: "#6b95a8",
      allestimento: "#89afc0",
      appointment: "#a7c9d8"
    },
    "room-prove": {
      show: "#246a5f",
      prova: "#3d8575",
      replica: "#569f8f",
      allestimento: "#6fb9a9",
      appointment: "#88d3c3"
    },
    "room-palco": {
      show: "#965f1f",
      prova: "#b5792a",
      replica: "#d49335",
      allestimento: "#f3ad40",
      appointment: "#f5c76d"
    }
  };

  function generateRoomColorPalette(roomId) {
    // Se la sala ha già una palette, usala
    if (ROOM_COLOR_PALETTES[roomId]) {
      return ROOM_COLOR_PALETTES[roomId];
    }

    // Genera una palette basata sull'ID della sala
    var hash = 0;
    for (var i = 0; i < roomId.length; i += 1) {
      hash = (hash + roomId.charCodeAt(i) * (i + 1)) % 360;
    }

    // Colore base in HSL
    var baseHue = hash;
    
    // Crea una palette con 5 varianti
    var palette = {
      show: hslToHex(baseHue, 60, 35),           // Scuro
      prova: hslToHex(baseHue, 55, 45),          // Medio scuro
      replica: hslToHex(baseHue, 50, 55),        // Medio
      allestimento: hslToHex(baseHue, 45, 65),   // Medio chiaro
      appointment: hslToHex(baseHue, 40, 75)     // Chiaro
    };

    // Salva la palette in cache per il prossimo accesso
    ROOM_COLOR_PALETTES[roomId] = palette;
    return palette;
  }

  function hslToHex(hue, saturation, lightness) {
    hue = hue % 360;
    saturation = Math.max(0, Math.min(100, saturation));
    lightness = Math.max(0, Math.min(100, lightness));

    var c = (1 - Math.abs(2 * lightness / 100 - 1)) * saturation / 100;
    var hPrime = hue / 60;
    var x = c * (1 - Math.abs(hPrime % 2 - 1));
    var r, g, b;

    if (hPrime < 1) {
      r = c; g = x; b = 0;
    } else if (hPrime < 2) {
      r = x; g = c; b = 0;
    } else if (hPrime < 3) {
      r = 0; g = c; b = x;
    } else if (hPrime < 4) {
      r = 0; g = x; b = c;
    } else if (hPrime < 5) {
      r = x; g = 0; b = c;
    } else {
      r = c; g = 0; b = x;
    }

    var m = lightness / 100 - c / 2;
    r = Math.round((r + m) * 255);
    g = Math.round((g + m) * 255);
    b = Math.round((b + m) * 255);

    return "#" + ("0" + r.toString(16)).slice(-2) + ("0" + g.toString(16)).slice(-2) + ("0" + b.toString(16)).slice(-2);
  }

  var state = {
    storage: null,
    storageLabel: "DB locale attivo",
    section: "calendar",
    view: "week",
    cursor: new Date(),
    shows: [],
    events: [],
    resources: [],
    rooms: [],
    unavailability: [],
    contacts: [],
    quotes: [],
    requests: [],
    technicalSheets: [],
    search: "",
    showDraft: {
      periods: [],
      resourceAssignments: [],
      expenses: [],
      removedAttachmentTypes: [],
      newAttachmentPreviews: {}
    },
    sectionSearch: "",
    resourceGroupMode: "type",
    resourceTypeFilter: "",
    resourceCategoryFilter: "",
    materialTypeFilter: "",
    materialCategoryFilter: "",
    materialFromDate: "",
    materialToDate: "",
    calendarRoomFilter: "",
    calendarBulkShowId: "",
    calendarSelectionMode: false,
    selectedCalendarEventIds: [],
    assignmentEventId: null,
    expenseReportShowId: "",
    expenseReportNoteNumber: 1,
    expenseSummarySelectedShowIds: [],
    showExpenseEditingId: ""
  };

  var el = {};
  var TECHNICAL_SECTIONS = [
    {
      heading: "Informazioni generali",
      fields: [
        { id: "technicalTitle", label: "Titolo dello spettacolo" },
        { id: "technicalCompany", label: "Compagnia / Produzione" },
        { id: "technicalDirector", label: "Regia" },
        { id: "technicalAuthor", label: "Autore / Drammaturgia" },
        { id: "technicalDuration", label: "Durata complessiva" },
        { id: "technicalInterpreti", label: "Numero interpreti" },
        { id: "technicalTouring", label: "Numero persone in tournée" },
        { id: "technicalMinors", label: "Presenza minori / animali / effetti speciali" },
        { id: "technicalNeeds", label: "Necessità particolari (acqua, fumo, neve, fuoco, ecc.)" },
        { id: "technicalMaterialGeneral", label: "Materiale richiesto" },
        { id: "technicalNotesGeneral", label: "Note" }
      ]
    },
    {
      heading: "Esigenze di palco",
      fields: [
        { id: "technicalStageDimensions", label: "Dimensioni minime palco (L x P x H)" },
        { id: "technicalGridHeight", label: "Altezza graticcia" },
        { id: "technicalWings", label: "Quinte necessarie" },
        { id: "technicalBackdrop", label: "Fondale richiesto (nero, ciclorama, teli propri)" },
        { id: "technicalFloor", label: "Pavimentazione richiesta (linoleum, nero danza, tappeto scenico)" },
        { id: "technicalStageLoad", label: "Carico massimo palco" },
        { id: "technicalClearStage", label: "Necessità di palco sgombro" },
        { id: "technicalDarkness", label: "Necessità di buio per montaggio/prove" },
        { id: "technicalSpecialStructures", label: "Presenza di botole, passerelle, piani inclinati" },
        { id: "technicalMaterialStage", label: "Materiale richiesto" },
        { id: "technicalNotesStage", label: "Note" }
      ]
    },
    {
      heading: "Scenografia",
      fields: [
        { id: "technicalSceneryDescription", label: "Descrizione elementi scenici" },
        { id: "technicalScenerySizes", label: "Ingombri e pesi" },
        { id: "technicalSceneryAssembly", label: "Modalità di montaggio/smontaggio" },
        { id: "technicalSceneryTechs", label: "Numero tecnici necessari" },
        { id: "technicalSceneryRigging", label: "Necessità di americana o punti di tiro" },
        { id: "technicalSceneryMotors", label: "Necessità di motori/paranchi" },
        { id: "technicalScenerySuspended", label: "Elementi sospesi o in movimento" },
        { id: "technicalSceneryStorage", label: "Necessità di deposito/magazzino" },
        { id: "technicalScenerySketch", label: "Bozzetti", type: "file" },
        { id: "technicalSceneryPlan", label: "Pianta", type: "file" },
        { id: "technicalMaterialScenery", label: "Materiale richiesto" },
        { id: "technicalNotesScenery", label: "Note" }
      ]
    },
    {
      heading: "Luci",
      fields: [
        { id: "technicalLightingPlot", label: "Pianta luci", type: "file" },
        { id: "technicalLightingFixtures", label: "Lista proiettori richiesti" },
        { id: "technicalLightingDmx", label: "Numero canali DMX" },
        { id: "technicalLightingDimmer", label: "Numero dimmer" },
        { id: "technicalLightingConsole", label: "Consolle richiesta" },
        { id: "technicalLightingHaze", label: "Necessità haze/fog" },
        { id: "technicalLightingBlackout", label: "Black-out rapidi" },
        { id: "technicalLightingSetup", label: "Tempo montaggio luci" },
        { id: "technicalLightingTech", label: "Tecnico luci al seguito (sì/no)" },
        { id: "technicalMaterialLighting", label: "Materiale richiesto" },
        { id: "technicalNotesLighting", label: "Note" }
      ]
    },
    {
      heading: "Audio",
      fields: [
        { id: "technicalAudioSystem", label: "Impianto richiesto (potenza minima)" },
        { id: "technicalAudioMixer", label: "Mixer richiesto" },
        { id: "technicalAudioMics", label: "Microfoni necessari (radio, archetto, panoramici)" },
        { id: "technicalAudioMonitors", label: "Monitor palco (numero e posizione)" },
        { id: "technicalAudioPlayback", label: "Playback (computer/software)" },
        { id: "technicalAudioDi", label: "DI box necessarie" },
        { id: "technicalAudioLines", label: "Linee audio aggiuntive" },
        { id: "technicalAudioTech", label: "Tecnico audio al seguito (sì/no)" },
        { id: "technicalMaterialAudio", label: "Materiale richiesto" },
        { id: "technicalNotesAudio", label: "Note" }
      ]
    },
    {
      heading: "Video / Proiezioni",
      fields: [
        { id: "technicalVideoProjectors", label: "Proiettori richiesti (lumen, ottiche)" },
        { id: "technicalVideoScreens", label: "Schermi o superfici di proiezione" },
        { id: "technicalVideoFormat", label: "Risoluzione/formato contenuti" },
        { id: "technicalVideoServer", label: "Server video richiesto (Resolume, QLab, ecc.)" },
        { id: "technicalVideoCables", label: "Cavi necessari (SDI/HDMI/Ethernet)" },
        { id: "technicalVideoTech", label: "Tecnico video al seguito (sì/no)" },
        { id: "technicalMaterialVideo", label: "Materiale richiesto" },
        { id: "technicalNotesVideo", label: "Note" }
      ]
    },
    {
      heading: "Costumi / Trucco",
      fields: [
        { id: "technicalCostumeCount", label: "Numero costumi" },
        { id: "technicalDressingNeeds", label: "Necessità camerini (numero e capienza)" },
        { id: "technicalMakeupStations", label: "Postazioni trucco" },
        { id: "technicalLaundry", label: "Lavatrice/asciugatrice" },
        { id: "technicalIroning", label: "Stireria" },
        { id: "technicalCostumeTailor", label: "Sartoria al seguito (sì/no)" },
        { id: "technicalMaterialCostume", label: "Materiale richiesto" },
        { id: "technicalNotesCostume", label: "Note" }
      ]
    },
    {
      heading: "Effetti speciali",
      fields: [
        { id: "technicalEffectsHaze", label: "Fumo / Haze" },
        { id: "technicalEffectsSnow", label: "Neve / Bolle" },
        { id: "technicalEffectsPyro", label: "Pirotecnica (con certificazioni)" },
        { id: "technicalEffectsWater", label: "Acqua / Liquidi" },
        { id: "technicalEffectsFire", label: "Fiamme libere" },
        { id: "technicalEffectsLaser", label: "Laser" },
        { id: "technicalEffectsPermits", label: "Autorizzazioni necessarie" },
        { id: "technicalMaterialEffects", label: "Materiale richiesto" },
        { id: "technicalNotesEffects", label: "Note" }
      ]
    },
    {
      heading: "Personale richiesto in loco",
      fields: [
        { id: "technicalPersonnelMachinists", label: "Macchinisti" },
        { id: "technicalPersonnelElectricians", label: "Elettricisti / Luci" },
        { id: "technicalPersonnelSound", label: "Fonici" },
        { id: "technicalPersonnelVideo", label: "Video" },
        { id: "technicalPersonnelStageDirector", label: "Direzione di scena" },
        { id: "technicalPersonnelRiggers", label: "Attrezzisti" },
        { id: "technicalPersonnelHouse", label: "Personale di sala" },
        { id: "technicalPersonnelLoaders", label: "Facchini per carico/scarico" },
        { id: "technicalPersonnelHelpers", label: "Aiuti richiesti (specificare numero e mansione)" },
        { id: "technicalMaterialPersonnel", label: "Materiale richiesto" },
        { id: "technicalNotesPersonnel", label: "Note" }
      ]
    },
    {
      heading: "Logistica",
      fields: [
        { id: "technicalLogisticsVehicles", label: "Numero mezzi in arrivo (furgoni/camion)" },
        { id: "technicalLogisticsArrival", label: "Orari arrivo e scarico" },
        { id: "technicalLogisticsParking", label: "Parcheggio custodito" },
        { id: "technicalLogisticsLift", label: "Montacarichi" },
        { id: "technicalLogisticsBuildTime", label: "Tempi montaggio" },
        { id: "technicalLogisticsStrikeTime", label: "Tempi smontaggio" },
        { id: "technicalLogisticsAccommodation", label: "Pernottamenti necessari" },
        { id: "technicalLogisticsCatering", label: "Catering / pasti" },
        { id: "technicalLogisticsAccess", label: "Accesso carico/scarico (rampe, altezze, limiti)" },
        { id: "technicalMaterialLogistics", label: "Materiale richiesto" },
        { id: "technicalNotesLogistics", label: "Note" }
      ]
    },
    {
      heading: "Calendario operativo",
      fields: [
        { id: "technicalScheduleArrival", label: "Giorno/orario arrivo" },
        { id: "technicalScheduleBuild", label: "Giorno/orario montaggio" },
        { id: "technicalScheduleRehearsal", label: "Giorno/orario prove" },
        { id: "technicalScheduleShow", label: "Giorno/orario spettacolo" },
        { id: "technicalScheduleStrike", label: "Giorno/orario smontaggio" },
        { id: "technicalScheduleReplicas", label: "Eventuali repliche" },
        { id: "technicalMaterialSchedule", label: "Materiale richiesto" },
        { id: "technicalNotesSchedule", label: "Note" }
      ]
    },
    {
      heading: "Sicurezza",
      fields: [
        { id: "technicalSafetyRisks", label: "Rischi specifici dello spettacolo" },
        { id: "technicalSafetyDpi", label: "DPI necessari" },
        { id: "technicalSafetyElectric", label: "Certificazioni elettriche" },
        { id: "technicalSafetyFire", label: "Certificazioni ignifugazione materiali" },
        { id: "technicalSafetyEmergency", label: "Procedure emergenza" },
        { id: "technicalSafetyCompanySafety", label: "Responsabile sicurezza compagnia" },
        { id: "technicalSafetyVenueSafety", label: "Responsabile sicurezza teatro ospitante" },
        { id: "technicalMaterialSafety", label: "Materiale richiesto" },
        { id: "technicalNotesSafety", label: "Note" }
      ]
    },
    {
      heading: "Allegati",
      fields: [
        { id: "technicalAttachments", label: "Allegati e documenti" },
        { id: "technicalMaterialAttachments", label: "Materiale richiesto" },
        { id: "technicalNotesAttachments", label: "Note" }
      ]
    },
    {
      heading: "Contatti",
      fields: [
        { id: "technicalContacts", label: "Contatti utili" },
        { id: "technicalMaterialContacts", label: "Materiale richiesto" },
        { id: "technicalNotesContacts", label: "Note" }
      ]
    }
  ];
  var contactSubmitInProgress = false;
  var currentViewerAttachment = null;
  var currentRequestPreviewRequest = null;

  document.addEventListener("DOMContentLoaded", init);

  async function init() {
    collectElements();
    document.querySelectorAll('form').forEach(function (form) {
      form.noValidate = true;
    });
    populateResourceFilterOptions();
    bindEvents();
    updateCategoryOptions();

    state.storage = await initStorage();
    el.storageStatus.textContent = state.storageLabel;

    await loadData();
    renderAll();
  }

  function collectElements() {
    el.storageStatus = document.getElementById("storageStatus");
    el.pageTitle = document.getElementById("pageTitle");
    el.printPageTitle = document.getElementById("printPageTitle");
    el.globalSearch = document.getElementById("globalSearch");
    el.printSectionButton = document.getElementById("printSectionButton");
    el.addEventButton = document.getElementById("addEventButton");
    el.addShowButton = document.getElementById("addShowButton");
    el.noteText = document.getElementById("noteText");
    el.addNoteButton = document.getElementById("addNoteButton");
    el.notesList = document.getElementById("notesList");
    el.showForm = document.getElementById("showForm");
    el.showResourceGrid = document.getElementById("showResourceGrid");
    el.eventRoom = document.getElementById("eventRoom");
    el.showDuration = document.getElementById("showDuration");
    el.showResourceType = document.getElementById("showResourceType");
    el.showResourceCategory = document.getElementById("showResourceCategory");
    el.showResourceSelect = document.getElementById("showResourceSelect");
    el.showResourceQuantity = document.getElementById("showResourceQuantity");
    el.addShowResourceButton = document.getElementById("addShowResourceButton");
    el.showExpenseDepartment = document.getElementById("showExpenseDepartment");
    el.showExpenseAmount = document.getElementById("showExpenseAmount");
    el.showExpensePaymentType = document.getElementById("showExpensePaymentType");
    el.showExpenseNoteNumber = document.getElementById("showExpenseNoteNumber");
    el.showExpensePurchaseDate = document.getElementById("showExpensePurchaseDate");
    el.showExpenseStore = document.getElementById("showExpenseStore");
    el.showExpenseDetail = document.getElementById("showExpenseDetail");
    el.showAttachmentTechnical = document.getElementById("showAttachmentTechnical");
    el.showAttachmentScene = document.getElementById("showAttachmentScene");
    el.showAttachmentLighting = document.getElementById("showAttachmentLighting");
    el.showAttachmentCostume = document.getElementById("showAttachmentCostume");
    el.showAttachmentTechnicalInfo = document.getElementById("showAttachmentTechnicalInfo");
    el.showAttachmentSceneInfo = document.getElementById("showAttachmentSceneInfo");
    el.showAttachmentLightingInfo = document.getElementById("showAttachmentLightingInfo");
    el.showAttachmentCostumeInfo = document.getElementById("showAttachmentCostumeInfo");
    el.addShowExpenseButton = document.getElementById("addShowExpenseButton");
    el.cancelShowExpenseEditButton = document.getElementById("cancelShowExpenseEditButton");
    el.showExpenseList = document.getElementById("showExpenseList");
    el.showExpenseTotal = document.getElementById("showExpenseTotal");
    el.showList = document.getElementById("showList");
    el.archivedShowList = document.getElementById("archivedShowList");
    el.expenseReportShowSelect = document.getElementById("expenseReportShowSelect");
    el.expenseReportNoteNumber = document.getElementById("expenseReportNoteNumber");
    el.expenseReportDeliveredAdmin = document.getElementById("expenseReportDeliveredAdmin");
    el.expenseReportDeliveredAdminDate = document.getElementById("expenseReportDeliveredAdminDate");
    el.expenseReportTitle = document.getElementById("expenseReportTitle");
    el.expenseReportNoteDisplay = document.getElementById("expenseReportNoteDisplay");
    el.expenseReportList = document.getElementById("expenseReportList");
    el.expenseReportTotal = document.getElementById("expenseReportTotal");
    el.printExpenseReportButton = document.getElementById("printExpenseReportButton");
    el.expenseSummaryShowList = document.getElementById("expenseSummaryShowList");
    el.selectAllExpenseSummaryShowsButton = document.getElementById("selectAllExpenseSummaryShowsButton");
    el.clearAllExpenseSummaryShowsButton = document.getElementById("clearAllExpenseSummaryShowsButton");
    el.printExpenseSummaryButton = document.getElementById("printExpenseSummaryButton");
    el.metrics = document.getElementById("metrics");
    el.periodTitle = document.getElementById("periodTitle");
    el.calendarRoot = document.getElementById("calendarRoot");
    el.previousPeriod = document.getElementById("previousPeriod");
    el.nextPeriod = document.getElementById("nextPeriod");
    el.todayButton = document.getElementById("todayButton");
    el.eventModal = document.getElementById("eventModal");
    el.eventForm = document.getElementById("eventForm");
    el.eventFormError = document.getElementById("eventFormError");
    el.eventShow = document.getElementById("eventShow");
    el.eventDateList = document.getElementById("eventDateList");
    el.addEventDateButton = document.getElementById("addEventDateButton");
    el.eventType = document.getElementById("eventType");
    el.eventTitle = document.getElementById("eventTitle");
    el.eventTourneKind = document.getElementById("eventTourneKind");
    el.eventCity = document.getElementById("eventCity");
    el.eventTheater = document.getElementById("eventTheater");
    el.enableRepeatPeriod = document.getElementById("enableRepeatPeriod");
    el.repeatPeriodSection = document.getElementById("repeatPeriodSection");
    el.repeatEventType = document.getElementById("repeatEventType");
    el.repeatStartDate = document.getElementById("repeatStartDate");
    el.repeatEndDate = document.getElementById("repeatEndDate");
    el.repeatStartTime = document.getElementById("repeatStartTime");
    el.repeatEndTime = document.getElementById("repeatEndTime");
    el.generateRepeatDates = document.getElementById("generateRepeatDates");
    el.eventDetailModal = document.getElementById("eventDetailModal");
    el.eventDetailBody = document.getElementById("eventDetailBody");
    el.resourceScheduleModal = document.getElementById("resourceScheduleModal");
    el.resourceScheduleBody = document.getElementById("resourceScheduleBody");
    el.showDetailModal = document.getElementById("showDetailModal");
    el.showDetailBody = document.getElementById("showDetailBody");
    el.unavailabilityModal = document.getElementById("unavailabilityModal");
    el.unavailabilityForm = document.getElementById("unavailabilityForm");
    el.unavailabilityList = document.getElementById("unavailabilityList");
    el.unavailabilityError = document.getElementById("unavailabilityError");
    el.assignmentModal = document.getElementById("assignmentModal");
    el.assignmentSummary = document.getElementById("assignmentSummary");
    el.assignmentForm = document.getElementById("assignmentForm");
    el.assignmentGrid = document.getElementById("assignmentGrid");
    el.assignmentError = document.getElementById("assignmentError");
    el.attachmentViewerModal = document.getElementById("attachmentViewerModal");
    el.attachmentViewerBody = document.getElementById("attachmentViewerBody");
    el.resourceForm = document.getElementById("resourceForm");
    el.resetResourceForm = document.getElementById("resetResourceForm");
    el.cancelResourceForm = document.getElementById("cancelResourceForm");
    el.resourceType = document.getElementById("resourceType");
    el.resourceCategory = document.getElementById("resourceCategory");
    el.resourceCost = document.getElementById("resourceCost");
    el.resourceFilterType = document.getElementById("resourceFilterType");
    el.resourceFilterCategory = document.getElementById("resourceFilterCategory");
    el.resourceList = document.getElementById("resourceList");
    el.addContactButton = document.getElementById("addContactButton");
    el.contactForm = document.getElementById("contactForm");
    el.contactSaveButton = el.contactForm ? el.contactForm.querySelector('button[type="submit"]') : null;
    el.contactId = document.getElementById("contactId");
    el.contactFirstName = document.getElementById("contactFirstName");
    el.contactLastName = document.getElementById("contactLastName");
    el.contactCompany = document.getElementById("contactCompany");
    el.contactTheater = document.getElementById("contactTheater");
    el.contactRole = document.getElementById("contactRole");
    el.contactEmail = document.getElementById("contactEmail");
    el.contactPhone = document.getElementById("contactPhone");
    el.contactNotes = document.getElementById("contactNotes");
    el.cancelContactForm = document.getElementById("cancelContactForm");
    el.contactList = document.getElementById("contactList");
    el.contactMessage = document.getElementById("contactMessage");
    el.materialSummary = document.getElementById("materialSummary");
    el.materialsList = document.getElementById("materialsList");
    el.materialTypeFilter = document.getElementById("materialTypeFilter");
    el.materialCategoryFilter = document.getElementById("materialCategoryFilter");
    el.materialFromDate = document.getElementById("materialFromDate");
    el.materialToDate = document.getElementById("materialToDate");
    el.sectionSearch = document.getElementById("sectionSearch");
    el.searchResults = document.getElementById("searchResults");
    el.calendarRoomFilter = document.getElementById("calendarRoomFilter");
    el.calendarShowSelect = document.getElementById("calendarShowSelect");
    el.deleteShowFromCalendarButton = document.getElementById("deleteShowFromCalendarButton");
    el.calendarEventBulkEdit = document.getElementById("calendarEventBulkEdit");
    el.calendarSelectionStatus = document.getElementById("calendarSelectionStatus");
    el.toggleCalendarSelectionModeButton = document.getElementById("toggleCalendarSelectionModeButton");
    el.editSelectedCalendarEventsButton = document.getElementById("editSelectedCalendarEventsButton");
    el.clearSelectedCalendarEventsButton = document.getElementById("clearSelectedCalendarEventsButton");
    el.calendarShowSummary = document.getElementById("calendarShowSummary");
    el.calendarShowSummaryTitle = document.getElementById("calendarShowSummaryTitle");
    el.calendarShowSummaryList = document.getElementById("calendarShowSummaryList");
    el.printCalendarShowSummaryButton = document.getElementById("printCalendarShowSummaryButton");
    el.roomColorLegend = document.getElementById("roomColorLegend");
    el.calendarColorLegend = document.getElementById("calendarColorLegend");
    el.addQuoteButton = document.getElementById("addQuoteButton");
    el.quoteForm = document.getElementById("quoteForm");
    el.quoteId = document.getElementById("quoteId");
    el.quoteShow = document.getElementById("quoteShow");
    el.quoteName = document.getElementById("quoteName");
    el.quoteFile = document.getElementById("quoteFile");
    el.quoteFileInfo = document.getElementById("quoteFileInfo");
    el.quoteNotes = document.getElementById("quoteNotes");
    el.cancelQuoteForm = document.getElementById("cancelQuoteForm");
    el.quoteList = document.getElementById("quoteList");
    el.addRequestButton = document.getElementById("addRequestButton");
    el.requestForm = document.getElementById("requestForm");
    el.requestId = document.getElementById("requestId");
    el.requestType = document.getElementById("requestType");
    el.requestNumber = document.getElementById("requestNumber");
    el.requestTitle = document.getElementById("requestTitle");
    el.requestDate = document.getElementById("requestDate");
    el.requestRequester = document.getElementById("requestRequester");
    el.requestOffice = document.getElementById("requestOffice");
    el.requestSupplier = document.getElementById("requestSupplier");
    el.requestContact = document.getElementById("requestContact");
    el.requestManager = document.getElementById("requestManager");
    el.requestPhone = document.getElementById("requestPhone");
    el.requestEmail = document.getElementById("requestEmail");
    el.requestAdditionalSignature1 = document.getElementById("requestAdditionalSignature1");
    el.requestAdditionalSignature2 = document.getElementById("requestAdditionalSignature2");
    el.requestAdditionalSignature3 = document.getElementById("requestAdditionalSignature3");
    el.requestDescription = document.getElementById("requestDescription");
    el.requestAmount = document.getElementById("requestAmount");
    el.requestNotes = document.getElementById("requestNotes");
    el.requestQuote = document.getElementById("requestQuote");
    el.requestQuoteFile = document.getElementById("requestQuoteFile");
    el.requestQuotePreview = document.getElementById("requestQuotePreview");
    el.cancelRequestForm = document.getElementById("cancelRequestForm");
    el.previewRequestButton = document.getElementById("previewRequestButton");
    el.requestList = document.getElementById("requestList");
    el.requestPreviewModal = document.getElementById("requestPreviewModal");
    el.requestPreviewBody = document.getElementById("requestPreviewBody");
    el.requestPreviewIncludeQuote = document.getElementById("requestPreviewIncludeQuote");
    el.printRequestButton = document.getElementById("printRequestButton");
    el.technicalForm = document.getElementById("technicalForm");
    el.technicalId = document.getElementById("technicalId");
    el.addTechnicalButton = document.getElementById("addTechnicalButton");
    el.cancelTechnicalForm = document.getElementById("cancelTechnicalForm");
    el.previewTechnicalButton = document.getElementById("previewTechnicalButton");
    el.technicalList = document.getElementById("technicalList");
    el.technicalPreviewModal = document.getElementById("technicalPreviewModal");
    el.technicalPreviewBody = document.getElementById("technicalPreviewBody");
    el.printTechnicalButton = document.getElementById("printTechnicalButton");
    ensureTechnicalMaterialFields();
    TECHNICAL_SECTIONS.forEach(function (section) {
      section.fields.forEach(function (field) {
        el[field.id] = document.getElementById(field.id);
      });
    });
    el.roomForm = document.getElementById("roomForm");
    el.resetRoomForm = document.getElementById("resetRoomForm");
    el.cancelRoomForm = document.getElementById("cancelRoomForm");
    el.roomList = document.getElementById("roomList");
    el.conflictList = document.getElementById("conflictList");
    el.upcomingList = document.getElementById("upcomingList");
    el.exportDataButton = document.getElementById("exportDataButton");
    el.exportCalendarButton = document.getElementById("exportCalendarButton");
    el.importDataButton = document.getElementById("importDataButton");
    el.importDataInput = document.getElementById("importDataInput");
  }

  function ensureTechnicalMaterialFields() {
    var technicalForm = document.getElementById("technicalForm");
    if (!technicalForm) {
      return;
    }

    var sectionBlocks = Array.from(technicalForm.querySelectorAll(".detail-section.form-section"));
    TECHNICAL_SECTIONS.forEach(function (section) {
      var extraFields = section.fields.filter(function (field) {
        return field.id.indexOf("technicalMaterial") === 0 || field.id.indexOf("technicalNotes") === 0;
      });
      if (!extraFields.length) {
        return;
      }

      if (section.heading === "Informazioni generali") {
        var needsField = document.getElementById("technicalNeeds");
        if (needsField) {
          var needsLabel = needsField.closest("label");
          var insertionPoint = needsLabel;
          extraFields.forEach(function (extraField) {
            if (document.getElementById(extraField.id)) {
              return;
            }
            var infoLabel = document.createElement("label");
            infoLabel.className = "technical-material-field";
            infoLabel.innerHTML = escapeHtml(extraField.label) + '<textarea id="' + extraField.id + '" rows="2"></textarea>';
            if (insertionPoint && insertionPoint.parentNode) {
              insertionPoint.parentNode.insertBefore(infoLabel, insertionPoint.nextSibling);
              insertionPoint = infoLabel;
            }
          });
          return;
        }
      }

      var sectionBlock = sectionBlocks.find(function (block) {
        var heading = block.querySelector("h4");
        return heading && heading.textContent.trim() === section.heading;
      });
      if (!sectionBlock) {
        return;
      }

      var grid = sectionBlock.querySelector(".form-grid");
      extraFields.forEach(function (extraField) {
        if (document.getElementById(extraField.id)) {
          return;
        }
        var label = document.createElement("label");
        label.className = "technical-material-field";
        label.innerHTML = escapeHtml(extraField.label) + '<textarea id="' + extraField.id + '" rows="2"></textarea>';
        if (grid) {
          grid.appendChild(label);
        } else {
          sectionBlock.appendChild(label);
        }
      });
    });
  }

  function bindEvents() {
    document.querySelectorAll("[data-section]").forEach(function (button) {
      button.addEventListener("click", function () {
        state.section = button.getAttribute("data-section");
        renderSection();
      });
    });

    document.querySelectorAll("[data-view]").forEach(function (button) {
      button.addEventListener("click", function () {
        state.view = button.getAttribute("data-view");
        renderCalendar();
      });
    });

    document.querySelectorAll("[data-resource-group]").forEach(function (button) {
      button.addEventListener("click", function () {
        state.resourceGroupMode = button.getAttribute("data-resource-group") || "type";
        renderResources();
      });
    });

    el.resourceFilterType.addEventListener("change", function () {
      state.resourceTypeFilter = el.resourceFilterType.value;
      renderResources();
    });

    el.resourceFilterCategory.addEventListener("change", function () {
      state.resourceCategoryFilter = el.resourceFilterCategory.value;
      renderResources();
    });

    el.globalSearch.addEventListener("input", function () {
      state.search = el.globalSearch.value.trim().toLowerCase();
      renderAll();
    });

    if (el.printSectionButton) {
      el.printSectionButton.addEventListener("click", function () {
        printCurrentSection();
      });
    }

    el.sectionSearch.addEventListener("input", function () {
      state.sectionSearch = el.sectionSearch.value.trim().toLowerCase();
      renderSearchSection();
    });

    if (el.expenseReportShowSelect) {
      el.expenseReportShowSelect.addEventListener("change", function () {
        state.expenseReportShowId = el.expenseReportShowSelect.value;
        renderExpenseReport();
      });
    }

    if (el.expenseReportNoteNumber) {
      el.expenseReportNoteNumber.addEventListener("input", function () {
        var value = Number(el.expenseReportNoteNumber.value) || 0;
        state.expenseReportNoteNumber = value > 0 ? value : state.expenseReportNoteNumber;
        if (el.expenseReportNoteDisplay) {
          el.expenseReportNoteDisplay.textContent = state.expenseReportNoteNumber;
        }
        renderExpenseReport();
      });
    }

    if (el.expenseReportDeliveredAdmin) {
      el.expenseReportDeliveredAdmin.addEventListener("change", saveExpenseReportDeliveryInfo);
    }

    if (el.expenseReportDeliveredAdminDate) {
      el.expenseReportDeliveredAdminDate.addEventListener("change", saveExpenseReportDeliveryInfo);
    }

    if (el.printExpenseReportButton) {
      el.printExpenseReportButton.addEventListener("click", function () {
        printExpenseReport();
      });
    }

    if (el.expenseSummaryShowList) {
      el.expenseSummaryShowList.addEventListener("change", function (event) {
        var input = event.target.closest("[data-expense-summary-show]");
        if (!input) {
          return;
        }
        var showId = input.getAttribute("data-expense-summary-show");
        if (!showId) {
          return;
        }
        if (input.checked) {
          if (state.expenseSummarySelectedShowIds.indexOf(showId) === -1) {
            state.expenseSummarySelectedShowIds.push(showId);
          }
        } else {
          state.expenseSummarySelectedShowIds = state.expenseSummarySelectedShowIds.filter(function (id) {
            return id !== showId;
          });
        }
      });
    }

    if (el.printExpenseSummaryButton) {
      el.printExpenseSummaryButton.addEventListener("click", function () {
        printExpenseSummary();
      });
    }

    if (el.selectAllExpenseSummaryShowsButton) {
      el.selectAllExpenseSummaryShowsButton.addEventListener("click", function () {
        state.expenseSummarySelectedShowIds = activeShows().map(function (show) {
          return show.id;
        });
        renderExpenseSummarySelector();
      });
    }

    if (el.clearAllExpenseSummaryShowsButton) {
      el.clearAllExpenseSummaryShowsButton.addEventListener("click", function () {
        state.expenseSummarySelectedShowIds = [];
        renderExpenseSummarySelector();
      });
    }

    if (el.materialTypeFilter) {
      el.materialTypeFilter.addEventListener("change", function () {
        state.materialTypeFilter = el.materialTypeFilter.value;
        renderMaterials();
      });
    }
    if (el.materialCategoryFilter) {
      el.materialCategoryFilter.addEventListener("change", function () {
        state.materialCategoryFilter = el.materialCategoryFilter.value;
        renderMaterials();
      });
    }
    if (el.materialFromDate) {
      el.materialFromDate.addEventListener("change", function () {
        state.materialFromDate = el.materialFromDate.value;
        renderMaterials();
      });
    }
    if (el.materialToDate) {
      el.materialToDate.addEventListener("change", function () {
        state.materialToDate = el.materialToDate.value;
        renderMaterials();
      });
    }

    el.addContactButton.addEventListener("click", function () {
      openContactForm();
    });

    if (el.contactForm) {
      el.contactForm.addEventListener("submit", handleContactSubmit);
    }
    if (el.contactSaveButton) {
      el.contactSaveButton.addEventListener("click", function (event) {
        event.preventDefault();
        handleContactSubmit(event);
      });
    }
    el.contactList.addEventListener("click", handleContactListClick);

    el.addQuoteButton.addEventListener("click", function () {
      openQuoteForm();
    });

    el.quoteForm.addEventListener("submit", handleQuoteSubmit);
    el.quoteList.addEventListener("click", handleQuoteListClick);

    el.addRequestButton.addEventListener("click", function () {
      openRequestForm();
    });

    el.requestForm.addEventListener("submit", handleRequestSubmit);
    el.cancelRequestForm.addEventListener("click", function () {
      resetRequestForm();
      toggleRequestForm(false);
    });
    if (el.requestDate) {
      el.requestDate.addEventListener("change", function () {
        if (!el.requestId.value && (!el.requestNumber.value.trim() || el.requestNumber.dataset.autoGenerated === "true")) {
          applyNextRequestNumberForCurrentDate();
        }
      });
    }
    if (el.requestNumber) {
      el.requestNumber.addEventListener("input", function () {
        if (el.requestNumber.value.trim()) {
          el.requestNumber.dataset.autoGenerated = "false";
        }
      });
    }
    el.previewRequestButton.addEventListener("click", function () {
      previewRequest();
    });
    el.requestQuoteFile.addEventListener("change", handleRequestQuoteFileUpload);
    el.requestList.addEventListener("click", handleRequestListClick);
    el.addTechnicalButton.addEventListener("click", function () {
      openTechnicalForm();
    });
    el.technicalForm.addEventListener("submit", handleTechnicalSubmit);
    el.cancelTechnicalForm.addEventListener("click", function () {
      resetTechnicalForm();
      toggleTechnicalForm(false);
    });
    el.previewTechnicalButton.addEventListener("click", function () {
      previewTechnical();
    });
    el.technicalList.addEventListener("click", handleTechnicalListClick);

    var closeModalButtons = document.querySelectorAll("[data-close-modal]");
    closeModalButtons.forEach(function (button) {
      button.addEventListener("click", function () {
        closeModals();
      });
    });

    if (el.printRequestButton) {
      el.printRequestButton.addEventListener("click", function () {
        printRequest();
      });
      el.copyRequestPreviewButton = document.getElementById("copyRequestPreviewButton");
      if (el.copyRequestPreviewButton) {
        el.copyRequestPreviewButton.addEventListener("click", function () {
          copyPreviewToClipboard("requestPreviewBody");
        });
      }
    }

    if (el.requestPreviewIncludeQuote) {
      el.requestPreviewIncludeQuote.addEventListener("change", function () {
        if (currentRequestPreviewRequest) {
          generateRequestPreview(currentRequestPreviewRequest, {
            includeQuote: el.requestPreviewIncludeQuote.checked
          });
        }
      });
    }

    if (el.addNoteButton) {
      el.addNoteButton.addEventListener("click", function () {
        addNote();
      });
    }

    if (el.printTechnicalButton) {
      el.printTechnicalButton.addEventListener("click", function () {
        printTechnical();
      });
    }
    el.copyTechnicalPreviewButton = document.getElementById("copyTechnicalPreviewButton");
    if (el.copyTechnicalPreviewButton) {
      el.copyTechnicalPreviewButton.addEventListener("click", function () {
        copyPreviewToClipboard("technicalPreviewBody");
      });
    }

    el.addEventButton.addEventListener("click", function () {
      openEventModal();
    });

    el.addShowButton.addEventListener("click", function () {
      openNewShowForm();
    });

    el.previousPeriod.addEventListener("click", function () {
      movePeriod(-1);
    });

    el.nextPeriod.addEventListener("click", function () {
      movePeriod(1);
    });

    el.todayButton.addEventListener("click", function () {
      state.cursor = new Date();
      renderCalendar();
    });

    if (el.calendarRoomFilter) {
      el.calendarRoomFilter.addEventListener("change", function () {
        state.calendarRoomFilter = el.calendarRoomFilter.value || "";
        renderCalendar();
      });
    }

    if (el.calendarShowSelect) {
      el.calendarShowSelect.addEventListener("change", function () {
        state.calendarBulkShowId = el.calendarShowSelect.value || "";
        renderCalendarShowDeleteControls();
      });
    }

    if (el.printCalendarShowSummaryButton) {
      el.printCalendarShowSummaryButton.addEventListener("click", function () {
        printCalendarShowSummary();
      });
    }

    if (el.deleteShowFromCalendarButton) {
      el.deleteShowFromCalendarButton.addEventListener("click", handleDeleteShowFromCalendar);
    }

    if (el.toggleCalendarSelectionModeButton) {
      el.toggleCalendarSelectionModeButton.addEventListener("click", function () {
        toggleCalendarSelectionMode();
      });
    }

    if (el.editSelectedCalendarEventsButton) {
      el.editSelectedCalendarEventsButton.addEventListener("click", function () {
        openBulkEventEditModal();
      });
    }

    if (el.clearSelectedCalendarEventsButton) {
      el.clearSelectedCalendarEventsButton.addEventListener("click", function () {
        clearCalendarEventSelection();
      });
    }

    el.calendarRoot.addEventListener("click", function (event) {
      var eventButton = event.target.closest("[data-event-id]");
      if (eventButton) {
        if (state.calendarSelectionMode) {
          toggleCalendarEventSelection(eventButton.getAttribute("data-event-id"));
          return;
        }
        openEventDetail(eventButton.getAttribute("data-event-id"));
        return;
      }

      var dateCell = event.target.closest("[data-date]");
      if (dateCell) {
        openEventModal(null, dateCell.getAttribute("data-date"));
      }
    });

    document.querySelectorAll("[data-close-modal]").forEach(function (button) {
      button.addEventListener("click", closeModals);
    });

    document.addEventListener("click", function (event) {
      if (event.target.closest("[data-close-modal]")) {
        closeModals();
        return;
      }
      var downloadViewer = event.target.closest("[data-download-viewer]");
      if (downloadViewer) {
        if (currentViewerAttachment) {
          downloadAttachmentFile(currentViewerAttachment.fileName, currentViewerAttachment.fileData);
        }
      }
    });

    document.querySelectorAll(".modal-layer").forEach(function (layer) {
      layer.addEventListener("click", function (event) {
        if (event.target === layer) {
          closeModals();
        }
      });
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        closeModals();
      }
    });

    el.showForm.addEventListener("submit", handleShowSubmit);
    el.showForm.addEventListener("click", function (event) {
      var toggleButton = event.target.closest("[data-toggle-remove-show-attachment]");
      if (toggleButton) {
        toggleShowAttachmentRemoval(toggleButton.getAttribute("data-toggle-remove-show-attachment"));
        return;
      }

      var viewButton = event.target.closest("[data-view-show-form-attachment]");
      if (viewButton) {
        openShowAttachment(viewButton.getAttribute("data-show-id"), viewButton.getAttribute("data-view-show-form-attachment"));
        return;
      }

      var downloadButton = event.target.closest("[data-download-show-form-attachment]");
      if (downloadButton) {
        downloadShowAttachment(downloadButton.getAttribute("data-show-id"), downloadButton.getAttribute("data-download-show-form-attachment"));
        return;
      }
    });

    [
      { field: el.showAttachmentTechnical, type: "technical" },
      { field: el.showAttachmentScene, type: "scene" },
      { field: el.showAttachmentLighting, type: "lighting" },
      { field: el.showAttachmentCostume, type: "costume" }
    ].forEach(function (entry) {
      if (!entry.field) {
        return;
      }
      entry.field.addEventListener("change", function () {
        var fileSelected = entry.field.files && entry.field.files[0];
        if (!fileSelected) {
          delete state.showDraft.newAttachmentPreviews[entry.type];
          renderShowAttachmentEditor();
          return;
        }
        state.showDraft.removedAttachmentTypes = state.showDraft.removedAttachmentTypes.filter(function (type) {
          return type !== entry.type;
        });

        if (fileSelected.type && fileSelected.type.indexOf("image/") === 0) {
          readFileAsDataURL(fileSelected).then(function (dataUrl) {
            state.showDraft.newAttachmentPreviews[entry.type] = dataUrl;
            renderShowAttachmentEditor();
          }).catch(function () {
            delete state.showDraft.newAttachmentPreviews[entry.type];
            renderShowAttachmentEditor();
          });
        } else {
          delete state.showDraft.newAttachmentPreviews[entry.type];
          renderShowAttachmentEditor();
        }
      });
    });

    el.showResourceType.addEventListener("change", function () {
      updateShowResourceControls();
      updateShowResourceCategoryOptions();
      updateShowResourceSelectOptions();
    });
    el.showResourceCategory.addEventListener("change", updateShowResourceSelectOptions);
    el.addShowResourceButton.addEventListener("click", addShowResourceAssignment);
    el.showResourceGrid.addEventListener("click", function (event) {
      var button = event.target.closest("[data-remove-show-resource]");
      if (button) {
        removeShowResourceAssignment(button.getAttribute("data-remove-show-resource"));
      }
    });
    el.addShowExpenseButton.addEventListener("click", addShowExpenseEntry);
    if (el.cancelShowExpenseEditButton) {
      el.cancelShowExpenseEditButton.addEventListener("click", function () {
        cancelShowExpenseEditing(true);
      });
    }
    el.showExpenseList.addEventListener("click", function (event) {
      var noteButton = event.target.closest("[data-set-show-expense-note]");
      var duplicateButton = event.target.closest("[data-duplicate-show-expense]");
      var editButton = event.target.closest("[data-edit-show-expense]");
      var button = event.target.closest("[data-remove-show-expense]");
      if (noteButton) {
        moveShowExpenseNote(
          noteButton.getAttribute("data-set-show-expense-note"),
          Number(noteButton.getAttribute("data-note-value")) || 1
        );
        return;
      }
      if (duplicateButton) {
        duplicateShowExpenseEntry(duplicateButton.getAttribute("data-duplicate-show-expense"));
        return;
      }
      if (editButton) {
        startEditShowExpense(editButton.getAttribute("data-edit-show-expense"));
        return;
      }
      if (button) {
        removeShowExpenseEntry(button.getAttribute("data-remove-show-expense"));
      }
    });
    document.getElementById("cancelShowForm").addEventListener("click", function () {
      resetShowForm();
      setShowFormVisible(false);
    });

    el.eventForm.addEventListener("submit", handleEventSubmit);
    el.addEventDateButton.addEventListener("click", function () {
      addEventDateInput();
    });
    if (el.eventTourneKind) {
      el.eventTourneKind.addEventListener("change", updateEventFormFields);
    }
    el.eventDateList.addEventListener("click", function (event) {
      var button = event.target.closest("[data-remove-event-date]");
      if (button) {
        button.closest(".event-date-row").remove();
      }
    });
    el.enableRepeatPeriod.addEventListener("change", function () {
      if (el.enableRepeatPeriod.checked) {
        el.repeatPeriodSection.classList.remove("hidden");
      } else {
        el.repeatPeriodSection.classList.add("hidden");
      }
    });
    el.generateRepeatDates.addEventListener("click", function (event) {
      event.preventDefault();
      generateRepeatDates();
    });
    el.unavailabilityForm.addEventListener("submit", handleUnavailabilitySubmit);
    el.resourceForm.addEventListener("submit", handleResourceSubmit);
    el.roomForm.addEventListener("submit", handleRoomSubmit);
    el.assignmentForm.addEventListener("submit", handleAssignmentSubmit);

    el.resourceType.addEventListener("change", function () {
      updateCategoryOptions();
      updateResourceDetailFields();
    });
    el.eventType.addEventListener("change", updateEventFormFields);
    el.resetResourceForm.addEventListener("click", openNewResourceForm);
    el.resetRoomForm.addEventListener("click", openNewRoomForm);
    el.cancelResourceForm.addEventListener("click", function () {
      resetResourceForm();
      setResourceFormVisible(false);
    });

    el.cancelRoomForm.addEventListener("click", function () {
      resetRoomForm();
      setRoomFormVisible(false);
    });

    el.cancelContactForm.addEventListener("click", function () {
      resetContactForm();
      toggleContactForm(false);
    });

    el.cancelQuoteForm.addEventListener("click", function () {
      resetQuoteForm();
      toggleQuoteForm(false);
    });

    el.resourceList.addEventListener("click", handleResourceListClick);
    el.materialsList.addEventListener("click", handleResourceListClick);
    el.roomList.addEventListener("click", handleRoomListClick);
    el.showList.addEventListener("click", handleShowListClick);
    if (el.archivedShowList) {
      el.archivedShowList.addEventListener("click", handleArchivedShowListClick);
    }
    el.unavailabilityList.addEventListener("click", handleUnavailabilityListClick);
    el.eventDetailBody.addEventListener("click", handleEventDetailClick);
    if (el.showDetailBody) {
      el.showDetailBody.addEventListener("click", handleShowDetailClick);
    }
    el.resourceScheduleBody.addEventListener("click", function (event) {
      var button = event.target.closest("[data-event-id]");
      if (button) {
        closeModals();
        openEventDetail(button.getAttribute("data-event-id"));
      }
    });
    el.upcomingList.addEventListener("click", function (event) {
      var button = event.target.closest("[data-event-id]");
      if (button) {
        openEventDetail(button.getAttribute("data-event-id"));
      }
    });

    el.exportDataButton.addEventListener("click", exportData);
    if (el.exportCalendarButton) {
      el.exportCalendarButton.addEventListener("click", exportCalendar);
    }
    el.importDataButton.addEventListener("click", function () {
      el.importDataInput.click();
    });
    el.importDataInput.addEventListener("change", importData);
    document.getElementById("resetUnavailabilityForm").addEventListener("click", resetUnavailabilityForm);
  }

  async function initStorage() {
    if (window.indexedDB) {
      try {
        var db = await openDatabase();
        state.storageLabel = "DB locale attivo";
        return createIndexedDbStorage(db);
      } catch (error) {
        console.warn("IndexedDB non disponibile, uso localStorage.", error);
      }
    }

    state.storageLabel = "DB locale attivo";
    return createLocalStorageStorage();
  }

  function openDatabase() {
    return new Promise(function (resolve, reject) {
      var request = window.indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = function () {
        var db = request.result;
        STORES.forEach(function (storeName) {
          if (!db.objectStoreNames.contains(storeName)) {
            db.createObjectStore(storeName, { keyPath: "id" });
          }
        });
      };

      request.onsuccess = function () {
        resolve(request.result);
      };

      request.onerror = function () {
        reject(request.error);
      };

      request.onblocked = function () {
        reject(new Error("Database bloccato da un'altra scheda."));
      };
    });
  }

  function createIndexedDbStorage(db) {
    function request(storeName, mode, action) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(storeName, mode);
        var store = tx.objectStore(storeName);
        var result = action(store);

        tx.oncomplete = function () {
          resolve(result && result.result);
        };
        tx.onerror = function () {
          reject(tx.error);
        };
      });
    }

    return {
      all: function (storeName) {
        return request(storeName, "readonly", function (store) {
          return store.getAll();
        });
      },
      put: function (storeName, item) {
        return request(storeName, "readwrite", function (store) {
          return store.put(item);
        });
      },
      delete: function (storeName, id) {
        return request(storeName, "readwrite", function (store) {
          return store.delete(id);
        });
      },
      clear: function (storeName) {
        return request(storeName, "readwrite", function (store) {
          return store.clear();
        });
      }
    };
  }

  function createLocalStorageStorage() {
    function key(storeName) {
      return "theater-manager:" + storeName;
    }

    function read(storeName) {
      try {
        return JSON.parse(window.localStorage.getItem(key(storeName)) || "[]");
      } catch (error) {
        return [];
      }
    }

    function write(storeName, rows) {
      window.localStorage.setItem(key(storeName), JSON.stringify(rows));
    }

    return {
      all: function (storeName) {
        return Promise.resolve(read(storeName));
      },
      put: function (storeName, item) {
        var rows = read(storeName).filter(function (row) {
          return row.id !== item.id;
        });
        rows.push(item);
        write(storeName, rows);
        return Promise.resolve();
      },
      delete: function (storeName, id) {
        write(storeName, read(storeName).filter(function (row) {
          return row.id !== id;
        }));
        return Promise.resolve();
      },
      clear: function (storeName) {
        write(storeName, []);
        return Promise.resolve();
      }
    };
  }

  async function loadData() {
    var rawShows = await state.storage.all("shows");
    var cleanedShows = [];
    state.shows = rawShows.map(function (show) {
      var cleanResult = stripLegacyExpenseNoteFields(show);
      if (cleanResult.changed) {
        cleanedShows.push(normalizeShow(cleanResult.show));
      }
      return normalizeShow(cleanResult.show);
    });
    state.events = (await state.storage.all("events")).map(normalizeEvent);
    state.resources = (await state.storage.all("resources")).map(normalizeResource);
    state.rooms = (await state.storage.all("rooms")).map(normalizeRoom);
    state.unavailability = (await state.storage.all("unavailability")).map(normalizeUnavailability).filter(Boolean);
    state.contacts = (await state.storage.all("contacts")).map(normalizeContact);
    state.quotes = (await state.storage.all("quotes")).map(normalizeQuote);
    state.requests = (await state.storage.all("requests")).map(normalizeRequest);
    state.technicalSheets = (await state.storage.all("technicalSheets")).map(normalizeTechnicalSheet);
    state.notes = (await state.storage.all("notes")).map(function(n){ return normalizeNote(n); });

    if (!state.rooms.length) {
      state.rooms = DEFAULT_ROOMS.map(function (room) {
        return Object.assign({}, room);
      });
      await Promise.all(state.rooms.map(function (room) {
        return state.storage.put("rooms", room);
      }));
    }

    if (!state.resources.length) {
      state.resources = DEFAULT_RESOURCES.map(function (resource) {
        return Object.assign({}, resource);
      });
      await Promise.all(state.resources.map(function (resource) {
        return state.storage.put("resources", resource);
      }));
    }

    var migrated = ensureEventShows();
    await Promise.all(cleanedShows.map(function (show) {
      return state.storage.put("shows", show);
    }));
    await Promise.all(migrated.shows.map(function (show) {
      return state.storage.put("shows", show);
    }));
    await Promise.all(migrated.events.map(function (event) {
      return state.storage.put("events", event);
    }));

    sortData();
  }

  function stripLegacyExpenseNoteFields(show) {
    var source = show && typeof show === "object" ? show : {};
    var hadLegacyFields = Object.prototype.hasOwnProperty.call(source, "expenseNoteId") ||
      Object.prototype.hasOwnProperty.call(source, "noteNumber") ||
      Object.prototype.hasOwnProperty.call(source, "expenseNoteNumber");

    if (!hadLegacyFields) {
      return {
        show: source,
        changed: false
      };
    }

    var cleaned = Object.assign({}, source);
    delete cleaned.expenseNoteId;
    delete cleaned.noteNumber;
    delete cleaned.expenseNoteNumber;

    return {
      show: cleaned,
      changed: true
    };
  }

  function normalizeShow(show) {
    var name = show.name || show.title || "Spettacolo";
    var resourceAssignments = Array.isArray(show.resourceAssignments) ? show.resourceAssignments.map(function (assignment) {
      return {
        resourceId: assignment.resourceId || assignment.id || "",
        quantity: Number(assignment.quantity) || 1
      };
    }) : [];

    var expenses = Array.isArray(show.expenses) ? show.expenses.map(function (expense) {
      return {
        id: expense.id || uid("expense"),
        department: expense.department || "",
        amount: Number(expense.amount) || 0,
        paymentType: expense.paymentType || "contanti",
        purchaseDate: expense.purchaseDate || "",
        store: expense.store || expense.shop || expense.vendor || expense.negozio || "",
        detail: expense.detail || "",
        noteNumber: Number(expense.noteNumber) || 1
      };
    }) : [];

    return {
      id: show.id || uid("show"),
      name: name,
      description: show.description || show.notes || "",
      archived: !!show.archived,
      archivedAt: show.archivedAt || "",
      expenseDeliveredToAdmin: String(show.expenseDeliveredToAdmin || "no") === "yes" ? "yes" : "no",
      expenseDeliveredToAdminDate: show.expenseDeliveredToAdminDate || "",
      roomId: show.roomId || (DEFAULT_ROOMS[0] ? DEFAULT_ROOMS[0].id : ""),
      duration: Number(show.duration) || 120,
      periods: Array.isArray(show.periods) ? show.periods.map(function (period) {
        return {
          id: period.id || uid("period"),
          date: period.date || "",
          time: period.time || "",
          endTime: period.endTime || "",
          activity: period.activity || "Prove"
        };
      }) : [],
      resourceAssignments: resourceAssignments,
      resourceIds: resourceAssignments.map(function (assignment) {
        return assignment.resourceId;
      }),
      attachments: show.attachments || {},
      expenses: expenses,
      cost: calculateShowExpenseTotal({ expenses: expenses }) || Number(show.cost) || 0,
      color: isHexColor(show.color) ? show.color : defaultEventColor(name)
    };
  }

  function normalizeEvent(event) {
    return {
      id: event.id || uid("event"),
      type: event.type || (event.showId ? "show" : "appointment"),
      showId: event.showId || "",
      title: event.title || "",
      roomId: event.roomId || event.room || "",
      start: event.start || new Date().toISOString(),
      duration: Number(event.duration) || 120,
      color: isHexColor(event.color) ? event.color : defaultEventColor(event.id || event.title || event.roomId),
      resourceIds: Array.isArray(event.resourceIds) ? event.resourceIds : [],
      notes: event.notes || "",
      tourneKind: event.tourneKind || undefined,
      city: event.city || "",
      theater: event.theater || ""
    };
  }

  function ensureEventShows() {
    var changed = {
      shows: [],
      events: []
    };

    state.events.forEach(function (event) {
      var show = findShow(event.showId);

      if (!show) {
        var legacyTitle = event.title || "Spettacolo";
        show = state.shows.filter(function (item) {
          return item.name.toLowerCase() === legacyTitle.toLowerCase();
        })[0] || null;

        if (!show) {
          show = normalizeShow({
            id: uid("show"),
            name: legacyTitle,
            description: event.notes || "",
            resourceIds: event.resourceIds || [],
            cost: 0,
            color: event.color
          });
          state.shows.push(show);
          changed.shows.push(show);
        }
      }

      if (event.showId !== show.id) {
        event.showId = show.id;
        changed.events.push(event);
      }
    });

    return changed;
  }

  function normalizeResource(resource) {
    var type = normalizeResourceType(resource.type);
    var category = validResourceCategory(type, resource.category) ? resource.category : (RESOURCE_CATEGORIES[0] ? RESOURCE_CATEGORIES[0].id : "");
    var normalized = {
      id: resource.id || uid("res"),
      type: type,
      category: category,
      name: resource.name || "Risorsa"
    };

    if (type === "person") {
      normalized.firstName = resource.firstName || "";
      normalized.lastName = resource.lastName || "";
      normalized.phone = resource.phone || "";
      normalized.email = resource.email || "";
      normalized.name = normalized.name || ((normalized.firstName + " " + normalized.lastName).trim() || "Persona");
    } else if (type === "material") {
      normalized.brand = resource.brand || "";
      normalized.model = resource.model || "";
      normalized.quantity = Number(resource.quantity) || 0;
      normalized.name = normalized.name || ((normalized.brand + " " + normalized.model).trim() || "Materiale");
    }

    normalized.attachments = Array.isArray(resource.attachments) ? resource.attachments.map(function (att) {
      return {
        id: att.id || uid("resatt"),
        fileName: att.fileName || "",
        fileType: att.fileType || "",
        fileData: att.fileData || ""
      };
    }) : [];

    return normalized;
  }

  function normalizeResourceType(type) {
    if (type === "object" || type === "material") {
      return "material";
    }
    return "person";
  }

  function normalizeRoom(room) {
    return {
      id: room.id || uid("room"),
      name: room.name || "Sala",
      capacity: Number(room.capacity) || 0
    };
  }

  function normalizeUnavailability(period) {
    var targetType = period.targetType === "room" ? "room" : "resource";
    var start = new Date(period.start);
    var end = new Date(period.end);

    if (!period.targetId || isNaN(start.getTime()) || isNaN(end.getTime()) || end <= start) {
      return null;
    }

    return {
      id: period.id || uid("unavailable"),
      targetType: targetType,
      targetId: period.targetId,
      start: start.toISOString(),
      end: end.toISOString(),
      reason: period.reason || ""
    };
  }

  function sortData() {
    state.shows.sort(function (a, b) {
      return a.name.localeCompare(b.name, "it");
    });
    state.events.sort(function (a, b) {
      return new Date(a.start).getTime() - new Date(b.start).getTime();
    });
    state.resources.sort(function (a, b) {
      return resourceTypeIndex(a.type) - resourceTypeIndex(b.type) ||
        resourceCategoryIndex(a.category) - resourceCategoryIndex(b.category) ||
        a.name.localeCompare(b.name, "it");
    });
    state.rooms.sort(function (a, b) {
      return a.name.localeCompare(b.name, "it");
    });
    state.contacts.sort(function (a, b) {
      var aLast = (a.lastName || "").toLowerCase();
      var bLast = (b.lastName || "").toLowerCase();
      var aFirst = (a.firstName || "").toLowerCase();
      var bFirst = (b.firstName || "").toLowerCase();
      if (aLast !== bLast) {
        return aLast.localeCompare(bLast, "it");
      }
      if (aFirst !== bFirst) {
        return aFirst.localeCompare(bFirst, "it");
      }
      return (a.name || "").localeCompare(b.name || "", "it");
    });
    state.quotes.sort(function (a, b) {
      return (a.createdAt || "").localeCompare(b.createdAt || "") || a.reference.localeCompare(b.reference, "it");
    });
    sortUnavailability();
  }

  function sortUnavailability() {
    state.unavailability.sort(function (a, b) {
      return new Date(a.start).getTime() - new Date(b.start).getTime();
    });
  }

  function renderAll() {
    renderSection();
    renderMetrics();
    renderCalendar();
    renderShows();
    renderResources();
    renderRooms();
    renderContacts();
    renderMaterials();
    renderSearchSection();
    renderQuotes();
    renderRequests();
    renderTechnicalSheets();
    renderArchive();
    renderExpenseReport();
    renderExpenseSummarySelector();
    renderNotes();
  }

  function renderExpenseSummarySelector() {
    if (!el.expenseSummaryShowList) {
      return;
    }

    var shows = activeShows();

    state.expenseSummarySelectedShowIds = state.expenseSummarySelectedShowIds.filter(function (showId) {
      return shows.some(function (show) { return show.id === showId; });
    });

    if (!shows.length) {
      el.expenseSummaryShowList.innerHTML = '<div class="empty-state">Nessuno spettacolo disponibile.</div>';
      if (el.selectAllExpenseSummaryShowsButton) {
        el.selectAllExpenseSummaryShowsButton.disabled = true;
      }
      if (el.clearAllExpenseSummaryShowsButton) {
        el.clearAllExpenseSummaryShowsButton.disabled = true;
      }
      return;
    }

    if (el.selectAllExpenseSummaryShowsButton) {
      el.selectAllExpenseSummaryShowsButton.disabled = state.expenseSummarySelectedShowIds.length === shows.length;
    }
    if (el.clearAllExpenseSummaryShowsButton) {
      el.clearAllExpenseSummaryShowsButton.disabled = state.expenseSummarySelectedShowIds.length === 0;
    }

    el.expenseSummaryShowList.innerHTML = shows.map(function (show) {
      var checked = state.expenseSummarySelectedShowIds.indexOf(show.id) !== -1;
      var total = calculateShowExpenseTotal({ expenses: Array.isArray(show.expenses) ? show.expenses : [] });
      return '<label class="resource-row">' +
        '<input type="checkbox" data-expense-summary-show="' + show.id + '" ' + (checked ? 'checked' : '') + '>' +
        '<div class="row-title"><strong>' + escapeHtml(show.name || "Spettacolo senza nome") + '</strong><span>Totale spese: ' + escapeHtml(formatEuro(total)) + '</span></div>' +
      '</label>';
    }).join("");
  }

  function printExpenseSummary() {
    var selectedShows = state.shows.filter(function (show) {
      return state.expenseSummarySelectedShowIds.indexOf(show.id) !== -1;
    });

    if (!selectedShows.length) {
      alert("Seleziona almeno uno spettacolo per stampare l'elenco rendicontativo.");
      return;
    }

    var rows = selectedShows.map(function (show) {
      var total = calculateShowExpenseTotal({ expenses: Array.isArray(show.expenses) ? show.expenses : [] });
      return {
        name: show.name || "Spettacolo senza nome",
        total: total
      };
    }).sort(function (a, b) {
      return a.name.localeCompare(b.name, "it");
    });

    var grandTotal = rows.reduce(function (sum, item) {
      return sum + (Number(item.total) || 0);
    }, 0);

    var bodyRows = rows.map(function (item) {
      return '<tr><td>' + escapeHtml(item.name) + '</td><td class="num">' + escapeHtml(formatEuro(item.total)) + '</td></tr>';
    }).join("");

    var html = '<!DOCTYPE html><html lang="it"><head><meta charset="utf-8">';
    html += '<title>Elenco rendicontativo spese spettacoli</title>';
    html += '<style>';
    html += 'body{font-family:Arial,sans-serif;font-size:12px;color:#111;margin:0;padding:10mm;}';
    html += '.doc{display:block;}';
    html += '.letterhead{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;border-bottom:1px solid #ddd;padding-bottom:8px;margin-bottom:10px;}';
    html += '.letterhead img{max-width:52px;max-height:44px;object-fit:contain;}';
    html += '.letterhead p{margin:0;font-size:11px;color:#555;}';
    html += 'h1{margin:0 0 6px;font-size:18px;}';
    html += '.meta{margin:0 0 12px;color:#444;font-size:11px;}';
    html += 'table{width:100%;border-collapse:collapse;}';
    html += 'th,td{border:1px solid #bbb;padding:7px 8px;text-align:left;}';
    html += 'th{background:#f3f3f3;}';
    html += '.num{text-align:right;white-space:nowrap;}';
    html += 'tfoot td{font-weight:700;background:#f8f8f8;}';
    html += '.signatures{margin-top:12px;padding-top:10px;page-break-inside:avoid;break-inside:avoid-page;}';
    html += '.signatures-title{margin:0 0 8px;font-size:11px;color:#444;}';
    html += '.signature-row{display:flex;justify-content:space-between;gap:18px;}';
    html += '.signature-block{flex:1;text-align:center;}';
    html += '.signature-line{width:100%;border-bottom:1px solid #000;height:24px;}';
    html += '.signature-label{display:block;margin-top:4px;font-size:11px;color:#444;}';
    html += '@page{size:A4 portrait;margin:10mm;}';
    html += '</style></head><body>';
    html += '<div class="doc">';
    html += '<div class="letterhead">';
    html += '<img src="logo.png" alt="Logo" onerror="this.style.display=\'none\'">';
    html += '<p>Ufficio Allestimenti</p>';
    html += '</div>';
    html += '<h1>Elenco rendicontativo spese spettacoli</h1>';
    html += '<p class="meta">Spettacoli selezionati: ' + escapeHtml(String(rows.length)) + ' • Stampa: ' + escapeHtml(formatDateLong(new Date())) + '</p>';
    html += '<table><thead><tr><th>Spettacolo</th><th class="num">Totale spese</th></tr></thead><tbody>' + bodyRows + '</tbody>';
    html += '<tfoot><tr><td>Totale generale</td><td class="num">' + escapeHtml(formatEuro(grandTotal)) + '</td></tr></tfoot></table>';
    html += '<div class="signatures">';
    html += '<p class="signatures-title">Firme di approvazione</p>';
    html += '<div class="signature-row">';
    html += '<div class="signature-block"><div class="signature-line"></div><span class="signature-label">Ufficio Allestimenti</span></div>';
    html += '<div class="signature-block"><div class="signature-line"></div><span class="signature-label">Amministrazione</span></div>';
    html += '</div></div>';
    html += '</div>';
    html += '</body></html>';

    var printWindow = window.open("", "", "width=900,height=700");
    if (!printWindow) {
      alert("Impossibile aprire la finestra di stampa. Consenti i popup per questa pagina.");
      return;
    }

    printWindow.document.write(html);
    printWindow.document.close();
    setTimeout(function () {
      printWindow.print();
      printWindow.close();
    }, 250);
  }

  function renderSection() {
    var labels = {
      calendar: "Calendario",
      shows: "Spettacoli",
      rooms: "Sale",
      resources: "Risorse",
      contacts: "Rubrica",
      materials: "Materiali",
      search: "Ricerca",
      quotes: "Preventivi",
      requests: "Richieste",
      archive: "Archivio",
      expenses: "Spese",
      technical: "Schede Tecniche"
    };

    document.querySelectorAll("[data-section]").forEach(function (button) {
      var active = button.getAttribute("data-section") === state.section;
      button.classList.toggle("is-active", active);
      if (active) {
        button.setAttribute("aria-current", "page");
      } else {
        button.removeAttribute("aria-current");
      }
    });

    document.querySelectorAll("[data-section-panel]").forEach(function (panel) {
      panel.classList.toggle("is-active", panel.getAttribute("data-section-panel") === state.section);
    });

    el.pageTitle.textContent = labels[state.section] || "Calendario";
    if (el.printPageTitle) {
      el.printPageTitle.textContent = labels[state.section] || "Calendario";
    }
  }

  function populateExpenseReportShowOptions() {
    if (!el.expenseReportShowSelect) {
      return;
    }

    var selectedId = state.expenseReportShowId || el.expenseReportShowSelect.value || "";
    var shows = activeShows();
    if (selectedId && !shows.some(function (show) { return show.id === selectedId; })) {
      selectedId = "";
      state.expenseReportShowId = "";
    }
    var options = [
      '<option value="">Seleziona spettacolo</option>'
    ];

    shows.forEach(function (show) {
      options.push(
        '<option value="' + show.id + '">' + escapeHtml(show.name || "Spettacolo senza nome") + '</option>'
      );
    });

    el.expenseReportShowSelect.innerHTML = options.join("");
    if (selectedId) {
      el.expenseReportShowSelect.value = selectedId;
    }
  }

  function currentExpenseNoteNumber() {
    var inputValue = el.expenseReportNoteNumber ? Number(el.expenseReportNoteNumber.value) : 0;
    var current = inputValue > 0 ? inputValue : (Number(state.expenseReportNoteNumber) || 1);
    state.expenseReportNoteNumber = current;
    return current;
  }

  function getExpensesForNote(show, noteNumber) {
    var allExpenses = Array.isArray(show && show.expenses) ? show.expenses : [];
    return allExpenses.filter(function (expense) {
      return (Number(expense.noteNumber) || 1) === (Number(noteNumber) || 1);
    });
  }

  function renderExpenseReport() {
    if (!el.expenseReportShowSelect || !el.expenseReportTitle || !el.expenseReportList || !el.expenseReportTotal) {
      return;
    }

    populateExpenseReportShowOptions();

    if (!state.expenseReportShowId) {
      el.expenseReportTitle.textContent = "Nessuno spettacolo selezionato";
      if (el.expenseReportNoteNumber) {
        el.expenseReportNoteNumber.disabled = false;
      }
      if (el.expenseReportDeliveredAdmin) {
        el.expenseReportDeliveredAdmin.value = "no";
      }
      if (el.expenseReportDeliveredAdminDate) {
        el.expenseReportDeliveredAdminDate.value = "";
        el.expenseReportDeliveredAdminDate.disabled = true;
      }
      el.expenseReportList.innerHTML = '<div class="empty-state">Seleziona uno spettacolo per visualizzare la rendicontazione delle spese.</div>';
      el.expenseReportTotal.textContent = "€ 0,00";
      return;
    }

    var show = state.shows.find(function (item) {
      return item.id === state.expenseReportShowId;
    });

    if (!show) {
      el.expenseReportTitle.textContent = "Spettacolo non trovato";
      if (el.expenseReportNoteNumber) {
        el.expenseReportNoteNumber.disabled = false;
      }
      if (el.expenseReportDeliveredAdmin) {
        el.expenseReportDeliveredAdmin.value = "no";
      }
      if (el.expenseReportDeliveredAdminDate) {
        el.expenseReportDeliveredAdminDate.value = "";
        el.expenseReportDeliveredAdminDate.disabled = true;
      }
      el.expenseReportList.innerHTML = '<div class="empty-state">Lo spettacolo selezionato non è più disponibile.</div>';
      el.expenseReportTotal.textContent = "€ 0,00";
      return;
    }

    var selectedNoteNumber = currentExpenseNoteNumber();

    el.expenseReportTitle.textContent = show.name || "Spettacolo senza nome";
    el.expenseReportNoteDisplay.textContent = selectedNoteNumber;
    if (el.expenseReportNoteNumber) {
      el.expenseReportNoteNumber.value = selectedNoteNumber;
      el.expenseReportNoteNumber.disabled = false;
    }
    if (el.expenseReportDeliveredAdmin) {
      el.expenseReportDeliveredAdmin.value = show.expenseDeliveredToAdmin === "yes" ? "yes" : "no";
    }
    if (el.expenseReportDeliveredAdminDate) {
      el.expenseReportDeliveredAdminDate.value = show.expenseDeliveredToAdminDate || "";
      el.expenseReportDeliveredAdminDate.disabled = !(show.expenseDeliveredToAdmin === "yes");
    }

    var expenses = getExpensesForNote(show, selectedNoteNumber);

    if (!expenses.length) {
      el.expenseReportList.innerHTML = '<div class="empty-state">Nessuna spesa registrata per la nota n. ' + escapeHtml(String(selectedNoteNumber)) + '.</div>';
    } else {
      var totalsByDepartment = {};
      var totalsByPaymentType = {
        contanti: 0,
        bancomat: 0
      };
      expenses.forEach(function (expense) {
        var department = expense.department || "Altro";
        totalsByDepartment[department] = (totalsByDepartment[department] || 0) + Number(expense.amount || 0);
        var paymentType = String(expense.paymentType || "").toLowerCase();
        if (paymentType === "bancomat") {
          totalsByPaymentType.bancomat += Number(expense.amount || 0);
        } else {
          totalsByPaymentType.contanti += Number(expense.amount || 0);
        }
      });

      var expenseRows = expenses.map(function (expense) {
        return '<tr>' +
          '<td>' + escapeHtml(expense.department || "Altro") + '</td>' +
          '<td>' + escapeHtml(expense.detail || "") + '</td>' +
          '<td>' + escapeHtml(expense.store || "") + '</td>' +
          '<td>' + escapeHtml(formatDateInputValue(expense.purchaseDate)) + '</td>' +
          '<td>' + escapeHtml(expense.paymentType || "N/A") + '</td>' +
          '<td class="numeric-cell">' + escapeHtml(formatEuro(expense.amount || 0)) + '</td>' +
        '</tr>';
      }).join("");

      var summaryRows = Object.keys(totalsByDepartment).map(function (department) {
        return '<li><strong>' + escapeHtml(department) + ':</strong> ' + escapeHtml(formatEuro(totalsByDepartment[department])) + '</li>';
      }).join("");

      el.expenseReportList.innerHTML =
        '<div class="expense-report-table-wrapper">' +
          '<table class="expense-report-table">' +
            '<thead><tr>' +
              '<th>Reparto</th>' +
              '<th>Dettaglio</th>' +
              '<th>Negozio</th>' +
              '<th>Data acquisto</th>' +
              '<th>Pagamento</th>' +
              '<th>Importo</th>' +
            '</tr></thead>' +
            '<tbody>' + expenseRows + '</tbody>' +
            '<tfoot>' +
              '<tr>' +
                '<td colspan="5">Totale contanti</td>' +
                '<td class="numeric-cell">' + escapeHtml(formatEuro(totalsByPaymentType.contanti)) + '</td>' +
              '</tr>' +
              '<tr>' +
                '<td colspan="5">Totale bancomat</td>' +
                '<td class="numeric-cell">' + escapeHtml(formatEuro(totalsByPaymentType.bancomat)) + '</td>' +
              '</tr>' +
              '<tr>' +
                '<td colspan="5">Totale globale</td>' +
                '<td class="numeric-cell">' + escapeHtml(formatEuro(calculateShowExpenseTotal({ expenses: expenses }))) + '</td>' +
              '</tr>' +
            '</tfoot>' +
          '</table>' +
          '<div class="expense-report-summary">' +
            '<h4>Totale per reparto</h4>' +
            '<ul>' + summaryRows + '</ul>' +
          '</div>' +
        '</div>';
    }

    el.expenseReportTotal.textContent = formatEuro(calculateShowExpenseTotal({ expenses: expenses }));
  }

  function renderMetrics() {
    var todayKey = dateKey(new Date());
    var todayEvents = state.events.filter(function (event) {
      return dateKey(new Date(event.start)) === todayKey;
    });
    var nextWeekEnd = addDays(startOfDay(new Date()), 7);
    var weekEvents = state.events.filter(function (event) {
      var start = new Date(event.start);
      return start >= startOfDay(new Date()) && start < nextWeekEnd;
    });
    var usedToday = unique(todayEvents.reduce(function (ids, event) {
      return ids.concat(eventResourceIds(event));
    }, [])).length;
    var conflicts = detectConflicts().length;

    el.metrics.innerHTML = [
      metric("Oggi", todayEvents.length, "spettacoli"),
      metric("Prossimi 7 giorni", weekEvents.length, "spettacoli"),
      metric("Risorse oggi", usedToday, "occupate"),
      metric("Conflitti", conflicts, "da risolvere")
    ].join("");
  }

  function metric(title, value, suffix) {
    return '<div class="metric"><span>' + escapeHtml(title) + '</span><strong>' + value + '</strong><span>' + escapeHtml(suffix) + '</span></div>';
  }

  function renderCalendar() {
    state.selectedCalendarEventIds = state.selectedCalendarEventIds.filter(function (eventId) {
      return !!findEvent(eventId);
    });

    document.querySelectorAll("[data-view]").forEach(function (button) {
      button.classList.toggle("is-active", button.getAttribute("data-view") === state.view);
    });

    el.calendarRoot.className = "calendar-root" + (state.view === "day" || state.view === "week" ? " is-agenda-view" : "");
    el.periodTitle.textContent = periodLabel();

    if (state.view === "day" || state.view === "week") {
      renderAgendaView();
    } else if (state.view === "month") {
      renderMonthView();
    } else {
      renderYearView();
    }
    renderCalendarColorLegend();
    renderCalendarShowDeleteControls();
    renderCalendarSelectionControls();
  }

  function toggleCalendarSelectionMode() {
    state.calendarSelectionMode = !state.calendarSelectionMode;
    if (!state.calendarSelectionMode) {
      state.selectedCalendarEventIds = [];
    }
    renderCalendar();
  }

  function clearCalendarEventSelection() {
    state.selectedCalendarEventIds = [];
    renderCalendarSelectionControls();
    renderCalendar();
  }

  function toggleCalendarEventSelection(eventId) {
    if (!eventId || !state.calendarSelectionMode) {
      return;
    }

    var index = state.selectedCalendarEventIds.indexOf(eventId);
    if (index === -1) {
      state.selectedCalendarEventIds.push(eventId);
    } else {
      state.selectedCalendarEventIds.splice(index, 1);
    }

    renderCalendarSelectionControls();
    renderCalendar();
  }

  function renderCalendarSelectionControls() {
    if (!el.toggleCalendarSelectionModeButton || !el.editSelectedCalendarEventsButton || !el.clearSelectedCalendarEventsButton) {
      return;
    }

    var selectedCount = state.selectedCalendarEventIds.length;
    el.toggleCalendarSelectionModeButton.textContent = state.calendarSelectionMode ? "Esci selezione" : "Selezione multipla";
    el.toggleCalendarSelectionModeButton.classList.toggle("button-primary", state.calendarSelectionMode);
    el.toggleCalendarSelectionModeButton.classList.toggle("button-muted", !state.calendarSelectionMode);

    if (el.calendarSelectionStatus) {
      el.calendarSelectionStatus.textContent = selectedCount + " selezionati";
    }
    if (el.calendarEventBulkEdit) {
      el.calendarEventBulkEdit.classList.toggle("is-active", state.calendarSelectionMode || selectedCount > 0);
    }

    el.editSelectedCalendarEventsButton.textContent = "Modifica selezionati";
    el.editSelectedCalendarEventsButton.disabled = selectedCount < 2;
    el.clearSelectedCalendarEventsButton.disabled = selectedCount === 0;
  }

  function openBulkEventEditModal() {
    var selectedEvents = state.selectedCalendarEventIds
      .map(findEvent)
      .filter(Boolean);

    if (selectedEvents.length < 2) {
      window.alert("Seleziona almeno due eventi da modificare.");
      return;
    }

    openEventModal(selectedEvents[0].id);
    el.eventForm.dataset.bulkEditIds = selectedEvents.map(function (event) { return event.id; }).join(",");
    var title = document.getElementById("eventModalTitle");
    if (title) {
      title.textContent = "Modifica multipla calendario (" + selectedEvents.length + " eventi)";
    }
  }

  function renderCalendarShowDeleteControls() {
    if (!el.calendarShowSelect || !el.deleteShowFromCalendarButton) {
      return;
    }

    var allScheduledShows = state.events.reduce(function (acc, scheduled) {
      if (!scheduled.showId) {
        return acc;
      }

      var show = findShow(scheduled.showId);
      if (!show) {
        return acc;
      }

      if (!acc[show.id]) {
        acc[show.id] = {
          id: show.id,
          name: show.name || "Spettacolo senza nome",
          count: 0
        };
      }
      acc[show.id].count += 1;
      return acc;
    }, {});

    var shows = Object.keys(allScheduledShows).map(function (key) {
      return allScheduledShows[key];
    }).sort(function (a, b) {
      return a.name.localeCompare(b.name, "it");
    });

    if (state.calendarBulkShowId && !shows.some(function (item) { return item.id === state.calendarBulkShowId; })) {
      state.calendarBulkShowId = "";
    }

    var options = ['<option value="">Seleziona spettacolo</option>'];
    if (!shows.length) {
      options.push('<option value="" disabled>Nessun risultato</option>');
    } else {
      options = options.concat(shows.map(function (item) {
        var label = item.name + " (" + item.count + " date)";
        return '<option value="' + item.id + '">' + escapeHtml(label) + '</option>';
      }));
    }

    el.calendarShowSelect.innerHTML = options.join("");
    if (state.calendarBulkShowId && shows.some(function (item) { return item.id === state.calendarBulkShowId; })) {
      el.calendarShowSelect.value = state.calendarBulkShowId;
    } else {
      state.calendarBulkShowId = "";
      el.calendarShowSelect.value = "";
    }

    var selected = state.calendarBulkShowId ? allScheduledShows[state.calendarBulkShowId] : null;
    el.deleteShowFromCalendarButton.disabled = !selected;
    var label = selected
      ? "Elimina da tutte le date (" + selected.count + ")"
      : "Elimina da tutte le date";
    el.deleteShowFromCalendarButton.setAttribute("aria-label", label);
    el.deleteShowFromCalendarButton.setAttribute("title", label);

    renderCalendarShowSummary();
  }

  function getCalendarShowScheduledEvents(showId) {
    return state.events.filter(function (event) {
      return event.showId === showId;
    }).sort(function (a, b) {
      return new Date(a.start).getTime() - new Date(b.start).getTime();
    });
  }

  function renderCalendarShowSummary() {
    if (!el.calendarShowSummary || !el.calendarShowSummaryTitle || !el.calendarShowSummaryList || !el.printCalendarShowSummaryButton) {
      return;
    }

    if (!state.calendarBulkShowId) {
      el.calendarShowSummary.classList.add("hidden");
      el.calendarShowSummaryTitle.textContent = "Resoconto date spettacolo";
      el.calendarShowSummaryList.innerHTML = "";
      el.printCalendarShowSummaryButton.disabled = true;
      return;
    }

    var show = findShow(state.calendarBulkShowId);
    var showName = show ? show.name : "Spettacolo selezionato";
    var scheduledEvents = getCalendarShowScheduledEvents(state.calendarBulkShowId);
    var countLabel = scheduledEvents.length === 1 ? "data" : "date";

    el.calendarShowSummary.classList.remove("hidden");
    el.calendarShowSummaryTitle.textContent = "Resoconto date - " + showName + " (" + scheduledEvents.length + " " + countLabel + ")";
    el.printCalendarShowSummaryButton.disabled = !scheduledEvents.length;

    if (!scheduledEvents.length) {
      el.calendarShowSummaryList.innerHTML = '<div class="empty-state">Nessuna data trovata per lo spettacolo selezionato.</div>';
      return;
    }

    el.calendarShowSummaryList.innerHTML = '<ol>' + scheduledEvents.map(function (event) {
      var start = new Date(event.start);
      var end = new Date(start.getTime() + event.duration * 60000);
      var where = eventLocationLabel(event);
      var whereLabel = where ? ' - ' + where : '';
      return '<li><strong>' + escapeHtml(formatDateShort(start)) + '</strong> • ' + escapeHtml(formatTime(start)) + ' - ' + escapeHtml(formatTime(end)) + ' • ' + escapeHtml(eventTypeLabel(event)) + escapeHtml(whereLabel) + '</li>';
    }).join("") + '</ol>';
  }

  function printCalendarShowSummary() {
    if (!state.calendarBulkShowId) {
      window.alert("Seleziona uno spettacolo per stampare l'elenco date.");
      return;
    }

    var show = findShow(state.calendarBulkShowId);
    var showName = show ? show.name : "Spettacolo selezionato";
    var scheduledEvents = getCalendarShowScheduledEvents(state.calendarBulkShowId);
    if (!scheduledEvents.length) {
      window.alert("Nessuna data da stampare per lo spettacolo selezionato.");
      return;
    }

    var rows = scheduledEvents.map(function (event) {
      var start = new Date(event.start);
      var end = new Date(start.getTime() + event.duration * 60000);
      return '<tr>' +
        '<td>' + escapeHtml(formatDateShort(start)) + '</td>' +
        '<td>' + escapeHtml(formatTime(start)) + ' - ' + escapeHtml(formatTime(end)) + '</td>' +
        '<td>' + escapeHtml(eventTypeLabel(event)) + '</td>' +
        '<td>' + escapeHtml(eventLocationLabel(event) || "-") + '</td>' +
      '</tr>';
    }).join("");

    var html = '<!DOCTYPE html><html lang="it"><head><meta charset="utf-8">';
    html += '<title>Elenco date - ' + escapeHtml(showName) + '</title>';
    html += '<base href="' + document.location.href + '">';
    html += '<style>';
    html += 'body{font-family:Arial,sans-serif;font-size:12px;margin:0;padding:10mm;color:#111;}';
    html += '.letterhead{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;border-bottom:1px solid #ddd;padding-bottom:8px;margin-bottom:12px;}';
    html += '.letterhead img{max-width:56px;max-height:48px;object-fit:contain;}';
    html += '.letterhead p{margin:0;font-size:11px;color:#555;}';
    html += 'h1{font-size:18px;margin:0 0 6px;}';
    html += '.meta{margin-bottom:12px;color:#555;font-size:11px;}';
    html += 'table{width:100%;border-collapse:collapse;}';
    html += 'th,td{border:1px solid #bbb;padding:6px;}';
    html += 'th{background:#f3f3f3;text-align:left;}';
    html += '@page{size:A4;margin:10mm;}';
    html += '</style></head><body>';
    html += '<div class="letterhead">';
    html += '<img src="logo.png" alt="Logo Teatro Biondo" onerror="this.style.display=\'none\'">';
    html += '<p>Teatro Biondo</p>';
    html += '</div>';
    html += '<h1>Elenco date - ' + escapeHtml(showName) + '</h1>';
    html += '<div class="meta">Date totali: ' + escapeHtml(String(scheduledEvents.length)) + ' • Stampa: ' + escapeHtml(formatDateLong(new Date())) + '</div>';
    html += '<table><thead><tr><th>Data</th><th>Orario</th><th>Tipo</th><th>Luogo/Sala</th></tr></thead><tbody>' + rows + '</tbody></table>';
    html += '</body></html>';

    var printWindow = window.open("", "", "width=900,height=700");
    if (!printWindow) {
      window.alert("Impossibile aprire la finestra di stampa. Consenti i popup per questa pagina.");
      return;
    }
    printWindow.document.write(html);
    printWindow.document.close();
    setTimeout(function () {
      printWindow.print();
      printWindow.close();
    }, 250);
  }

  function renderAgendaView() {
    var days = state.view === "day" ? [startOfDay(state.cursor)] : rangeDays(startOfWeek(state.cursor), 7);
    var header = '<div class="agenda-head" style="--day-count:' + days.length + '"><div class="agenda-corner">Ora</div>' +
      days.map(function (day) {
        return '<div class="agenda-head-cell"><strong>' + escapeHtml(weekdayLong(day)) + '</strong><span>' + escapeHtml(formatDateShort(day)) + '</span></div>';
      }).join("") + '</div>';

    var timeAxis = '<div class="time-axis">' + range(START_HOUR, END_HOUR).map(function (hour) {
      return "<span>" + pad(hour) + ":00</span>";
    }).join("") + '</div>';

    var columns = days.map(function (day) {
      var events = filteredEventsForDate(day);
      return '<div class="day-timeline" data-date="' + dateKey(day) + '">' + renderPositionedEvents(events) + '</div>';
    }).join("");

    el.calendarRoot.innerHTML = '<div class="agenda" style="--day-count:' + days.length + ';--hour-count:' + (END_HOUR - START_HOUR) + '">' + header + '<div class="agenda-body" style="--day-count:' + days.length + '">' + timeAxis + columns + '</div></div>';
  }

  function renderPositionedEvents(events) {
    if (!events.length) {
      return "";
    }

    var lanes = assignLanes(events);

    return events.map(function (event) {
      var start = new Date(event.start);
      var startMinute = minutesOfDay(start);
      var clippedStart = clamp(startMinute, START_HOUR * 60, END_HOUR * 60);
      var clippedEnd = clamp(startMinute + event.duration, START_HOUR * 60, END_HOUR * 60);
      var top = ((clippedStart - START_HOUR * 60) / TOTAL_MINUTES) * 100;
      var height = Math.max(((clippedEnd - clippedStart) / TOTAL_MINUTES) * 100, 4.2);
      var layout = lanes[event.id] || { lane: 0, laneCount: 1 };
      var width = 100 / layout.laneCount;
      var left = layout.lane * width;

      var selectedClass = state.selectedCalendarEventIds.indexOf(event.id) !== -1 ? ' is-selected' : '';
      return '<button type="button" class="event-card' + selectedClass + '" data-event-id="' + event.id + '" style="--top:' + top + '%;--height:' + height + '%;--left:' + left + '%;--width:' + width + '%;--event-color:' + eventColor(event) + '">' +
        '<strong>' + escapeHtml(eventPreviewTitle(event)) + '</strong>' +
        '<span>' + escapeHtml(eventLocationLabel(event)) + '</span>' +
        '<span>' + escapeHtml(formatTime(start)) + ' • ' + eventResourceIds(event).length + ' risorse</span>' +
        '</button>';
    }).join("");
  }

  function assignLanes(events) {
    var sorted = events.slice().sort(function (a, b) {
      return new Date(a.start).getTime() - new Date(b.start).getTime();
    });
    var laneEnds = [];
    var byId = {};

    sorted.forEach(function (event) {
      var start = minutesOfDay(new Date(event.start));
      var end = start + event.duration;
      var lane = 0;

      while (laneEnds[lane] && laneEnds[lane] > start) {
        lane += 1;
      }

      laneEnds[lane] = end;
      byId[event.id] = { lane: lane, laneCount: 1 };
    });

    var count = Math.max(laneEnds.length, 1);
    Object.keys(byId).forEach(function (id) {
      byId[id].laneCount = count;
    });

    return byId;
  }

  function renderMonthView() {
    var first = startOfMonth(state.cursor);
    var start = startOfWeek(first);
    var days = rangeDays(start, 42);
    var weekdays = rangeDays(startOfWeek(new Date()), 7).map(function (day) {
      return '<div class="weekday">' + escapeHtml(weekdayShort(day)) + '</div>';
    }).join("");

    var cells = days.map(function (day) {
      var dayEvents = filteredEventsForDate(day);
      var visibleEvents = dayEvents.slice(0, 3);
      var muted = day.getMonth() !== state.cursor.getMonth();
      var today = dateKey(day) === dateKey(new Date());

      return '<div class="month-day' + (muted ? " is-muted" : "") + (today ? " is-today" : "") + '" data-date="' + dateKey(day) + '">' +
        '<div class="day-number"><span>' + day.getDate() + '</span><span>' + dayEvents.length + '</span></div>' +
        visibleEvents.map(function (event) {
          var selectedClass = state.selectedCalendarEventIds.indexOf(event.id) !== -1 ? ' is-selected' : '';
          return '<button type="button" class="month-event' + selectedClass + '" data-event-id="' + event.id + '" style="--event-color:' + eventColor(event) + '">' +
            '<strong>' + escapeHtml(eventPreviewTitle(event)) + '</strong>' +
            '<span>' + escapeHtml(eventLocationLabel(event)) + '</span>' +
            '<span>' + escapeHtml(formatTime(new Date(event.start))) + '</span>' +
            '</button>';
        }).join("") +
        (dayEvents.length > 3 ? '<div class="more-events">+' + (dayEvents.length - 3) + ' altri</div>' : "") +
        '</div>';
    }).join("");

    el.calendarRoot.innerHTML = '<div class="month-grid">' + weekdays + cells + '</div>';
  }

  function renderYearView() {
    var year = state.cursor.getFullYear();
    var months = range(0, 12).map(function (month) {
      var first = new Date(year, month, 1);
      var start = startOfWeek(first);
      var days = rangeDays(start, 42);
      var headings = ["L", "M", "M", "G", "V", "S", "D"].map(function (label) {
        return '<div class="mini-weekday">' + label + '</div>';
      }).join("");

      var cells = days.map(function (day) {
        var count = filteredEventsForDate(day).length;
        return '<button class="mini-day' + (day.getMonth() !== month ? " is-muted" : "") + (dateKey(day) === dateKey(new Date()) ? " is-today" : "") + '" type="button" data-date="' + dateKey(day) + '">' +
          day.getDate() + (count ? '<span class="mini-count">' + count + '</span>' : "") +
          '</button>';
      }).join("");

      return '<section class="mini-month"><h3>' + escapeHtml(monthName(first)) + '</h3><div class="mini-grid">' + headings + cells + '</div></section>';
    }).join("");

    el.calendarRoot.innerHTML = '<div class="year-grid">' + months + '</div>';
  }

  function renderShows() {
    var shows = activeShows().filter(showMatchesSearch);
    el.showList.innerHTML = shows.length ? shows.map(renderShowRow).join("") : '<div class="empty-state">Nessuno spettacolo registrato</div>';
  }

  function renderShowRow(show) {
    var scheduledCount = state.events.filter(function (event) {
      return event.showId === show.id;
    }).length;
    var resourceCount = Array.isArray(show.resourceIds) ? show.resourceIds.length : 0;
    var periodCount = Array.isArray(show.periods) ? show.periods.length : 0;

    return '<div class="resource-row show-row" data-show-id="' + show.id + '">' +
      '<div class="row-title"><strong>' + escapeHtml(show.name) + '</strong><span>' + periodCount + ' periodi / ' + resourceCount + ' risorse / ' + escapeHtml(formatEuro(show.cost)) + ' / ' + scheduledCount + ' date in calendario</span></div>' +
      '<div class="row-actions">' +
      '<button class="button button-primary" type="button" data-schedule-show="' + show.id + '">Programma</button>' +
      '<button class="button button-muted" type="button" data-archive-show="' + show.id + '">Archivia</button>' +
      '<button class="button button-muted button-icon" type="button" data-edit-show="' + show.id + '" aria-label="Modifica" title="Modifica">' +
        '<svg class="edit-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
          '<path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zm17.71-10.04c.39-.39.39-1.02 0-1.41l-2.51-2.51a.9959.9959 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 2-1.66z"></path>' +
        '</svg>' +
      '</button>' +
      '<button class="button button-danger button-icon" type="button" data-delete-show="' + show.id + '" aria-label="Elimina" title="Elimina">' +
        '<svg class="trash-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
          '<path d="M9 3h6l1 2h5v2H3V5h5l1-2zm1 6h2v9h-2V9zm4 0h2v9h-2V9zM6 9h12l-1 12H7L6 9z"></path>' +
        '</svg>' +
      '</button>' +
      '</div>' +
      '</div>';
  }

  function renderResources() {
    var resources = state.resources.filter(resourceMatchesSearch).filter(resourceMatchesFilters);
    var groups = state.resourceGroupMode === "category" ? resourcesGroupedByCategory(resources) : resourcesGroupedByType(resources);

    document.querySelectorAll("[data-resource-group]").forEach(function (button) {
      button.classList.toggle("is-active", button.getAttribute("data-resource-group") === state.resourceGroupMode);
    });

    el.resourceFilterType.value = state.resourceTypeFilter;
    el.resourceFilterCategory.value = state.resourceCategoryFilter;

    if (!resources.length) {
      el.resourceList.innerHTML = '<div class="empty-state">Nessuna risorsa</div>';
      return;
    }

    el.resourceList.innerHTML = groups.map(renderResourceGroup).join("");
  }

  function resourcesGroupedByType(resources) {
    return RESOURCE_GROUPS.map(function (group) {
      var rows = resources.filter(function (resource) {
        return resource.type === group.type;
      });

      return {
        label: group.label,
        count: rows.length,
        rows: sortResourceRows(rows)
      };
    }).filter(function (group) {
      return group.count > 0;
    });
  }

  function resourcesGroupedByCategory(resources) {
    return RESOURCE_CATEGORIES.map(function (category) {
      var rows = resources.filter(function (resource) {
        return resource.category === category.id;
      });

      return {
        label: category.label,
        count: rows.length,
        rows: sortResourceRows(rows)
      };
    }).filter(function (group) {
      return group.count > 0;
    });
  }

  function sortResourceRows(resources) {
    return resources.slice().sort(function (a, b) {
      return resourceTypeIndex(a.type) - resourceTypeIndex(b.type) ||
        resourceCategoryIndex(a.category) - resourceCategoryIndex(b.category) ||
        a.name.localeCompare(b.name, "it");
    });
  }

  function renderResourceGroup(group) {
    return '<section class="resource-group">' +
      '<div class="group-title"><span>' + escapeHtml(group.label) + '</span><span>' + group.count + '</span></div>' +
      '<div class="resource-group-rows">' + group.rows.map(renderResourceRow).join("") + '</div>' +
      '</section>';
  }

  function renderResourceRow(resource) {
    var engagementCount = resourceEngagements(resource.id).length;
    var unavailableCount = targetUnavailability("resource", resource.id).length;
    return '<div class="resource-row" data-resource-id="' + resource.id + '">' +
      '<div class="row-title"><strong>' + escapeHtml(resource.name) + '</strong><span>' + escapeHtml(groupLabel(resource.type)) + ' / ' + escapeHtml(categoryLabel(resource.category)) + ' / ' + engagementCount + ' impegni / ' + unavailableCount + ' Non disponibile</span></div>' +
      '<div class="row-actions">' +
      '<button class="button button-primary" type="button" data-view-resource-schedule="' + resource.id + '">Impegni</button>' +
      '<button class="button button-muted" type="button" data-resource-unavailability="' + resource.id + '">Non disponibile</button>' +
      '<button class="button button-muted button-icon" type="button" data-edit-resource="' + resource.id + '" aria-label="Modifica" title="Modifica">' +
        '<svg class="edit-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
          '<path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zm17.71-10.04c.39-.39.39-1.02 0-1.41l-2.51-2.51a.9959.9959 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 2-1.66z"></path>' +
        '</svg>' +
      '</button>' +      
      '<button class="button button-danger button-icon" type="button" data-delete-resource="' + resource.id + '" aria-label="Elimina" title="Elimina">' +
        '<svg class="trash-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
          '<path d="M9 3h6l1 2h5v2H3V5h5l1-2zm1 6h2v9h-2V9zm4 0h2v9h-2V9zM6 9h12l-1 12H7L6 9z"></path>' +
        '</svg>' +
        '</button>' +
      '</div>' +
      '</div>';
  }

  function renderRooms() {
    var rooms = state.rooms.filter(function (room) {
      return !state.search || room.name.toLowerCase().indexOf(state.search) !== -1;
    });

    el.roomList.innerHTML = rooms.length ? rooms.map(function (room) {
      var engagementCount = roomEngagements(room.id).length;
      var unavailableCount = targetUnavailability("room", room.id).length;
      return '<div class="room-row">' +
        '<div class="row-title"><strong>' + escapeHtml(room.name) + '</strong><span>' + (room.capacity ? room.capacity + " posti" : "Capienza non indicata") + ' / ' + engagementCount + ' impegni / ' + unavailableCount + ' Non disponibile</span></div>' +
        '<div class="row-actions">' +
        '<button class="button button-primary" type="button" data-view-room-schedule="' + room.id + '">Impegni</button>' +
        '<button class="button button-muted" type="button" data-room-unavailability="' + room.id + '">Non disponibile</button>' +
        '<button class="button button-muted button-icon" type="button" data-edit-room="' + room.id + '" aria-label="Modifica" title="Modifica">' +
          '<svg class="edit-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
            '<path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zm17.71-10.04c.39-.39.39-1.02 0-1.41l-2.51-2.51a.9959.9959 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 2-1.66z"></path>' +
          '</svg>' +
        '</button>' +        
        '<button class="button button-danger button-icon" type="button" data-delete-room="' + room.id + '" aria-label="Elimina" title="Elimina">' +
          '<svg class="trash-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
            '<path d="M9 3h6l1 2h5v2H3V5h5l1-2zm1 6h2v9h-2V9zm4 0h2v9h-2V9zM6 9h12l-1 12H7L6 9z"></path>' +
          '</svg>' +
          '</button>' +        
        '</div>' +
        '</div>';
    }).join("") : '<div class="empty-state">Nessuna sala</div>';

    renderRoomColorLegend();
    populateRoomOptions();
  }

  function renderArchive() {
    renderArchivedShowsByYear();

    var conflicts = detectConflicts();
    el.conflictList.innerHTML = conflicts.length ? conflicts.map(function (conflict) {
      return '<div class="conflict-row"><strong>' + escapeHtml(conflict.title) + '</strong><span>' + escapeHtml(conflict.detail) + '</span></div>';
    }).join("") : '<div class="empty-state">Nessun conflitto</div>';

    var now = new Date();
    var upcoming = state.events.filter(function (event) {
      return new Date(event.start) >= now;
    }).slice(0, 8);

    el.upcomingList.innerHTML = upcoming.length ? upcoming.map(function (event) {
      return '<button type="button" class="upcoming-row" data-event-id="' + event.id + '">' +
        '<strong>' + escapeHtml(eventTitle(event)) + '</strong><span>' + escapeHtml(formatDateTime(new Date(event.start))) + ' - ' + escapeHtml(eventLocationLabel(event)) + '</span>' +
        '</button>';
    }).join("") : '<div class="empty-state">Nessuno spettacolo programmato</div>';
  }

  function renderArchivedShowsByYear() {
    if (!el.archivedShowList) {
      return;
    }

    var archived = archivedShows().slice().sort(function (a, b) {
      return new Date(b.archivedAt || 0).getTime() - new Date(a.archivedAt || 0).getTime();
    });

    if (!archived.length) {
      el.archivedShowList.innerHTML = '<div class="empty-state">Nessuno spettacolo archiviato</div>';
      return;
    }

    var groups = archived.reduce(function (acc, show) {
      var year = archiveYearForShow(show);
      if (!acc[year]) {
        acc[year] = [];
      }
      acc[year].push(show);
      return acc;
    }, {});

    var years = Object.keys(groups).sort(function (a, b) {
      return Number(b) - Number(a);
    });

    el.archivedShowList.innerHTML = years.map(function (year) {
      return '<section class="resource-group">' +
        '<div class="group-title"><span>' + escapeHtml(year) + '</span><span>' + groups[year].length + '</span></div>' +
        '<div class="resource-group-rows">' + groups[year].map(function (show) {
          var archivedOn = show.archivedAt ? formatDateInputValue(dateKey(new Date(show.archivedAt))) : "-";
          return '<div class="resource-row" data-archived-show-id="' + show.id + '">' +
            '<div class="row-title"><strong>' + escapeHtml(show.name) + '</strong><span>Archiviato il ' + escapeHtml(archivedOn) + '</span></div>' +
            '<div class="row-actions">' +
              '<button class="button button-primary" type="button" data-restore-show="' + show.id + '">Ripristina</button>' +
            '</div>' +
          '</div>';
        }).join('') + '</div>' +
      '</section>';
    }).join("");
  }

  function resourceMatchesMaterialFilters(resource) {
    if (state.materialTypeFilter && resource.type !== state.materialTypeFilter) {
      return false;
    }
    if (state.materialCategoryFilter && resource.category !== state.materialCategoryFilter) {
      return false;
    }
    return true;
  }

  function materialMatchesSearch(resource) {
    var term = state.sectionSearch || state.search || "";
    term = term.toLowerCase();
    if (!term) {
      return true;
    }
    return resource.name.toLowerCase().indexOf(term) !== -1 ||
      (resource.category || "").toLowerCase().indexOf(term) !== -1 ||
      (resource.brand || "").toLowerCase().indexOf(term) !== -1 ||
      (resource.model || "").toLowerCase().indexOf(term) !== -1 ||
      (resource.firstName || "").toLowerCase().indexOf(term) !== -1 ||
      (resource.lastName || "").toLowerCase().indexOf(term) !== -1;
  }

  function resourceIsAvailableInPeriod(resource) {
    if (!state.materialFromDate || !state.materialToDate) {
      return true;
    }
    var from = startOfDay(new Date(state.materialFromDate));
    var to = endOfDay(new Date(state.materialToDate));
    if (isNaN(from.getTime()) || isNaN(to.getTime()) || to < from) {
      return true;
    }

    var assignments = state.events.filter(function (event) {
      var eventStart = new Date(event.start);
      var eventEnd = new Date(eventStart.getTime() + Number(event.duration || 0) * 60000);
      return event.resourceIds && event.resourceIds.indexOf(resource.id) !== -1 && eventEnd >= from && eventStart <= to;
    });

    var unavailable = state.unavailability.filter(function (period) {
      return period.targetType === "resource" && period.targetId === resource.id && new Date(period.end) >= from && new Date(period.start) <= to;
    });

    return assignments.length === 0 && unavailable.length === 0;
  }

  function openContactForm(contactId) {
    if (contactId) {
      var contact = state.contacts.filter(function (item) {
        return item.id === contactId;
      })[0] || null;
      if (contact) {
        el.contactId.value = contact.id;
        el.contactFirstName.value = contact.firstName || "";
        el.contactLastName.value = contact.lastName || "";
        el.contactCompany.value = contact.company || "";
        el.contactTheater.value = contact.theater || "";
        el.contactRole.value = contact.role || "";
        el.contactEmail.value = contact.email || "";
        el.contactPhone.value = contact.phone || "";
        el.contactNotes.value = contact.notes || "";
      }
    } else {
      resetContactForm();
    }
    toggleContactForm(true);
  }

  function toggleContactForm(visible) {
    el.contactForm.classList.toggle("hidden", !visible);
    el.addContactButton.setAttribute("aria-expanded", visible ? "true" : "false");
    if (visible && el.contactFirstName) {
      el.contactFirstName.focus();
    }
  }

  function resetContactForm() {
    el.contactForm.reset();
    el.contactId.value = "";
    el.contactFirstName.value = "";
    el.contactLastName.value = "";
    el.contactCompany.value = "";
    el.contactTheater.value = "";
    el.contactRole.value = "";
    el.contactEmail.value = "";
    el.contactPhone.value = "";
    el.contactNotes.value = "";
  }

  function renderContacts() {
    var contacts = state.contacts.filter(contactMatchesSearch);
    el.contactList.innerHTML = contacts.length ? contacts.map(renderContactRow).join("") : '<div class="empty-state">Nessun contatto</div>';
  }

  function renderContactRow(contact) {
    var details = [];
    if (contact.firstName) details.push('<strong>Nome:</strong> ' + escapeHtml(contact.firstName));
    if (contact.lastName) details.push('<strong>Cognome:</strong> ' + escapeHtml(contact.lastName));
    if (contact.company) details.push('<strong>Società:</strong> ' + escapeHtml(contact.company));
    if (contact.theater) details.push('<strong>Teatro:</strong> ' + escapeHtml(contact.theater));
    if (contact.role) details.push('<strong>Ruolo:</strong> ' + escapeHtml(contact.role));
    if (contact.phone) details.push('<strong>Telefono:</strong> ' + escapeHtml(contact.phone));
    if (contact.email) details.push('<strong>Email:</strong> ' + escapeHtml(contact.email));
    if (contact.notes) details.push('<strong>Note:</strong> ' + escapeHtml(contact.notes));

    return '<div class="resource-row contact-row" data-contact-id="' + contact.id + '">' +
      '<div class="row-title"><strong>' + escapeHtml(contact.name) + '</strong><span>' + escapeHtml(contact.role || "") + '</span></div>' +
      '<div class="contact-detail hidden">' + (details.length ? '<div class="detail-block">' + details.join('<br>') + '</div>' : '<div class="detail-block">Nessuna informazione disponibile</div>') + '</div>' +
      '<div class="row-actions">' +
      '<button class="button button-muted" type="button" data-edit-contact="' + contact.id + '">Modifica</button>' +
      '<button class="button button-danger" type="button" data-delete-contact="' + contact.id + '" aria-label="Elimina" title="Elimina">' +
        '<svg class="trash-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
          '<path d="M9 3h6l1 2h5v2H3V5h5l1-2zm1 6h2v9h-2V9zm4 0h2v9h-2V9zM6 9h12l-1 12H7L6 9z"></path>' +
        '</svg> Elimina' +
      '</button>' +
      '</div>' +
      '</div>';
  }

  function contactMatchesSearch(contact) {
    var term = state.sectionSearch || state.search || "";
    term = term.toLowerCase();
    if (!term) {
      return true;
    }
    return contact.name.toLowerCase().indexOf(term) !== -1 ||
      (contact.firstName || "").toLowerCase().indexOf(term) !== -1 ||
      (contact.lastName || "").toLowerCase().indexOf(term) !== -1 ||
      (contact.company || "").toLowerCase().indexOf(term) !== -1 ||
      (contact.theater || "").toLowerCase().indexOf(term) !== -1 ||
      (contact.role || "").toLowerCase().indexOf(term) !== -1 ||
      (contact.email || "").toLowerCase().indexOf(term) !== -1 ||
      (contact.phone || "").toLowerCase().indexOf(term) !== -1 ||
      (contact.notes || "").toLowerCase().indexOf(term) !== -1;
  }

  async function handleContactSubmit(event) {
    event.preventDefault();
    if (contactSubmitInProgress) {
      return;
    }
    contactSubmitInProgress = true;
    try {
      var contact = {
        id: el.contactId.value || uid("contact"),
      firstName: el.contactFirstName.value.trim(),
      lastName: el.contactLastName.value.trim(),
      company: el.contactCompany.value.trim(),
      theater: el.contactTheater.value.trim(),
      role: el.contactRole.value.trim(),
      email: el.contactEmail.value.trim(),
      phone: el.contactPhone.value.trim(),
      notes: el.contactNotes.value.trim()
    };

    contact.name = (contact.firstName + " " + contact.lastName).trim() || contact.role || contact.company || "Contatto";

    state.contacts = state.contacts.filter(function (item) {
      return item.id !== contact.id;
    }).concat(contact);
    await state.storage.put("contacts", contact);
    sortData();
    renderAll();
    showContactMessage("Contatto salvato");
    resetContactForm();
    toggleContactForm(false);
  } finally {
      contactSubmitInProgress = false;
    }
  }

  function showContactMessage(message) {
    if (!el.contactMessage) {
      return;
    }
    el.contactMessage.textContent = message;
    el.contactMessage.classList.remove("hidden");
    window.setTimeout(function () {
      el.contactMessage.classList.add("hidden");
      el.contactMessage.textContent = "";
    }, 2500);
  }

  function handleContactListClick(event) {
    var editButton = event.target.closest("[data-edit-contact]");
    var deleteButton = event.target.closest("[data-delete-contact]");
    var row = event.target.closest(".contact-row");

    if (editButton) {
      openContactForm(editButton.getAttribute("data-edit-contact"));
      return;
    }

    if (deleteButton) {
      deleteContact(deleteButton.getAttribute("data-delete-contact"));
      return;
    }

    if (row) {
      var detail = row.querySelector(".contact-detail");
      if (detail) {
        detail.classList.toggle("hidden");
      }
    }
  }

  async function deleteContact(contactId) {
    var normalizedId = String(contactId || "");
    state.contacts = state.contacts.filter(function (item) {
      return String(item.id) !== normalizedId;
    });

    if (normalizedId) {
      var storageId = /^\d+$/.test(normalizedId) ? Number(normalizedId) : normalizedId;
      await state.storage.delete("contacts", storageId);
    }

    renderAll();
  }

  function openQuoteForm(quoteId) {
    populateShowOptions(null, el.quoteShow);
    resetQuoteForm();
    if (quoteId) {
      var quote = state.quotes.filter(function (item) {
        return item.id === quoteId;
      })[0] || null;
      if (quote) {
        el.quoteId.value = quote.id;
        el.quoteName.value = quote.name || "";
        el.quoteShow.value = quote.reference || "";
        el.quoteNotes.value = quote.notes || "";
        if (quote.fileName) {
          el.quoteFileInfo.textContent = "File allegato: " + quote.fileName;
        }
      }
    }
    toggleQuoteForm(true);
  }

  function toggleQuoteForm(visible) {
    el.quoteForm.classList.toggle("hidden", !visible);
    el.addQuoteButton.setAttribute("aria-expanded", visible ? "true" : "false");
    if (visible) {
      el.quoteShow.focus();
    }
  }

  function resetQuoteForm() {
    el.quoteForm.reset();
    el.quoteId.value = "";
    if (el.quoteName) el.quoteName.value = "";
    el.quoteFileInfo.textContent = "";
  }

  function renderQuotes() {
    var quotes = state.quotes.filter(quoteMatchesSearch);
    el.quoteList.innerHTML = quotes.length ? quotes.map(renderQuoteRow).join("") : '<div class="empty-state">Nessun preventivo</div>';
  }

  function renderQuoteRow(quote) {
    var show = findShow(quote.reference);
    var title = quote.name || (show ? show.name : (quote.reference || "Preventivo"));
    return '<div class="resource-row">' +
      '<div class="row-title"><strong>' + escapeHtml(title) + '</strong><span>' + escapeHtml(quote.fileName || "Nessun file") + ' • ' + (quote.createdAt ? escapeHtml(formatDateShort(new Date(quote.createdAt))) : "") + '</span></div>' +
      '<div class="row-actions">' +
      (quote.fileData ? '<button class="button button-primary" type="button" data-view-quote="' + quote.id + '">Visualizza</button>' +
        '<button class="button button-muted" type="button" data-download-quote="' + quote.id + '">Scarica</button>' : '') +
      '<button class="button button-muted" type="button" data-edit-quote="' + quote.id + '">Modifica</button>' +
      '<button class="button button-danger button-icon" type="button" data-delete-quote="' + quote.id + '" aria-label="Elimina" title="Elimina">' +
        '<svg class="trash-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
          '<path d="M9 3h6l1 2h5v2H3V5h5l1-2zm1 6h2v9h-2V9zm4 0h2v9h-2V9zM6 9h12l-1 12H7L6 9z"></path>' +
        '</svg>' +
      '</button>' +
      '</div>' +
      '</div>';
  }

  function quoteMatchesSearch(quote) {
    var term = state.sectionSearch || state.search || "";
    term = term.toLowerCase();
    if (!term) {
      return true;
    }
    var show = findShow(quote.reference);
    return (quote.name || "").toLowerCase().indexOf(term) !== -1 ||
      (show ? show.name.toLowerCase() : "").indexOf(term) !== -1 ||
      (quote.fileName || "").toLowerCase().indexOf(term) !== -1 ||
      (quote.notes || "").toLowerCase().indexOf(term) !== -1;
  }

  async function handleQuoteSubmit(event) {
    event.preventDefault();

    var quoteId = el.quoteId.value || uid("quote");
    var existing = state.quotes.filter(function (item) {
      return item.id === quoteId;
    })[0] || null;
    var quote = {
      id: quoteId,
      name: el.quoteName ? el.quoteName.value.trim() : "",
      reference: el.quoteShow ? el.quoteShow.value : "",
      notes: el.quoteNotes.value.trim(),
      createdAt: existing ? existing.createdAt : new Date().toISOString()
    };

    try {
      var file = el.quoteFile.files[0];
      if (file) {
        quote.fileName = file.name;
        quote.fileType = file.type || "application/octet-stream";
        quote.fileData = await readFileAsDataURL(file);
      } else if (existing) {
        quote.fileName = existing.fileName;
        quote.fileType = existing.fileType;
        quote.fileData = existing.fileData;
      }

      state.quotes = state.quotes.filter(function (item) {
        return item.id !== quote.id;
      }).concat(quote);
      await state.storage.put("quotes", quote);
      sortData();
      renderAll();
      resetQuoteForm();
      toggleQuoteForm(false);
    } catch (error) {
      window.alert("Errore durante il salvataggio dell'allegato. Prova un file più piccolo o riapri la pagina.");
      console.error(error);
    }
  }

  function handleQuoteListClick(event) {
    var editButton = event.target.closest("[data-edit-quote]");
    var deleteButton = event.target.closest("[data-delete-quote]");
    var downloadButton = event.target.closest("[data-download-quote]");
    var viewButton = event.target.closest("[data-view-quote]");

    if (editButton) {
      openQuoteForm(editButton.getAttribute("data-edit-quote"));
      return;
    }
    if (downloadButton) {
      downloadQuote(downloadButton.getAttribute("data-download-quote"));
      return;
    }
    if (viewButton) {
      openQuoteInViewer(viewButton.getAttribute("data-view-quote"));
      return;
    }
    if (deleteButton) {
      deleteQuote(deleteButton.getAttribute("data-delete-quote"));
    }
  }

  async function deleteQuote(quoteId) {
    state.quotes = state.quotes.filter(function (item) {
      return item.id !== quoteId;
    });
    await state.storage.delete("quotes", quoteId);
    renderAll();
  }

  function openQuoteInViewer(quoteId) {
    var quote = state.quotes.filter(function (item) {
      return item.id === quoteId;
    })[0];
    if (!quote || !quote.fileData) {
      return;
    }
    displayAttachmentViewer(quote.fileName || "Preventivo", quote.fileType || "", quote.fileData);
  }

  function renderMaterials() {
    var filtered = state.resources.filter(resourceMatchesMaterialFilters).filter(materialMatchesSearch);
    var availableResources = filtered.filter(resourceIsAvailableInPeriod);
    var hasDateRange = state.materialFromDate && state.materialToDate && !isNaN(new Date(state.materialFromDate).getTime()) && !isNaN(new Date(state.materialToDate).getTime()) && new Date(state.materialToDate) >= new Date(state.materialFromDate);
    var displayResources = hasDateRange ? availableResources : filtered;

    el.materialSummary.innerHTML = [
      metric("Risorse filtrate", filtered.length, "elementi"),
      metric("Disponibili", availableResources.length, "elementi")
    ].join("");

    el.materialsList.innerHTML = displayResources.length ? displayResources.map(function (resource) {
      var isAvailable = resourceIsAvailableInPeriod(resource);
      var badge = resource.type === "person" ? "Persona" : "Materiale";
      var status = hasDateRange ? (isAvailable ? 'Disponibile nel periodo' : 'Non disponibile nel periodo') : (resourceEngagements(resource.id).length ? resourceEngagements(resource.id).length + ' impegni' : 'Disponibile');
      return '<div class="resource-row" data-resource-id="' + resource.id + '">' +
        '<div class="row-title"><strong>' + escapeHtml(resource.name) + '</strong><span>' + escapeHtml(badge) + ' • ' + escapeHtml(categoryLabel(resource.category)) + ' • ' + escapeHtml(status) + '</span></div>' +
        '<div class="row-actions">' +
        '<button class="button button-primary" type="button" data-view-resource-schedule="' + resource.id + '">Impegni</button>' +
        '</div>' +
        '</div>';
    }).join("") : '<div class="empty-state">Nessuna risorsa disponibile nel periodo selezionato</div>';
  }

  function renderSearchSection() {
    var term = state.sectionSearch || state.search || "";
    var query = term.trim().toLowerCase();
    if (!query) {
      el.searchResults.innerHTML = '<div class="empty-state">Inserisci un termine di ricerca per trovare contatti, spettacoli, sale, risorse o preventivi.</div>';
      return;
    }

    var showRows = state.shows.filter(function (show) {
      var text = (show.name + " " + show.description).toLowerCase();
      return !query || text.indexOf(query) !== -1;
    }).map(function (show) {
      return '<div class="resource-row"><div class="row-title"><strong>' + escapeHtml(show.name) + '</strong><span>Spettacolo</span></div></div>';
    });
    var roomRows = state.rooms.filter(function (room) {
      return !query || room.name.toLowerCase().indexOf(query) !== -1;
    }).map(function (room) {
      return '<div class="resource-row"><div class="row-title"><strong>' + escapeHtml(room.name) + '</strong><span>Sala</span></div></div>';
    });
    var resourceRows = state.resources.filter(function (resource) {
      var text = (resource.name + " " + groupLabel(resource.type) + " " + categoryLabel(resource.category) + " " + (resource.notes || "")).toLowerCase();
      return !query || text.indexOf(query) !== -1;
    }).map(function (resource) {
      return '<div class="resource-row"><div class="row-title"><strong>' + escapeHtml(resource.name) + '</strong><span>' + escapeHtml(groupLabel(resource.type)) + '</span></div></div>';
    });
    var contactRows = state.contacts.filter(contactMatchesSearch).map(function (contact) {
      return '<div class="resource-row"><div class="row-title"><strong>' + escapeHtml(contact.name) + '</strong><span>Contatto</span></div></div>';
    });
    var quoteRows = state.quotes.filter(quoteMatchesSearch).map(function (quote) {
      var show = findShow(quote.reference);
      return '<div class="resource-row"><div class="row-title"><strong>' + escapeHtml(show ? show.name : quote.reference) + '</strong><span>Preventivo</span></div></div>';
    });

    var rows = [].concat(showRows, roomRows, resourceRows, contactRows, quoteRows);
    el.searchResults.innerHTML = rows.length ? rows.join("") : '<div class="empty-state">Nessun risultato trovato</div>';
  }

  function normalizeContact(contact) {
    var firstName = contact.firstName || "";
    var lastName = contact.lastName || "";
    var name = (firstName + " " + lastName).trim() || contact.name || contact.role || contact.company || "Contatto";
    return {
      id: contact.id || uid("contact"),
      name: name,
      firstName: firstName,
      lastName: lastName,
      company: contact.company || "",
      theater: contact.theater || "",
      role: contact.role || "",
      email: contact.email || "",
      phone: contact.phone || "",
      notes: contact.notes || ""
    };
  }

  function normalizeQuote(quote) {
    return {
      id: quote.id || uid("quote"),
      reference: quote.reference || "",
      fileName: quote.fileName || "",
      fileType: quote.fileType || "",
      fileData: quote.fileData || "",
      notes: quote.notes || "",
      createdAt: quote.createdAt || new Date().toISOString()
    };
  }

  function normalizeRequest(request) {
    var additionalSigs = Array.isArray(request.additionalSignatures) ? request.additionalSignatures : [];
    return {
      id: request.id || uid("request"),
      type: request.type || "",
      number: request.number || "",
      title: request.title || "",
      requester: request.requester || "",
      office: request.office || "",
      date: request.date || "",
      supplier: request.supplier || "",
      contact: request.contact || "",
      manager: request.manager || "",
      phone: request.phone || "",
      email: request.email || "",
      description: request.description || "",
      amount: Number(request.amount) || 0,
      notes: request.notes || "",
      additionalSignatures: additionalSigs,
      quoteId: request.quoteId || "",
      createdAt: request.createdAt || new Date().toISOString()
    };
  }

  function displayAttachmentViewer(fileName, fileType, fileData) {
    if (!el.attachmentViewerBody || !el.attachmentViewerModal) {
      return;
    }
    currentViewerAttachment = {
      fileName: fileName,
      fileData: fileData
    };

    var content = "";
    if (fileType.indexOf("image/") === 0) {
      content = '<img class="attachment-preview-image" src="' + escapeHtml(fileData) + '" alt="' + escapeHtml(fileName) + '">';
    } else if (fileType === "application/pdf") {
      content = '<iframe class="attachment-preview-iframe" src="' + escapeHtml(fileData) + '"></iframe>';
    } else {
      content = '<p>Anteprima non disponibile per questo formato di file.</p>';
    }
    
    el.attachmentViewerBody.innerHTML = '<div class="detail-section"><h4>' + escapeHtml(fileName) + '</h4>' + content + '</div>' +
      '<div class="detail-actions"><button class="button button-muted" type="button" data-download-viewer>Scarica</button></div>';
    showModal(el.attachmentViewerModal);
  }

  function downloadAttachmentFile(fileName, fileData) {
    if (!fileData) {
      return;
    }
    var link = document.createElement("a");
    link.href = fileData;
    link.download = fileName || "allegato";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  function downloadEventAttachment(eventId, attachmentKey) {
    var event = findEvent(eventId);
    var show = eventShow(event);
    if (!show || !show.attachments || !show.attachments[attachmentKey] || !show.attachments[attachmentKey].fileData) {
      return;
    }
    var attachment = show.attachments[attachmentKey];
    downloadAttachmentFile(attachment.fileName || "Allegato", attachment.fileData);
  }

  function downloadShowAttachment(showId, attachmentKey) {
    var show = findShow(showId);
    if (!show || !show.attachments || !show.attachments[attachmentKey] || !show.attachments[attachmentKey].fileData) {
      return;
    }
    var attachment = show.attachments[attachmentKey];
    downloadAttachmentFile(attachment.fileName || "Allegato", attachment.fileData);
  }

  function downloadQuote(quoteId) {
    var quote = state.quotes.filter(function (item) {
      return item.id === quoteId;
    })[0];
    if (!quote || !quote.fileData) {
      return;
    }
    downloadAttachmentFile(quote.fileName || "Preventivo", quote.fileData);
  }

  function readFileAsDataURL(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () {
        resolve(reader.result);
      };
      reader.onerror = function () {
        reject(reader.error);
      };
      reader.readAsDataURL(file);
    });
  }

  function openEventModal(eventId, dateValue, showId) {
    var event = eventId ? findEvent(eventId) : null;
    var title = document.getElementById("eventModalTitle");
    var start = event ? new Date(event.start) : defaultEventDate(dateValue);
    var selectedShowId = event ? event.showId : (showId || (state.shows[0] ? state.shows[0].id : ""));
    var appointmentMode = event ? (!event.showId || !findShow(event.showId)) : !state.shows.length;
    var defaultType = event && event.type ? event.type : (appointmentMode ? "appointment" : "show");
    var scheduleShowMode = !!showId;

    el.eventForm.reset();
    el.eventForm.dataset.fixedShow = scheduleShowMode ? "true" : "false";
    el.eventFormError.textContent = "";
    el.enableRepeatPeriod.checked = false;
    el.repeatPeriodSection.classList.add("hidden");
    el.eventForm.dataset.bulkEditIds = "";
    document.querySelectorAll('[data-exclude-day]').forEach(function (checkbox) {
      checkbox.checked = false;
    });
    populateShowOptions(selectedShowId);
    populateRoomOptions();
    renderEventDateInputs([{ start: start, type: defaultType }]);

    document.getElementById("eventId").value = event ? event.id : "";
    el.eventType.value = defaultType;
    el.eventTitle.value = event ? (event.title || "") : "";

    el.eventShow.value = selectedShowId;
    document.getElementById("eventRoom").value = event ? event.roomId : (state.rooms[0] ? state.rooms[0].id : "");
    if (el.eventTourneKind) {
      el.eventTourneKind.value = event && event.tourneKind ? event.tourneKind : "allestimento";
    }
    if (el.eventCity) {
      el.eventCity.value = event && event.city ? event.city : "";
    }
    if (el.eventTheater) {
      el.eventTheater.value = event && event.theater ? event.theater : "";
    }
    updateEventFormFields();

    title.textContent = event ? "Modifica calendario" : "Inserisci in calendario";
    showModal(el.eventModal);
  }

  function defaultEventDate(dateValue) {
    var base = dateValue ? parseDateKey(dateValue) : new Date(state.cursor.getTime());
    base.setHours(20, 30, 0, 0);
    return base;
  }

  async function handleEventSubmit(event) {
    event.preventDefault();
    el.eventFormError.textContent = "";

    var bulkEditIds = (el.eventForm.dataset.bulkEditIds || "").split(",").map(function (id) { return id.trim(); }).filter(Boolean);
    if (bulkEditIds.length) {
      await handleBulkEventSubmit(bulkEditIds);
      return;
    }

    var id = document.getElementById("eventId").value || uid("event");
    var existing = findEvent(id);
    var type = el.eventType.value;
    var tourneKind = el.eventTourneKind ? el.eventTourneKind.value : "allestimento";
    var eventCity = el.eventCity ? (el.eventCity.value ? el.eventCity.value.trim() : "") : "";
    var eventTheater = el.eventTheater ? (el.eventTheater.value ? el.eventTheater.value.trim() : "") : "";
    var show = (type === "show" || type === "prova" || type === "replica" || type === "allestimento" || (type === "tourne" && tourneKind === "show")) ? findShow(el.eventShow.value) : null;
    var titleInput = el.eventTitle.value ? el.eventTitle.value.trim() : "";
    var roomId = document.getElementById("eventRoom").value || "";

    var rows = Array.prototype.slice.call(el.eventDateList.querySelectorAll(".event-date-row"));
    if (!rows.length) {
      rows = [null];
    }

    var dateEntries = rows.map(function (row) {
      if (!row) {
        return { start: defaultEventDate(), duration: show ? Number(show.duration) : 120, type: el.eventType.value };
      }
      var sd = row.querySelector("[data-event-start-date]") ? row.querySelector("[data-event-start-date]").value : "";
      var st = row.querySelector("[data-event-start-time]") ? row.querySelector("[data-event-start-time]").value : "";
      var ed = row.querySelector("[data-event-end-date]") ? row.querySelector("[data-event-end-date]").value : "";
      var et = row.querySelector("[data-event-end-time]") ? row.querySelector("[data-event-end-time]").value : "";
      var rowType = row.querySelector("[data-event-type]") ? row.querySelector("[data-event-type]").value : el.eventType.value;

      var start;
      if (sd) {
        var startTimeDefault = st || timeInputValue(defaultEventDate());
        start = inputDateTime(sd, st || startTimeDefault);
      } else {
        start = defaultEventDate();
      }

      var duration = show ? Number(show.duration) : 120;
      if (ed || et) {
        var endDateFor = ed || sd || dateKey(start);
        var endTimeFor = et || st || timeInputValue(new Date(start.getTime() + duration * 60000));
        var end = inputDateTime(endDateFor, endTimeFor);
        if (!isNaN(end.getTime()) && end > start) {
          duration = Math.max(Math.round((end.getTime() - start.getTime()) / 60000), 1);
        }
      }

      return { start: start, duration: duration, type: rowType };
    });

    // Per tournè e appuntamenti non assegniamo una sala.
    var anyEntryTourne = dateEntries.some(function (entry) { return entry.type === 'tourne'; });
    var anyEntryAppointment = dateEntries.some(function (entry) { return entry.type === 'appointment'; });
    if (type === 'tourne' || anyEntryTourne || type === 'appointment' || anyEntryAppointment) {
      roomId = "";
    }

    var candidates = dateEntries.map(function (entry, index) {
      var candidateExisting = index === 0 ? existing : null;
      var rowType = entry.type || type;

      var effectiveKind = rowType;
      var effectiveKindForShow = rowType;
      if (rowType === "tourne") {
        effectiveKindForShow = tourneKind === "show" ? "show" : "allestimento";
      }

      var showForRow = (effectiveKindForShow === "show" || effectiveKindForShow === "prova" || effectiveKindForShow === "replica" || effectiveKindForShow === "allestimento") ? findShow(el.eventShow.value) : null;

      var eventTitleValue;
      if (titleInput) {
        eventTitleValue = titleInput;
      } else if (showForRow) {
        if (rowType === "show") {
          eventTitleValue = showForRow.name;
        } else if (rowType === "prova" || rowType === "replica" || rowType === "allestimento") {
          eventTitleValue = rowType.charAt(0).toUpperCase() + rowType.slice(1) + " - " + showForRow.name;
        } else if (rowType === "appointment") {
          eventTitleValue = "Appuntamento" + (showForRow ? " - " + showForRow.name : "");
        } else if (rowType === "tourne") {
          var kindLabel = (tourneKind === "allestimento") ? "Allestimento" : "Spettacolo";
          eventTitleValue = showForRow ? ("Tournè (" + kindLabel + ") - " + showForRow.name) : ("Tournè (" + kindLabel + ")");
        } else {
          eventTitleValue = showForRow.name;
        }
      } else {
        if (rowType === "appointment") {
          eventTitleValue = "Appuntamento";
        } else if (rowType === "tourne") {
          var kindLabel2 = (tourneKind === "allestimento") ? "Allestimento" : "Spettacolo";
          eventTitleValue = "Tournè (" + kindLabel2 + ")";
        } else {
          eventTitleValue = rowType.charAt(0).toUpperCase() + rowType.slice(1);
        }
      }

      var relatedResources = candidateExisting && Array.isArray(candidateExisting.resourceIds)
        ? candidateExisting.resourceIds.slice()
        : (showForRow ? (Array.isArray(showForRow.resourceIds) ? showForRow.resourceIds.slice() : []) : []);

      var effectiveTypeForColor = rowType === "tourne" ? (tourneKind === "allestimento" ? "allestimento" : "show") : rowType;

      return {
        id: index === 0 ? id : uid("event"),
        type: rowType,
        tourneKind: rowType === "tourne" ? tourneKind : undefined,
        city: eventCity || undefined,
        theater: eventTheater || undefined,
        showId: showForRow ? showForRow.id : "",
        title: eventTitleValue,
        roomId: roomId,
        start: entry.start.toISOString(),
        duration: candidateExisting ? candidateExisting.duration : entry.duration,
        color: getColorForEventTypeAndRoom(effectiveTypeForColor, roomId) || (showForRow ? showForRow.color : defaultEventColor(eventTitleValue)),
        resourceIds: relatedResources,
        notes: candidateExisting ? candidateExisting.notes || "" : ""
      };
    });

    for (var i = 0; i < candidates.length; i += 1) {
      var candidate = candidates[i];
      var ignoreId = i === 0 && existing ? existing.id : "";
      var roomConflict = findRoomConflict(candidate, ignoreId);
      if (roomConflict) {
        el.eventFormError.textContent = "Sala occupata da " + eventTitle(roomConflict) + " alle " + formatTime(new Date(roomConflict.start)) + ".";
        return;
      }

      var roomUnavailable = findRoomUnavailability(candidate);
      if (roomUnavailable) {
        el.eventFormError.textContent = "Sala non disponibile nel periodo selezionato.";
        return;
      }

      var resourceConflicts = findResourceConflicts(candidate, candidate.resourceIds, ignoreId);
      if (resourceConflicts.length) {
        el.eventFormError.textContent = "Alcune risorse dello spettacolo sono gia occupate nello stesso orario.";
        return;
      }

      var resourceUnavailable = findResourceUnavailabilityConflicts(candidate, candidate.resourceIds);
      if (resourceUnavailable.length) {
        el.eventFormError.textContent = "Alcune risorse dello spettacolo non sono disponibili nello stesso orario.";
        return;
      }

      for (var j = i + 1; j < candidates.length; j += 1) {
        if (eventsOverlap(candidate, candidates[j])) {
          el.eventFormError.textContent = "Due date inserite si sovrappongono.";
          return;
        }
      }
    }

    await Promise.all(candidates.map(upsertEvent));
    state.cursor = new Date(candidates[0].start);
    closeModals();
    renderAll();
  }

  async function handleBulkEventSubmit(eventIds) {
    var existingEvents = eventIds.map(findEvent).filter(Boolean);
    if (!existingEvents.length) {
      el.eventFormError.textContent = "Nessun evento valido selezionato.";
      return;
    }

    var type = el.eventType.value;
    var tourneKind = el.eventTourneKind ? el.eventTourneKind.value : "allestimento";
    var eventCity = el.eventCity ? (el.eventCity.value ? el.eventCity.value.trim() : "") : "";
    var eventTheater = el.eventTheater ? (el.eventTheater.value ? el.eventTheater.value.trim() : "") : "";
    var titleInput = el.eventTitle.value ? el.eventTitle.value.trim() : "";
    var show = (type === "show" || type === "prova" || type === "replica" || type === "allestimento" || (type === "tourne" && tourneKind === "show")) ? findShow(el.eventShow.value) : null;
    var roomId = document.getElementById("eventRoom").value || "";

    if (type === "tourne" || type === "appointment") {
      roomId = "";
    }

    var candidates = existingEvents.map(function (currentEvent) {
      var rowType = type;
      var effectiveKindForShow = rowType;
      if (rowType === "tourne") {
        effectiveKindForShow = tourneKind === "show" ? "show" : "allestimento";
      }
      var showForRow = (effectiveKindForShow === "show" || effectiveKindForShow === "prova" || effectiveKindForShow === "replica" || effectiveKindForShow === "allestimento") ? show : null;

      var eventTitleValue;
      if (titleInput) {
        eventTitleValue = titleInput;
      } else if (showForRow) {
        if (rowType === "show") {
          eventTitleValue = showForRow.name;
        } else if (rowType === "prova" || rowType === "replica" || rowType === "allestimento") {
          eventTitleValue = rowType.charAt(0).toUpperCase() + rowType.slice(1) + " - " + showForRow.name;
        } else if (rowType === "appointment") {
          eventTitleValue = "Appuntamento" + (showForRow ? " - " + showForRow.name : "");
        } else if (rowType === "tourne") {
          var kindLabel = (tourneKind === "allestimento") ? "Allestimento" : "Spettacolo";
          eventTitleValue = showForRow ? ("Tournè (" + kindLabel + ") - " + showForRow.name) : ("Tournè (" + kindLabel + ")");
        } else {
          eventTitleValue = showForRow.name;
        }
      } else {
        if (rowType === "appointment") {
          eventTitleValue = "Appuntamento";
        } else if (rowType === "tourne") {
          var kindLabel2 = (tourneKind === "allestimento") ? "Allestimento" : "Spettacolo";
          eventTitleValue = "Tournè (" + kindLabel2 + ")";
        } else {
          eventTitleValue = rowType.charAt(0).toUpperCase() + rowType.slice(1);
        }
      }

      var effectiveTypeForColor = rowType === "tourne" ? (tourneKind === "allestimento" ? "allestimento" : "show") : rowType;
      return {
        id: currentEvent.id,
        type: rowType,
        tourneKind: rowType === "tourne" ? tourneKind : undefined,
        city: eventCity || undefined,
        theater: eventTheater || undefined,
        showId: showForRow ? showForRow.id : "",
        title: eventTitleValue,
        roomId: roomId,
        start: currentEvent.start,
        duration: currentEvent.duration,
        color: getColorForEventTypeAndRoom(effectiveTypeForColor, roomId) || (showForRow ? showForRow.color : defaultEventColor(eventTitleValue)),
        resourceIds: Array.isArray(currentEvent.resourceIds) ? currentEvent.resourceIds.slice() : [],
        notes: currentEvent.notes || ""
      };
    });

    var previousEvents = state.events.slice();
    try {
      state.events = state.events.filter(function (scheduled) {
        return eventIds.indexOf(scheduled.id) === -1;
      });

      for (var i = 0; i < candidates.length; i += 1) {
        var candidate = candidates[i];
        var roomConflict = findRoomConflict(candidate, "");
        if (roomConflict) {
          el.eventFormError.textContent = "Sala occupata da " + eventTitle(roomConflict) + " alle " + formatTime(new Date(roomConflict.start)) + ".";
          return;
        }

        var roomUnavailable = findRoomUnavailability(candidate);
        if (roomUnavailable) {
          el.eventFormError.textContent = "Sala non disponibile nel periodo selezionato.";
          return;
        }

        var resourceConflicts = findResourceConflicts(candidate, candidate.resourceIds, "");
        if (resourceConflicts.length) {
          el.eventFormError.textContent = "Alcune risorse dello spettacolo sono gia occupate nello stesso orario.";
          return;
        }

        var resourceUnavailable = findResourceUnavailabilityConflicts(candidate, candidate.resourceIds);
        if (resourceUnavailable.length) {
          el.eventFormError.textContent = "Alcune risorse dello spettacolo non sono disponibili nello stesso orario.";
          return;
        }

        state.events.push(candidate);
      }
    } finally {
      state.events = previousEvents;
    }

    await Promise.all(candidates.map(upsertEvent));
    el.eventForm.dataset.bulkEditIds = "";
    state.calendarSelectionMode = false;
    state.selectedCalendarEventIds = [];
    closeModals();
    renderAll();
  }

  async function upsertEvent(event) {
    state.events = state.events.filter(function (item) {
      return item.id !== event.id;
    });
    state.events.push(event);
    sortData();
    await state.storage.put("events", event);
  }

  function openEventDetail(eventId) {
    var event = findEvent(eventId);
    if (!event) {
      return;
    }

    var show = eventShow(event);
    var resources = eventResourceIds(event).map(findResource).filter(Boolean);
    var grouped = RESOURCE_GROUPS.map(function (group) {
      var items = resources.filter(function (resource) {
        return resource.type === group.type;
      });
      if (!items.length) {
        return "";
      }
      return '<div class="detail-section"><h4>' + escapeHtml(group.label) + '</h4><div class="tag-list">' +
        items.map(function (resource) {
          return '<span class="tag">' + escapeHtml(resource.name) + '</span>';
        }).join("") + '</div></div>';
    }).join("");

    var attachmentSection = '';
    if (show && show.attachments) {
      var attachmentLabels = {
        technical: 'Scheda Tecnica',
        scene: 'Bozzetto Scena',
        lighting: 'Pianta Luci',
        costume: 'Bozzetti Costumi'
      };
      var attachments = Object.keys(show.attachments).filter(function (key) {
        var item = show.attachments[key];
        return item && item.fileData;
      }).map(function (key) {
        var item = show.attachments[key];
        return '<div class="resource-row">' +
          '<div class="row-title"><strong>' + escapeHtml(attachmentLabels[key] || key) + '</strong><span>' + escapeHtml(item.fileName || 'Allegato') + '</span></div>' +
          '<div class="row-actions">' +
            '<button class="button button-primary" type="button" data-view-attachment="' + key + '" data-event-id="' + event.id + '">Visualizza</button>' +
            '<button class="button button-muted" type="button" data-download-attachment="' + key + '" data-event-id="' + event.id + '">Scarica</button>' +
          '</div>' +
        '</div>';
      }).join('');
      if (attachments) {
        attachmentSection = '<div class="detail-section"><h4>Allegati</h4>' + attachments + '</div>';
      }
    }

    var expensesSection = '';
    if (show) {
      var showExpenses = Array.isArray(show.expenses) ? show.expenses : [];
      if (showExpenses.length) {
        expensesSection = '<div class="detail-section"><h4>Spese</h4><div class="assignment-grid">' + showExpenses.map(function (expense) {
          return '<div class="resource-row">' +
            '<div class="row-title"><strong>' + escapeHtml(expense.department || "Altro") + '</strong><span>' + escapeHtml(formatEuro(expense.amount || 0)) + ' / ' + escapeHtml(expense.paymentType || "N/A") + '</span></div>' +
            (expense.purchaseDate ? '<div class="row-meta">Data acquisto: ' + escapeHtml(formatDateInputValue(expense.purchaseDate)) + '</div>' : '') +
            (expense.store ? '<div class="row-meta">Negozio: ' + escapeHtml(expense.store) + '</div>' : '') +
            (expense.detail ? '<div class="row-meta">' + escapeHtml(expense.detail) + '</div>' : '') +
          '</div>';
        }).join('') + '</div></div>';
      } else {
        expensesSection = '<div class="detail-section"><h4>Spese</h4><p>Nessuna spesa registrata</p></div>';
      }
    }

    el.eventDetailBody.innerHTML =
      '<div class="detail-header">' +
      '<p class="eyebrow">' + escapeHtml(eventTypeLabel(event)) + '</p>' +
      '<h3 id="eventDetailTitle">' + escapeHtml(eventTitle(event)) + '</h3>' +
      '<div class="detail-meta">' +
      '<span class="tag">' + escapeHtml(formatDateTime(new Date(event.start))) + '</span>' +
      '<span class="tag">' + event.duration + ' min</span>' +
      '<span class="tag">' + escapeHtml(eventLocationLabel(event)) + '</span>' +
      (show ? '<span class="tag">' + escapeHtml(formatEuro(show.cost)) + '</span>' : '') +
      '</div>' +
      '</div>' +
      '<div class="detail-section"><h4>Descrizione</h4><p>' + escapeHtml(eventDescription(event) || "Nessuna descrizione") + '</p></div>' +
      (grouped || '<div class="detail-section"><h4>Risorse</h4><p>Nessuna risorsa assegnata</p></div>') +
      expensesSection +
      attachmentSection +
      '<div id="eventAttachmentPreview"></div>' +
      '<div class="detail-actions">' +
      '<button class="button button-primary" type="button" data-detail-action="assign" data-event-id="' + event.id + '">Gestisci risorse</button>' +
      '<button class="button button-muted button-icon" type="button" data-detail-action="edit" data-event-id="' + event.id + '" aria-label="Modifica" title="Modifica">' +
        '<svg class="edit-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
          '<path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zm17.71-10.04c.39-.39.39-1.02 0-1.41l-2.51-2.51a.9959.9959 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 2-1.66z"></path>' +
        '</svg>' +
      '</button>' +
      '<button class="button button-danger button-icon" type="button" data-detail-action="delete" data-event-id="' + event.id + '" aria-label="Elimina" title="Elimina">' +
        '<svg class="trash-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
          '<path d="M9 3h6l1 2h5v2H3V5h5l1-2zm1 6h2v9h-2V9zm4 0h2v9h-2V9zM6 9h12l-1 12H7L6 9z"></path>' +
        '</svg>' +
        '</button>' +      
      '</div>';

    showModal(el.eventDetailModal);
  }

  async function handleEventDetailClick(event) {
    var button = event.target.closest("[data-detail-action], [data-view-attachment], [data-download-attachment]");
    if (!button) {
      return;
    }

    var eventId = button.getAttribute("data-event-id");
    if (button.hasAttribute("data-download-attachment")) {
      downloadEventAttachment(eventId, button.getAttribute("data-download-attachment"));
      return;
    }
    if (button.hasAttribute("data-view-attachment")) {
      openEventAttachment(eventId, button.getAttribute("data-view-attachment"));
      return;
    }

    var action = button.getAttribute("data-detail-action");

    if (action === "edit") {
      closeModals();
      openEventModal(eventId);
    } else if (action === "assign") {
      closeModals();
      openAssignmentModal(eventId);
    } else if (action === "delete") {
      if (window.confirm("Eliminare questo spettacolo?")) {
        await deleteEvent(eventId);
        renderAll();
        closeModals();
      }
    }
  }

  async function deleteEvent(eventId) {
    state.events = state.events.filter(function (event) {
      return event.id !== eventId;
    });
    await state.storage.delete("events", eventId);
  }

  async function handleDeleteShowFromCalendar() {
    var showId = state.calendarBulkShowId || (el.calendarShowSelect ? el.calendarShowSelect.value : "");
    if (!showId) {
      window.alert("Seleziona uno spettacolo da eliminare dal calendario.");
      return;
    }

    var scheduled = state.events.filter(function (event) {
      return event.showId === showId;
    });

    if (!scheduled.length) {
      window.alert("Nessuna data trovata in calendario per questo spettacolo.");
      state.calendarBulkShowId = "";
      renderCalendarShowDeleteControls();
      return;
    }

    var show = findShow(showId);
    var showName = show ? show.name : "spettacolo selezionato";
    var dateLabel = scheduled.length === 1 ? "data" : "date";
    var question = 'Eliminare "' + showName + '" da tutte le ' + scheduled.length + ' ' + dateLabel + ' in calendario?';

    if (!window.confirm(question)) {
      return;
    }

    var eventIds = scheduled.map(function (event) {
      return event.id;
    });

    state.events = state.events.filter(function (event) {
      return event.showId !== showId;
    });
    await Promise.all(eventIds.map(function (eventId) {
      return state.storage.delete("events", eventId);
    }));

    state.calendarBulkShowId = "";
    closeModals();
    sortData();
    renderAll();
  }

  function openAssignmentModal(eventId) {
    var event = findEvent(eventId);
    if (!event) {
      return;
    }

    state.assignmentEventId = eventId;
    el.assignmentError.textContent = "";
    document.getElementById("assignmentTitle").textContent = "Risorse per questa data";

    el.assignmentSummary.innerHTML =
      '<strong>' + escapeHtml(eventTitle(event)) + '</strong>' +
      '<span> ' + escapeHtml(formatDateTime(new Date(event.start))) +
      ' - ' + escapeHtml(eventLocationLabel(event)) + '</span>';
    renderAssignmentGrid(event);
    showModal(el.assignmentModal);
  }

  function renderAssignmentGrid(event) {
    var html = "";

    RESOURCE_GROUPS.forEach(function (group) {
      group.categories.forEach(function (category) {
        var resources = state.resources.filter(function (resource) {
          return resource.type === group.type && resource.category === category.id;
        });

        html += '<section class="assignment-group"><h4>' + escapeHtml(category.label) + '</h4>';
        html += resources.length ? resources.map(function (resource) {
          var assigned = eventResourceIds(event).indexOf(resource.id) !== -1;
          var conflict = resourceConflictForEvent(resource.id, event.id);
          var unavailable = resourceUnavailableForEvent(resource.id, event.id);
          var disabled = (conflict || unavailable) && !assigned;
          var note = category.label;

          if (conflict) {
            note = "Occupata: " + conflict.title + " (" + formatTime(new Date(conflict.start)) + ")";
          } else if (unavailable) {
            note = "Non disponibile: " + formatDateTime(new Date(unavailable.start)) + " - " + formatDateTime(new Date(unavailable.end));
          }

          return '<label class="resource-option' + (conflict || unavailable ? " is-unavailable" : "") + '">' +
            '<input type="checkbox" name="resourceIds" value="' + resource.id + '"' + (assigned ? " checked" : "") + (disabled ? " disabled" : "") + '>' +
            '<span>' + escapeHtml(resource.name) + '<small>' + escapeHtml(note) + ' / ' + escapeHtml(formatEuro(resource.cost)) + '</small></span>' +
            '</label>';
        }).join("") : '<div class="empty-state">Nessuna risorsa</div>';
        html += '</section>';
      });
    });

    el.assignmentGrid.innerHTML = html;
  }

  async function handleAssignmentSubmit(event) {
    event.preventDefault();
    el.assignmentError.textContent = "";

    var scheduledEvent = findEvent(state.assignmentEventId);
    if (!scheduledEvent) {
      return;
    }

    var selected = Array.prototype.slice.call(
      el.assignmentGrid.querySelectorAll('input[name="resourceIds"]:checked')
    ).map(function (input) {
      return input.value;
    });

    var conflicts = findResourceConflicts(scheduledEvent, selected, scheduledEvent.id);
    if (conflicts.length) {
      el.assignmentError.textContent = "Una o piu risorse selezionate sono gia occupate nello stesso orario.";
      return;
    }

    var unavailable = findResourceUnavailabilityConflicts(scheduledEvent, selected);
    if (unavailable.length) {
      el.assignmentError.textContent = "Una o piu risorse selezionate non sono disponibili nello stesso orario.";
      return;
    }

    // Salvo le risorse solo su questa specifica data in calendario.
    scheduledEvent.resourceIds = selected;

    await upsertEvent(scheduledEvent);
    closeModals();
    renderAll();
    openEventDetail(scheduledEvent.id);
  }

  function showAttachmentEntries() {
    return [
      { type: "technical", label: "Scheda Tecnica", field: el.showAttachmentTechnical, infoField: el.showAttachmentTechnicalInfo },
      { type: "scene", label: "Bozzetto Scena", field: el.showAttachmentScene, infoField: el.showAttachmentSceneInfo },
      { type: "lighting", label: "Pianta Luci", field: el.showAttachmentLighting, infoField: el.showAttachmentLightingInfo },
      { type: "costume", label: "Bozzetti Costumi", field: el.showAttachmentCostume, infoField: el.showAttachmentCostumeInfo }
    ];
  }

  function isImageAttachment(item) {
    if (!item) {
      return false;
    }
    if (item.fileType && item.fileType.indexOf("image/") === 0) {
      return true;
    }
    return typeof item.fileData === "string" && item.fileData.indexOf("data:image/") === 0;
  }

  function renderShowAttachmentEditor() {
    var showId = document.getElementById("showId").value;
    var show = showId ? findShow(showId) : null;
    var attachments = show && show.attachments ? show.attachments : {};

    showAttachmentEntries().forEach(function (entry) {
      if (!entry.infoField) {
        return;
      }

      var existing = attachments && attachments[entry.type] ? attachments[entry.type] : null;
      var selectedFile = entry.field && entry.field.files && entry.field.files[0] ? entry.field.files[0] : null;
      var selectedPreview = state.showDraft.newAttachmentPreviews[entry.type] || "";
      var markedForRemoval = state.showDraft.removedAttachmentTypes.indexOf(entry.type) !== -1;
      var chunks = [];

      if (existing && existing.fileData) {
        chunks.push('<span>Attuale: <strong>' + escapeHtml(existing.fileName || entry.label) + '</strong></span>');
        if (!selectedFile) {
          chunks.push(
            '<span class="show-attachment-actions">' +
            '<button class="button button-primary" type="button" data-view-show-form-attachment="' + entry.type + '" data-show-id="' + show.id + '">Visualizza</button>' +
            '<button class="button button-muted" type="button" data-download-show-form-attachment="' + entry.type + '" data-show-id="' + show.id + '">Scarica</button>' +
            '<button class="button ' + (markedForRemoval ? 'button-muted' : 'button-danger') + '" type="button" data-toggle-remove-show-attachment="' + entry.type + '">' +
            (markedForRemoval ? 'Annulla rimozione' : 'Rimuovi') +
            '</button>' +
            '</span>'
          );
        } else {
          chunks.push(
            '<span class="show-attachment-actions">' +
            '<button class="button button-muted" type="button" data-download-show-form-attachment="' + entry.type + '" data-show-id="' + show.id + '">Scarica attuale</button>' +
            '</span>'
          );
        }
      }

      if (selectedFile) {
        chunks.push('<span>Nuovo file: <strong>' + escapeHtml(selectedFile.name) + '</strong></span>');
      }

      if (existing && existing.fileData && isImageAttachment(existing) && !markedForRemoval && !selectedFile) {
        chunks.push('<img class="show-attachment-thumb" src="' + existing.fileData + '" alt="Anteprima allegato ' + escapeHtml(entry.label) + '">');
      }

      if (selectedPreview) {
        chunks.push('<img class="show-attachment-thumb" src="' + selectedPreview + '" alt="Anteprima nuovo allegato ' + escapeHtml(entry.label) + '">');
      }

      if (!chunks.length) {
        entry.infoField.classList.add("hidden");
        entry.infoField.innerHTML = "";
      } else {
        entry.infoField.classList.remove("hidden");
        entry.infoField.innerHTML = chunks.join(' ');
      }
    });
  }

  function toggleShowAttachmentRemoval(type) {
    if (!type) {
      return;
    }

    if (state.showDraft.removedAttachmentTypes.indexOf(type) === -1) {
      state.showDraft.removedAttachmentTypes.push(type);
    } else {
      state.showDraft.removedAttachmentTypes = state.showDraft.removedAttachmentTypes.filter(function (item) {
        return item !== type;
      });
    }

    renderShowAttachmentEditor();
  }

  async function handleShowSubmit(event) {
    event.preventDefault();

    var id = document.getElementById("showId").value || uid("show");
    var existing = findShow(id);
    var name = document.getElementById("showName").value.trim();
    var durationInput = Number(el.showDuration.value);
    var duration = durationInput > 0 ? durationInput : (existing ? Number(existing.duration) || 120 : 120);
    var roomId = (existing && existing.roomId) || (state.rooms[0] ? state.rooms[0].id : "");
    var periods = state.showDraft.periods.slice();
    var resourceAssignments = state.showDraft.resourceAssignments.slice();
    var expenses = state.showDraft.expenses.slice();

    if (!name) {
      window.alert("Compila il nome dello spettacolo.");
      return;
    }

    var attachments = existing && existing.attachments ? Object.assign({}, existing.attachments) : {};
    var attachmentFiles = showAttachmentEntries();

    state.showDraft.removedAttachmentTypes.forEach(function (type) {
      delete attachments[type];
    });

    var show = {
      id: id,
      name: name,
      description: document.getElementById("showDescription").value.trim(),
      archived: existing ? !!existing.archived : false,
      archivedAt: existing ? (existing.archivedAt || "") : "",
      roomId: roomId,
      duration: duration,
      periods: periods,
      resourceAssignments: resourceAssignments,
      resourceIds: resourceAssignments.map(function (assignment) {
        return assignment.resourceId;
      }),
      attachments: attachments,
      expenses: expenses,
      cost: calculateShowExpenseTotal({ expenses: expenses }),
      color: existing ? existing.color : defaultEventColor(name)
    };

    var fileReaders = attachmentFiles.filter(function (entry) {
      return entry.field && entry.field.files && entry.field.files[0];
    }).map(function (entry) {
      return readFileAsDataURL(entry.field.files[0]).then(function (dataUrl) {
        attachments[entry.type] = {
          fileName: entry.field.files[0].name,
          fileType: entry.field.files[0].type,
          fileData: dataUrl
        };
      });
    });

    await Promise.all(fileReaders);

    state.shows = state.shows.filter(function (item) {
      return item.id !== show.id;
    });
    state.shows.push(show);
    state.events.forEach(function (scheduled) {
      if (scheduled.showId === show.id) {
        scheduled.title = show.name;
        scheduled.color = show.color;
        scheduled.resourceIds = show.resourceIds.slice();
      }
    });
    sortData();
    await state.storage.put("shows", show);
    await Promise.all(state.events.filter(function (scheduled) {
      return scheduled.showId === show.id;
    }).map(function (scheduled) {
      return state.storage.put("events", scheduled);
    }));
    resetShowForm();
    setShowFormVisible(false);
    renderAll();
  }

  function handleShowListClick(event) {
    var scheduleButton = event.target.closest("[data-schedule-show]");
    var archiveButton = event.target.closest("[data-archive-show]");
    var editButton = event.target.closest("[data-edit-show]");
    var deleteButton = event.target.closest("[data-delete-show]");

    if (scheduleButton) {
      openEventModal(null, null, scheduleButton.getAttribute("data-schedule-show"));
    } else if (archiveButton) {
      setShowArchived(archiveButton.getAttribute("data-archive-show"), true);
    } else if (editButton) {
      editShow(editButton.getAttribute("data-edit-show"));
    } else if (deleteButton) {
      deleteShow(deleteButton.getAttribute("data-delete-show"));
    }
    else {
      var row = event.target.closest("[data-show-id]");
      if (row) {
        openShowDetail(row.getAttribute("data-show-id"));
      }
    }
  }

  function handleArchivedShowListClick(event) {
    var restoreButton = event.target.closest("[data-restore-show]");
    if (restoreButton) {
      setShowArchived(restoreButton.getAttribute("data-restore-show"), false);
      return;
    }

    var row = event.target.closest("[data-archived-show-id]");
    if (row) {
      openShowDetail(row.getAttribute("data-archived-show-id"));
    }
  }

  async function setShowArchived(showId, archived) {
    var show = findShow(showId);
    if (!show) {
      return;
    }

    if (archived) {
      if (!window.confirm("Archiviare questo spettacolo? Non comparirà più negli elenchi operativi finché non viene ripristinato.")) {
        return;
      }
      show.archived = true;
      show.archivedAt = new Date().toISOString();
    } else {
      show.archived = false;
      show.archivedAt = "";
    }

    if (state.expenseReportShowId === show.id && show.archived) {
      state.expenseReportShowId = "";
    }

    state.expenseSummarySelectedShowIds = state.expenseSummarySelectedShowIds.filter(function (id) {
      return id !== show.id;
    });

    await state.storage.put("shows", show);
    renderAll();
  }

  function editShow(showId) {
    var show = findShow(showId);
    if (!show) {
      return;
    }

    setShowFormVisible(true);
    document.getElementById("showId").value = show.id;
    document.getElementById("showName").value = show.name;
    document.getElementById("showDescription").value = show.description || "";
    el.showDuration.value = show.duration || "";
    state.showDraft.periods = Array.isArray(show.periods) ? show.periods.slice() : [];
    state.showDraft.resourceAssignments = Array.isArray(show.resourceAssignments) ? show.resourceAssignments.slice() : [];
    state.showDraft.expenses = Array.isArray(show.expenses) ? show.expenses.slice() : [];
    state.showDraft.removedAttachmentTypes = [];
    state.showDraft.newAttachmentPreviews = {};
    renderShowResourceGrid(state.showDraft.resourceAssignments);
    renderShowExpenses(state.showDraft.expenses);
    renderShowAttachmentEditor();
    updateShowResourceCategoryOptions();
    updateShowResourceControls();
    document.getElementById("showName").focus();
  }

  function openShowDetail(showId) {
    var show = findShow(showId);
    if (!show) {
      return;
    }

    var scheduledCount = state.events.filter(function (event) { return event.showId === show.id; }).length;
    var resourceAssignments = Array.isArray(show.resourceAssignments) ? show.resourceAssignments : [];
    var periods = Array.isArray(show.periods) ? show.periods : [];

    var resourcesHtml = '';
    if (resourceAssignments.length) {
      resourcesHtml = resourceAssignments.map(function (assignment) {
        var res = findResource(assignment.resourceId);
        return '<div class="resource-row"><div class="row-title"><strong>' + escapeHtml(res ? res.name : assignment.resourceId) + '</strong><span>' + (assignment.quantity ? assignment.quantity + ' x' : '') + '</span></div></div>';
      }).join('');
    } else {
      resourcesHtml = '<p>Nessuna risorsa associata</p>';
    }

    var periodsHtml = '';
    if (periods.length) {
      periodsHtml = '<ul>' + periods.map(function (p) {
        var when = '';
        if (p.date) when += escapeHtml(formatDateInputValue(p.date));
        if (p.time) when += (when ? ' ' : '') + escapeHtml(p.time);
        if (p.endTime) when += ' - ' + escapeHtml(p.endTime);
        if (p.activity) when += ' • ' + escapeHtml(p.activity);
        return '<li>' + when + '</li>';
      }).join('') + '</ul>';
    } else {
      periodsHtml = '<p>Nessun periodo impostato</p>';
    }

    var expensesHtml = '';
    if (Array.isArray(show.expenses) && show.expenses.length) {
      expensesHtml = '<div class="assignment-grid">' + show.expenses.map(function (exp) {
        return '<div class="resource-row"><div class="row-title"><strong>' + escapeHtml(exp.department || '') + '</strong><span>' + escapeHtml(formatEuro(exp.amount || 0)) + ' • ' + escapeHtml(exp.paymentType || '') + '</span></div>' +
          (exp.detail ? '<div class="row-meta">' + escapeHtml(exp.detail) + '</div>' : '') +
        '</div>';
      }).join('') + '</div>';
    } else {
      expensesHtml = '<p>Nessuna spesa registrata</p>';
    }

    var attachmentSection = '';
    if (show.attachments) {
      var keys = Object.keys(show.attachments).filter(function (k) { return show.attachments[k] && show.attachments[k].fileData; });
      if (keys.length) {
        var attachments = keys.map(function (key) {
          var att = show.attachments[key];
          return '<div class="resource-row">' +
            '<div class="row-title"><strong>' + escapeHtml(att.fileName || key) + '</strong><span>' + escapeHtml(key) + '</span></div>' +
            '<div class="row-actions">' +
            '<button class="button button-primary" type="button" data-view-show-attachment="' + key + '" data-show-id="' + show.id + '">Visualizza</button>' +
            '<button class="button button-muted" type="button" data-download-show-attachment="' + key + '" data-show-id="' + show.id + '">Scarica</button>' +
            '</div>' +
          '</div>';
        }).join('');
        attachmentSection = '<div class="detail-section"><h4>Allegati</h4>' + attachments + '</div>';
      }
    }

    el.showDetailBody.innerHTML =
      '<div class="detail-header" data-show-id="' + show.id + '">' +
      '<p class="eyebrow">Scheda spettacolo</p>' +
      '<h3 id="showDetailTitle">' + escapeHtml(show.name) + '</h3>' +
      '<div class="detail-meta">' +
      '<span class="tag">Durata: ' + escapeHtml(String(show.duration || '')) + ' min</span>' +
      '<span class="tag">Costo: ' + escapeHtml(formatEuro(show.cost || 0)) + '</span>' +
      '<span class="tag">Periodi: ' + periods.length + '</span>' +
      '<span class="tag">Risorse: ' + resourceAssignments.length + '</span>' +
      '<span class="tag">Date programmate: ' + scheduledCount + '</span>' +
      '</div>' +
      '</div>' +
      '<div class="detail-section"><h4>Descrizione</h4><p>' + escapeHtml(show.description || 'Nessuna descrizione') + '</p></div>' +
      '<div class="detail-section"><h4>Periodi</h4>' + periodsHtml + '</div>' +
      '<div class="detail-section"><h4>Risorse</h4>' + resourcesHtml + '</div>' +
      attachmentSection +
      '<div class="detail-section"><h4>Spese</h4>' + expensesHtml + '</div>' +
      '<div id="showAttachmentPreview"></div>' +
      '<div class="detail-actions">' +
      '<button class="button button-primary" type="button" data-detail-action="print" data-show-id="' + show.id + '">Stampa</button>' +
      '<button class="button button-muted" type="button" data-close-modal>Chiudi</button>' +
      '</div>';

    showModal(el.showDetailModal);
  }

  function openShowAttachment(showId, attachmentKey) {
    var show = findShow(showId);
    if (!show || !show.attachments || !show.attachments[attachmentKey] || !show.attachments[attachmentKey].fileData) {
      return;
    }
    var attachment = show.attachments[attachmentKey];
    var fileName = attachment.fileName || "Allegato";
    var fileType = attachment.fileType || "";
    displayAttachmentViewer(fileName, fileType, attachment.fileData);
  }

  function handleShowDetailClick(event) {
    var attachmentButton = event.target.closest("[data-view-show-attachment], [data-download-show-attachment]");
    var printButton = event.target.closest("[data-detail-action]");

    if (attachmentButton) {
      if (attachmentButton.hasAttribute("data-download-show-attachment")) {
        downloadShowAttachment(attachmentButton.getAttribute("data-show-id"), attachmentButton.getAttribute("data-download-show-attachment"));
      } else {
        openShowAttachment(attachmentButton.getAttribute("data-show-id"), attachmentButton.getAttribute("data-view-show-attachment"));
      }
      return;
    }
    if (printButton && printButton.getAttribute("data-detail-action") === "print") {
      printShowDetail(printButton.getAttribute("data-show-id"));
      return;
    }
  }

  function printShowDetail(showId) {
    var show = findShow(showId);
    if (!show) {
      return;
    }

    var printWindow = window.open("", "", "width=900,height=700");
    if (!printWindow) {
      alert("Impossibile aprire la finestra di stampa. Consenti i popup per questa pagina.");
      return;
    }

    var periods = Array.isArray(show.periods) ? show.periods : [];
    var resources = Array.isArray(show.resourceAssignments) ? show.resourceAssignments : [];
    var expenses = Array.isArray(show.expenses) ? show.expenses : [];

    var periodsHtml = periods.length
      ? '<ul>' + periods.map(function (period) {
          var text = [formatDateInputValue(period.date), period.time || "", period.endTime ? ("- " + period.endTime) : "", period.activity ? ("• " + period.activity) : ""]
            .filter(Boolean)
            .join(" ");
          return '<li>' + escapeHtml(text) + '</li>';
        }).join("") + '</ul>'
      : '<p>Nessun periodo impostato</p>';

    var resourcesHtml = resources.length
      ? '<ul>' + resources.map(function (assignment) {
          var resource = findResource(assignment.resourceId);
          var label = resource ? resource.name : assignment.resourceId;
          var qty = assignment.quantity ? (' x' + assignment.quantity) : '';
          return '<li>' + escapeHtml(label + qty) + '</li>';
        }).join("") + '</ul>'
      : '<p>Nessuna risorsa associata</p>';

    var totalExpenses = calculateShowExpenseTotal({ expenses: expenses });
    var expensesHtml = expenses.length
      ? '<table class="expense-print-table"><thead><tr><th>Reparto</th><th>Dettaglio</th><th>Negozio</th><th>Data acquisto</th><th>Pagamento</th><th>Importo</th></tr></thead><tbody>' +
          expenses.map(function (expense) {
            return '<tr>' +
              '<td>' + escapeHtml(expense.department || "") + '</td>' +
              '<td>' + escapeHtml(expense.detail || "") + '</td>' +
              '<td>' + escapeHtml(expense.store || "") + '</td>' +
              '<td>' + escapeHtml(formatDateInputValue(expense.purchaseDate)) + '</td>' +
              '<td>' + escapeHtml(expense.paymentType || "") + '</td>' +
              '<td class="numeric-cell">' + escapeHtml(formatEuro(expense.amount || 0)) + '</td>' +
            '</tr>';
          }).join("") +
          '</tbody><tfoot><tr><td colspan="5">Totale</td><td class="numeric-cell">' + escapeHtml(formatEuro(totalExpenses)) + '</td></tr></tfoot></table>'
      : '<p>Nessuna spesa registrata</p>';

    var html = '<!DOCTYPE html><html><head><meta charset="utf-8">';
    html += '<title>Scheda spettacolo - ' + escapeHtml(show.name || "") + '</title>';
    html += '<base href="' + document.location.href + '">';
    html += '<style>';
    html += 'body{font-family:Arial,sans-serif;margin:0;line-height:1.5;color:#111;padding:6mm 10mm 10mm;}';
    html += '.request-document{max-width:900px;margin:0 auto;}';
    html += '.request-print-logo{display:flex;justify-content:center;margin:2mm 0 10px;}';
    html += '.request-print-logo img{max-width:52px;max-height:44px;width:auto;height:auto;display:block;object-fit:contain;}';
    html += '.document-header{border-bottom:2px solid #333;padding-bottom:18px;margin-bottom:24px;text-align:center;}';
    html += '.document-header h2{margin:0 0 8px;font-size:24px;}';
    html += '.document-date{font-size:12px;color:#666;}';
    html += '.document-section{margin-bottom:22px;}';
    html += '.document-section h3{border-bottom:1px solid #ddd;padding-bottom:4px;margin-bottom:8px;font-size:14px;text-transform:uppercase;}';
    html += '.document-section p,.document-section li{font-size:12px;}';
    html += '.expense-print-table{width:100%;border-collapse:collapse;margin-top:8px;}';
    html += '.expense-print-table th,.expense-print-table td{border:1px solid #bbb;padding:6px 8px;font-size:11px;text-align:left;}';
    html += '.expense-print-table th{background:#f2f2f2;font-weight:700;}';
    html += '.expense-print-table tfoot td{font-weight:700;background:#f7f7f7;}';
    html += '.numeric-cell{text-align:right !important;}';
    html += '@page{size:A4;margin:10mm;}';
    html += '</style></head><body>';
    html += '<div class="request-document">';
    html += '<div class="request-print-logo"><img src="logo.png" alt="Logo Ufficio Allestimenti" onerror="this.style.display=\'none\'"></div>';
    html += '<div class="document-header">';
    html += '<h2>Scheda spettacolo - ' + escapeHtml(show.name || "") + '</h2>';
    html += '<div class="document-date">Data stampa: ' + escapeHtml(formatDateLong(new Date())) + '</div>';
    html += '</div>';
    html += '<div class="document-section"><h3>Descrizione</h3><p>' + escapeHtml(show.description || "Nessuna descrizione") + '</p></div>';
    html += '<div class="document-section"><h3>Periodi</h3>' + periodsHtml + '</div>';
    html += '<div class="document-section"><h3>Risorse</h3>' + resourcesHtml + '</div>';
    html += '<div class="document-section"><h3>Spese</h3>' + expensesHtml + '</div>';
    html += '</div></body></html>';

    printWindow.document.write(html);
    printWindow.document.close();
    setTimeout(function () {
      printWindow.print();
      printWindow.close();
    }, 300);
  }

  async function deleteShow(showId) {
    var used = state.events.some(function (event) {
      return event.showId === showId;
    });

    if (used) {
      window.alert("Lo spettacolo e inserito in calendario. Elimina prima le date collegate.");
      return;
    }

    if (!window.confirm("Eliminare questo spettacolo?")) {
      return;
    }

    state.shows = state.shows.filter(function (show) {
      return show.id !== showId;
    });
    await state.storage.delete("shows", showId);
    resetShowForm();
    setShowFormVisible(false);
    renderAll();
  }

  async function handleResourceSubmit(event) {
    event.preventDefault();

    var id = document.getElementById("resourceId").value || uid("res");
    var existing = state.resources.filter(function (item) { return item.id === id; })[0] || null;
    var type = el.resourceType.value;
    var category = el.resourceCategory.value;
    var resource = {
      id: id,
      type: type,
      category: category,
      name: "",
      notes: ""
    };

    if (type === "person") {
      var firstName = document.getElementById("resourceFirstName").value.trim();
      var lastName = document.getElementById("resourceLastName").value.trim();
      var phone = document.getElementById("resourcePhone").value.trim();
      var email = document.getElementById("resourceEmail").value.trim();
      resource.firstName = firstName;
      resource.lastName = lastName;
      resource.phone = phone;
      resource.email = email;
      resource.name = (firstName + " " + lastName).trim();
    } else {
      var brand = document.getElementById("resourceBrand").value.trim();
      var model = document.getElementById("resourceModel").value.trim();
      var quantity = Number(document.getElementById("resourceQuantity").value) || 0;
      resource.brand = brand;
      resource.model = model;
      resource.quantity = quantity;
      resource.name = (brand + " " + model).trim();
    }

    // Se il nome non è stato fornito, usiamo un fallback descrittivo ma permettiamo il salvataggio.
    if (!resource.name) {
      if (resource.type === "person") {
        resource.name = (resource.firstName || resource.lastName) ? (resource.firstName + " " + resource.lastName).trim() : "Persona";
      } else if (resource.type === "material") {
        resource.name = (resource.brand || resource.model) ? (resource.brand + " " + resource.model).trim() : "Materiale";
      } else {
        resource.name = "Risorsa";
      }
    }

    // Quantità minima sensata per materiali
    if (resource.type === "material" && (!resource.quantity || resource.quantity < 1)) {
      resource.quantity = 1;
    }

    resource.attachments = [];

    state.resources = state.resources.filter(function (item) {
      return item.id !== resource.id;
    });
    state.resources.push(resource);
    sortData();
    await state.storage.put("resources", resource);
    resetResourceForm();
    setResourceFormVisible(false);
    renderAll();
  }

  async function handleRoomSubmit(event) {
    event.preventDefault();

    var id = document.getElementById("roomId").value || uid("room");
    var room = {
      id: id,
      name: document.getElementById("roomName").value.trim(),
      capacity: Number(document.getElementById("roomCapacity").value) || 0
    };

    if (!room.name) {
      return;
    }

    state.rooms = state.rooms.filter(function (item) {
      return item.id !== room.id;
    });
    state.rooms.push(room);
    sortData();
    await state.storage.put("rooms", room);
    resetRoomForm();
    setRoomFormVisible(false);
    renderAll();
  }

  function handleResourceListClick(event) {
    var scheduleButton = event.target.closest("[data-view-resource-schedule]");
    var unavailabilityButton = event.target.closest("[data-resource-unavailability]");
    var editButton = event.target.closest("[data-edit-resource]");
    var deleteButton = event.target.closest("[data-delete-resource]");

    if (scheduleButton) {
      openResourceSchedule(scheduleButton.getAttribute("data-view-resource-schedule"));
    } else if (unavailabilityButton) {
      openUnavailabilityModal("resource", unavailabilityButton.getAttribute("data-resource-unavailability"));
    } else if (editButton) {
      editResource(editButton.getAttribute("data-edit-resource"));
    } else if (deleteButton) {
      deleteResource(deleteButton.getAttribute("data-delete-resource"));
    }
    else {
      var row = event.target.closest("[data-resource-id]");
      if (row) {
        openResourceSchedule(row.getAttribute("data-resource-id"));
      }
    }
  }

  function openResourceSchedule(resourceId) {
    var resource = findResource(resourceId);
    if (!resource) {
      return;
    }

    var engagements = resourceEngagements(resourceId);
    var nextEngagement = engagements.filter(function (event) {
      return new Date(event.start).getTime() + event.duration * 60000 >= Date.now();
    })[0] || null;

    var html =
      '<div class="detail-header">' +
      '<p class="eyebrow">Impegni risorsa</p>' +
      '<h3 id="resourceScheduleTitle">' + escapeHtml(resource.name) + '</h3>' +
      '<div class="detail-meta">' +
      '<span class="tag">' + escapeHtml(groupLabel(resource.type)) + '</span>' +
      '<span class="tag">' + escapeHtml(categoryLabel(resource.category)) + '</span>' +
      (resource.phone ? '<span class="tag">' + escapeHtml(resource.phone) + '</span>' : '') +
      (resource.email ? '<span class="tag">' + escapeHtml(resource.email) + '</span>' : '') +
      '<span class="tag">' + engagements.length + ' spettacoli</span>' +
      (nextEngagement ? '<span class="tag">Prossimo: ' + escapeHtml(formatDateTime(new Date(nextEngagement.start))) + '</span>' : '') +
      '</div>' +
      '</div>' +
      '<div class="detail-section">' +
      '<h4>Spettacoli collegati</h4>' +
      (engagements.length ? '<div class="engagement-list">' + engagements.map(renderEngagementRow).join("") + '</div>' : '<p>Questa risorsa non e ancora assegnata ad alcuno spettacolo.</p>') +
      '</div>' +
      '<div class="detail-actions">' +
      '<button class="button button-muted" type="button" data-close-modal>Chiudi</button>' +
      '</div>';

    el.resourceScheduleBody.innerHTML = html;

    showModal(el.resourceScheduleModal);
  }

  function renderEngagementRow(event) {
    return '<button type="button" class="engagement-row" data-event-id="' + event.id + '" style="--event-color:' + eventColor(event) + '">' +
      '<span><strong>' + escapeHtml(formatDateTime(new Date(event.start))) + '</strong><span>' + escapeHtml(formatTimeRange(event)) + ' / ' + event.duration + ' min</span></span>' +
      '<span><strong>' + escapeHtml(eventTitle(event)) + '</strong><span>' + escapeHtml(eventLocationLabel(event)) + '</span></span>' +
      '<span class="tag">' + escapeHtml(eventStatusLabel(event)) + '</span>' +
      '</button>';
  }

  function resourceEngagements(resourceId) {
    return state.events.filter(function (event) {
      return eventResourceIds(event).indexOf(resourceId) !== -1;
    }).sort(function (a, b) {
      return new Date(a.start).getTime() - new Date(b.start).getTime();
    });
  }

  function openUnavailabilityModal(targetType, targetId) {
    var targetName = unavailabilityTargetName(targetType, targetId);
    if (!targetName) {
      return;
    }

    document.getElementById("unavailabilityTargetType").value = targetType;
    document.getElementById("unavailabilityTargetId").value = targetId;
    document.getElementById("unavailabilityTitle").textContent = "Non disponibile: " + targetName;
    resetUnavailabilityForm();
    renderUnavailabilityList();
    showModal(el.unavailabilityModal);
  }

  function resetUnavailabilityForm() {
    var targetType = document.getElementById("unavailabilityTargetType").value;
    var targetId = document.getElementById("unavailabilityTargetId").value;
    var start = nextQuarterHour(new Date());
    var end = new Date(start.getTime() + 60 * 60000);

    document.getElementById("unavailabilityId").value = "";
    document.getElementById("unavailabilityTargetType").value = targetType;
    document.getElementById("unavailabilityTargetId").value = targetId;
    document.getElementById("unavailabilityStartDate").value = dateKey(start);
    document.getElementById("unavailabilityStartTime").value = timeInputValue(start);
    document.getElementById("unavailabilityEndDate").value = dateKey(end);
    document.getElementById("unavailabilityEndTime").value = timeInputValue(end);
    document.getElementById("unavailabilityReason").value = "";
    el.unavailabilityError.textContent = "";
  }

  async function handleUnavailabilitySubmit(event) {
    event.preventDefault();
    el.unavailabilityError.textContent = "";

    var targetType = document.getElementById("unavailabilityTargetType").value;
    var targetId = document.getElementById("unavailabilityTargetId").value;
    var start = inputDateTime(document.getElementById("unavailabilityStartDate").value, document.getElementById("unavailabilityStartTime").value);
    var end = inputDateTime(document.getElementById("unavailabilityEndDate").value, document.getElementById("unavailabilityEndTime").value);
    var period = {
      id: document.getElementById("unavailabilityId").value || uid("unavailable"),
      targetType: targetType,
      targetId: targetId,
      start: start.toISOString(),
      end: end.toISOString(),
      reason: document.getElementById("unavailabilityReason").value.trim()
    };

    if (!targetType || !targetId || isNaN(start.getTime()) || isNaN(end.getTime()) || end <= start) {
      el.unavailabilityError.textContent = "Inserisci data e ora di inizio e fine valide.";
      return;
    }

    var overlap = targetUnavailability(targetType, targetId).filter(function (item) {
      return item.id !== period.id && periodsOverlap(period, item);
    })[0];

    if (overlap) {
      el.unavailabilityError.textContent = "Esiste gia un periodo di indisponibilita sovrapposto.";
      return;
    }

    state.unavailability = state.unavailability.filter(function (item) {
      return item.id !== period.id;
    });
    state.unavailability.push(period);
    sortUnavailability();
    await state.storage.put("unavailability", period);
    resetUnavailabilityForm();
    renderUnavailabilityList();
    renderAll();
  }

  function renderUnavailabilityList() {
    var targetType = document.getElementById("unavailabilityTargetType").value;
    var targetId = document.getElementById("unavailabilityTargetId").value;
    var periods = targetUnavailability(targetType, targetId);

    el.unavailabilityList.innerHTML = periods.length ? periods.map(renderUnavailabilityRow).join("") : '<div class="empty-state">Nessun periodo registrato</div>';
  }

  function renderUnavailabilityRow(period) {
    return '<div class="unavailability-row">' +
      '<div class="row-title"><strong>' + escapeHtml(formatPeriodRange(period)) + '</strong><span>' + escapeHtml(period.reason || "Motivo non indicato") + '</span></div>' +
      '<span class="tag tag-warning">' + escapeHtml(periodStatusLabel(period)) + '</span>' +
      '<div class="row-actions">' +
      '<button class="button button-muted button-icon" type="button" data-edit-unavailability="' + period.id + '" aria-label="Modifica" title="Modifica">' +
        '<svg class="edit-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
          '<path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zm17.71-10.04c.39-.39.39-1.02 0-1.41l-2.51-2.51a.9959.9959 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 2-1.66z"></path>' +
        '</svg>' +
      '</button>' +      
      '<button class="button button-danger button-icon" type="button" data-delete-unavailability="' + period.id + '" aria-label="Elimina" title="Elimina">' +
        '<svg class="trash-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
          '<path d="M9 3h6l1 2h5v2H3V5h5l1-2zm1 6h2v9h-2V9zm4 0h2v9h-2V9zM6 9h12l-1 12H7L6 9z"></path>' +
        '</svg>' +
      '</button>' +      
      '</div>' +
      '</div>';
  }

  async function handleUnavailabilityListClick(event) {
    var editButton = event.target.closest("[data-edit-unavailability]");
    var deleteButton = event.target.closest("[data-delete-unavailability]");

    if (editButton) {
      editUnavailability(editButton.getAttribute("data-edit-unavailability"));
    } else if (deleteButton) {
      await deleteUnavailability(deleteButton.getAttribute("data-delete-unavailability"));
    }
  }

  function editUnavailability(periodId) {
    var period = findUnavailability(periodId);
    if (!period) {
      return;
    }

    var start = new Date(period.start);
    var end = new Date(period.end);
    document.getElementById("unavailabilityId").value = period.id;
    document.getElementById("unavailabilityStartDate").value = dateKey(start);
    document.getElementById("unavailabilityStartTime").value = timeInputValue(start);
    document.getElementById("unavailabilityEndDate").value = dateKey(end);
    document.getElementById("unavailabilityEndTime").value = timeInputValue(end);
    document.getElementById("unavailabilityReason").value = period.reason || "";
    el.unavailabilityError.textContent = "";
  }

  async function deleteUnavailability(periodId) {
    if (!window.confirm("Eliminare questo periodo di non disponibilità?")) {
      return;
    }

    state.unavailability = state.unavailability.filter(function (period) {
      return period.id !== periodId;
    });
    await state.storage.delete("unavailability", periodId);
    renderUnavailabilityList();
    renderAll();
  }

  function editResource(resourceId) {
    var resource = findResource(resourceId);
    if (!resource) {
      return;
    }

    setResourceFormVisible(true);
    document.getElementById("resourceId").value = resource.id;
    el.resourceType.value = resource.type;
    updateCategoryOptions();
    el.resourceCategory.value = resource.category;

    if (resource.type === "person") {
      document.getElementById("resourceFirstName").value = resource.firstName || "";
      document.getElementById("resourceLastName").value = resource.lastName || "";
      document.getElementById("resourcePhone").value = resource.phone || "";
      document.getElementById("resourceEmail").value = resource.email || "";
    } else {
      document.getElementById("resourceBrand").value = resource.brand || "";
      document.getElementById("resourceModel").value = resource.model || "";
      document.getElementById("resourceQuantity").value = resource.quantity || "";
    }

    updateResourceDetailFields();
    document.getElementById(resource.type === "person" ? "resourceFirstName" : "resourceBrand").focus();
  }

  async function deleteResource(resourceId) {
    if (!window.confirm("Eliminare questa risorsa? Sara rimossa dagli spettacoli esistenti.")) {
      return;
    }

    state.resources = state.resources.filter(function (resource) {
      return resource.id !== resourceId;
    });
    var periods = targetUnavailability("resource", resourceId);
    state.unavailability = state.unavailability.filter(function (period) {
      return !(period.targetType === "resource" && period.targetId === resourceId);
    });

    var affected = state.events.filter(function (event) {
      return event.resourceIds.indexOf(resourceId) !== -1;
    });
    affected.forEach(function (event) {
      event.resourceIds = event.resourceIds.filter(function (id) {
        return id !== resourceId;
      });
    });
    var affectedShows = state.shows.filter(function (show) {
      return show.resourceIds.indexOf(resourceId) !== -1;
    });
    affectedShows.forEach(function (show) {
      show.resourceIds = show.resourceIds.filter(function (id) {
        return id !== resourceId;
      });
    });

    await state.storage.delete("resources", resourceId);
    await Promise.all(periods.map(function (period) {
      return state.storage.delete("unavailability", period.id);
    }));
    await Promise.all(affected.map(function (event) {
      return state.storage.put("events", event);
    }));
    await Promise.all(affectedShows.map(function (show) {
      return state.storage.put("shows", show);
    }));

    resetResourceForm();
    setResourceFormVisible(false);
    renderAll();
  }

  function handleRoomListClick(event) {
    var scheduleButton = event.target.closest("[data-view-room-schedule]");
    var unavailabilityButton = event.target.closest("[data-room-unavailability]");
    var editButton = event.target.closest("[data-edit-room]");
    var deleteButton = event.target.closest("[data-delete-room]");

    if (scheduleButton) {
      openRoomSchedule(scheduleButton.getAttribute("data-view-room-schedule"));
    } else if (unavailabilityButton) {
      openUnavailabilityModal("room", unavailabilityButton.getAttribute("data-room-unavailability"));
    } else if (editButton) {
      editRoom(editButton.getAttribute("data-edit-room"));
    } else if (deleteButton) {
      deleteRoom(deleteButton.getAttribute("data-delete-room"));
    }
  }

  function openRoomSchedule(roomId) {
    var room = findRoom(roomId);
    if (!room) {
      return;
    }

    var engagements = roomEngagements(roomId);
    var nextEngagement = engagements.filter(function (event) {
      return eventEndDate(event).getTime() >= Date.now();
    })[0] || null;

    el.resourceScheduleBody.innerHTML =
      '<div class="detail-header">' +
      '<p class="eyebrow">Impegni sala</p>' +
      '<h3 id="resourceScheduleTitle">' + escapeHtml(room.name) + '</h3>' +
      '<div class="detail-meta">' +
      '<span class="tag">' + escapeHtml(room.capacity ? room.capacity + " posti" : "Capienza non indicata") + '</span>' +
      '<span class="tag">' + engagements.length + ' spettacoli</span>' +
      (nextEngagement ? '<span class="tag">Prossimo: ' + escapeHtml(formatDateTime(new Date(nextEngagement.start))) + '</span>' : '') +
      '</div>' +
      '</div>' +
      '<div class="detail-section">' +
      '<h4>Spettacoli ospitati</h4>' +
      (engagements.length ? '<div class="engagement-list">' + engagements.map(renderRoomEngagementRow).join("") + '</div>' : '<p>Questa sala non ospita ancora alcuno spettacolo.</p>') +
      '</div>' +
      '<div class="detail-actions">' +
      '<button class="button button-muted" type="button" data-close-modal>Chiudi</button>' +
      '</div>';

    showModal(el.resourceScheduleModal);
  }

  function renderRoomEngagementRow(event) {
    return '<button type="button" class="engagement-row" data-event-id="' + event.id + '" style="--event-color:' + eventColor(event) + '">' +
      '<span><strong>' + escapeHtml(formatDateTime(new Date(event.start))) + '</strong><span>' + escapeHtml(formatTimeRange(event)) + ' / ' + event.duration + ' min</span></span>' +
      '<span><strong>' + escapeHtml(eventTitle(event)) + '</strong><span>' + eventResourceIds(event).length + ' risorse assegnate</span></span>' +
      '<span class="tag">' + escapeHtml(eventStatusLabel(event)) + '</span>' +
      '</button>';
  }

  function roomEngagements(roomId) {
    return state.events.filter(function (event) {
      return event.roomId === roomId;
    }).sort(function (a, b) {
      return new Date(a.start).getTime() - new Date(b.start).getTime();
    });
  }

  function editRoom(roomId) {
    var room = findRoom(roomId);
    if (!room) {
      return;
    }

    setRoomFormVisible(true);
    document.getElementById("roomId").value = room.id;
    document.getElementById("roomName").value = room.name;
    document.getElementById("roomCapacity").value = room.capacity || "";
    document.getElementById("roomName").focus();
  }

  async function deleteRoom(roomId) {
    var used = state.events.some(function (event) {
      return event.roomId === roomId;
    });

    if (used) {
      window.alert("La sala e usata in uno o piu spettacoli. Modifica prima gli spettacoli collegati.");
      return;
    }

    if (!window.confirm("Eliminare questa sala?")) {
      return;
    }

    state.rooms = state.rooms.filter(function (room) {
      return room.id !== roomId;
    });
    var periods = targetUnavailability("room", roomId);
    state.unavailability = state.unavailability.filter(function (period) {
      return !(period.targetType === "room" && period.targetId === roomId);
    });
    await state.storage.delete("rooms", roomId);
    await Promise.all(periods.map(function (period) {
      return state.storage.delete("unavailability", period.id);
    }));
    resetRoomForm();
    setRoomFormVisible(false);
    renderAll();
  }

  function resetResourceForm() {
    el.resourceForm.reset();
    document.getElementById("resourceId").value = "";
    document.getElementById("resourceFirstName").value = "";
    document.getElementById("resourceLastName").value = "";
    document.getElementById("resourcePhone").value = "";
    document.getElementById("resourceEmail").value = "";
    document.getElementById("resourceBrand").value = "";
    document.getElementById("resourceModel").value = "";
    document.getElementById("resourceQuantity").value = "";
    updateCategoryOptions();
  }

  function resetShowForm() {
    state.showDraft = {
      periods: [],
      resourceAssignments: [],
      expenses: [],
      removedAttachmentTypes: [],
      newAttachmentPreviews: {}
    };
    el.showForm.reset();
    cancelShowExpenseEditing(false);
    document.getElementById("showId").value = "";
    el.showResourceGrid.innerHTML = '<div class="empty-state">Nessuna risorsa assegnata</div>';
    el.showExpenseList.innerHTML = '<div class="empty-state">Nessuna spesa aggiunta</div>';
    el.showExpenseTotal.textContent = "€ 0,00";
    renderShowAttachmentEditor();
    updateShowResourceCategoryOptions();
    updateShowResourceControls();
  }

  function openNewShowForm() {
    resetShowForm();
    updateShowResourceCategoryOptions();
    updateShowResourceControls();
    setShowFormVisible(true);
    document.getElementById("showName").focus();
  }

  function setShowFormVisible(visible) {
    el.showForm.classList.toggle("hidden", !visible);
    el.addShowButton.setAttribute("aria-expanded", visible ? "true" : "false");
  }

  function renderShowResourceGrid(assignments) {
    var rows = Array.isArray(assignments) ? assignments : [];
    if (!rows.length) {
      el.showResourceGrid.innerHTML = '<div class="empty-state">Nessuna risorsa assegnata</div>';
      return;
    }

    el.showResourceGrid.innerHTML = rows.map(function (assignment) {
      var resource = findResource(assignment.resourceId);
      var label = resource ? resource.name : assignment.resourceId;
      var subtitle = resource ? groupLabel(resource.type) + ' / ' + categoryLabel(resource.category) : 'Risorsa non trovata';
      if (resource && resource.type === "material") {
        subtitle += ' / q.ta ' + (assignment.quantity || 1);
      }

      return '<div class="resource-row">' +
        '<div class="row-title"><strong>' + escapeHtml(label) + '</strong><span>' + escapeHtml(subtitle) + '</span></div>' +
        '<div class="row-actions">' +
          '<button class="button button-danger button-icon" type="button" data-remove-show-resource="' + assignment.resourceId + '" aria-label="Rimuovi risorsa" title="Rimuovi risorsa">' +
            '<svg class="trash-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
              '<path d="M9 3h6l1 2h5v2H3V5h5l1-2zm1 6h2v9h-2V9zm4 0h2v9h-2V9zM6 9h12l-1 12H7L6 9z"></path>' +
            '</svg>' +
          '</button>' +
        '</div>' +
      '</div>';
    }).join("");
  }

  function populateShowRoomOptions() {
    if (!el.eventRoom) {
      return;
    }
    el.eventRoom.innerHTML = state.rooms.map(function (room) {
      return '<option value="' + room.id + '">' + escapeHtml(room.name) + '</option>';
    }).join("");
  }

  function updateShowResourceCategoryOptions() {
    var type = el.showResourceType.value || "person";
    var group = RESOURCE_GROUPS.filter(function (item) {
      return item.type === type;
    })[0] || RESOURCE_GROUPS[0];

    el.showResourceCategory.innerHTML = group.categories.map(function (category) {
      return '<option value="' + category.id + '">' + escapeHtml(category.label) + '</option>';
    }).join("");
    updateShowResourceSelectOptions();
  }

  function updateShowResourceSelectOptions() {
    var type = el.showResourceType.value || "person";
    var category = el.showResourceCategory.value || "";
    var options = state.resources.filter(function (resource) {
      return resource.type === type && (!category || resource.category === category);
    }).map(function (resource) {
      return '<option value="' + resource.id + '">' + escapeHtml(resource.name) + '</option>';
    });

    el.showResourceSelect.innerHTML = options.length ? options.join("") : '<option value="">Nessuna risorsa disponibile</option>';
    updateShowResourceControls();
  }

  function updateShowResourceControls() {
    var material = el.showResourceType.value === "material";
    document.querySelectorAll(".resource-quantity-field").forEach(function (field) {
      field.classList.toggle("hidden", !material);
    });
    el.showResourceQuantity.required = material;
  }

  function addShowResourceAssignment() {
    var resourceId = el.showResourceSelect.value;
    if (!resourceId) {
      return;
    }

    var resource = findResource(resourceId);
    if (!resource) {
      return;
    }

    var quantity = 1;
    if (resource.type === "material") {
      quantity = Number(el.showResourceQuantity.value) || 1;
      if (quantity < 1) {
        return;
      }
    }

    state.showDraft.resourceAssignments = state.showDraft.resourceAssignments.filter(function (item) {
      return item.resourceId !== resourceId;
    });
    state.showDraft.resourceAssignments.push({
      resourceId: resourceId,
      quantity: quantity
    });
    renderShowResourceGrid(state.showDraft.resourceAssignments);
  }

  function removeShowResourceAssignment(resourceId) {
    state.showDraft.resourceAssignments = state.showDraft.resourceAssignments.filter(function (item) {
      return item.resourceId !== resourceId;
    });
    renderShowResourceGrid(state.showDraft.resourceAssignments);
  }

  function addShowExpenseEntry() {
    var department = el.showExpenseDepartment.value.trim();
    var amount = Number(el.showExpenseAmount.value) || 0;
    var paymentType = el.showExpensePaymentType.value;
    var store = el.showExpenseStore ? el.showExpenseStore.value.trim() : "";
    var detail = el.showExpenseDetail.value.trim();
    if (!department || amount <= 0) {
      return;
    }

    var expenseId = state.showExpenseEditingId || uid("expense");
    var selectedNoteNumber = el.showExpenseNoteNumber ? Number(el.showExpenseNoteNumber.value) : 1;
    var noteNumber = (selectedNoteNumber === 2 ? 2 : 1);
    var updatedExpense = {
      id: expenseId,
      department: department,
      amount: amount,
      paymentType: paymentType,
      purchaseDate: el.showExpensePurchaseDate.value || "",
      store: store,
      detail: detail,
      noteNumber: noteNumber
    };

    if (state.showExpenseEditingId) {
      state.showDraft.expenses = state.showDraft.expenses.map(function (expense) {
        return expense.id === state.showExpenseEditingId ? updatedExpense : expense;
      });
    } else {
      state.showDraft.expenses.push(updatedExpense);
    }

    cancelShowExpenseEditing(true);
    renderShowExpenses(state.showDraft.expenses);
  }

  function renderShowExpenses(expenses) {
    if (!expenses.length) {
      el.showExpenseList.innerHTML = '<div class="empty-state">Nessuna spesa aggiunta</div>';
      el.showExpenseTotal.textContent = "€ 0,00";
      return;
    }

    el.showExpenseList.innerHTML = expenses.map(function (expense) {
      var noteNumber = (Number(expense.noteNumber) || 1) === 2 ? 2 : 1;
      var note1Class = noteNumber === 1 ? "button-primary" : "button-muted";
      var note2Class = noteNumber === 2 ? "button-primary" : "button-muted";
      return '<div class="resource-row">' +
        '<div class="row-title"><strong>' + escapeHtml(expense.department) + '</strong><span>' + escapeHtml(formatEuro(expense.amount)) + ' / ' + escapeHtml(expense.paymentType) + '</span></div>' +
        '<div class="row-meta">Nota spesa: ' + escapeHtml(String(noteNumber)) + '</div>' +
        (expense.purchaseDate ? '<div class="row-meta">Data acquisto: ' + escapeHtml(formatDateInputValue(expense.purchaseDate)) + '</div>' : '') +
        (expense.store ? '<div class="row-meta">Negozio: ' + escapeHtml(expense.store) + '</div>' : '') +
        (expense.detail ? '<div class="row-meta">' + escapeHtml(expense.detail) + '</div>' : '') +
        '<div class="row-actions">' +
          '<button class="button ' + note1Class + '" type="button" data-set-show-expense-note="' + expense.id + '" data-note-value="1"' + (noteNumber === 1 ? ' disabled' : '') + '>Nota 1</button>' +
          '<button class="button ' + note2Class + '" type="button" data-set-show-expense-note="' + expense.id + '" data-note-value="2"' + (noteNumber === 2 ? ' disabled' : '') + '>Nota 2</button>' +
          '<button class="button button-muted" type="button" data-duplicate-show-expense="' + expense.id + '">Duplica</button>' +
          '<button class="button button-muted button-icon" type="button" data-edit-show-expense="' + expense.id + '" aria-label="Modifica spesa" title="Modifica spesa">' +
            '<svg class="edit-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
              '<path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zm17.71-10.04c.39-.39.39-1.02 0-1.41l-2.51-2.51a.9959.9959 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 2-1.66z"></path>' +
            '</svg>' +
          '</button>' +
          '<button class="button button-danger button-icon" type="button" data-remove-show-expense="' + expense.id + '" aria-label="Rimuovi spesa" title="Rimuovi spesa">' +
            '<svg class="trash-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
              '<path d="M9 3h6l1 2h5v2H3V5h5l1-2zm1 6h2v9h-2V9zm4 0h2v9h-2V9zM6 9h12l-1 12H7L6 9z"></path>' +
            '</svg>' +
          '</button>' +
        '</div>' +
      '</div>';
    }).join("");
    el.showExpenseTotal.textContent = formatEuro(calculateShowExpenseTotal({ expenses: expenses }));
  }

  function duplicateShowExpenseEntry(expenseId) {
    var source = state.showDraft.expenses.find(function (expense) {
      return expense.id === expenseId;
    });
    if (!source) {
      return;
    }

    var duplicatedExpense = Object.assign({}, source, {
      id: uid("expense")
    });

    state.showDraft.expenses.push(duplicatedExpense);
    renderShowExpenses(state.showDraft.expenses);
  }

  function moveShowExpenseNote(expenseId, noteNumber) {
    var nextNote = noteNumber === 2 ? 2 : 1;
    var changed = false;
    state.showDraft.expenses = state.showDraft.expenses.map(function (expense) {
      if (expense.id !== expenseId) {
        return expense;
      }
      changed = true;
      return Object.assign({}, expense, { noteNumber: nextNote });
    });

    if (!changed) {
      return;
    }

    if (state.showExpenseEditingId === expenseId && el.showExpenseNoteNumber) {
      el.showExpenseNoteNumber.value = String(nextNote);
    }

    renderShowExpenses(state.showDraft.expenses);
  }

  function removeShowExpenseEntry(expenseId) {
    state.showDraft.expenses = state.showDraft.expenses.filter(function (expense) {
      return expense.id !== expenseId;
    });
    if (state.showExpenseEditingId === expenseId) {
      cancelShowExpenseEditing(true);
    }
    renderShowExpenses(state.showDraft.expenses);
  }

  function cancelShowExpenseEditing(clearFields) {
    state.showExpenseEditingId = "";
    if (el.addShowExpenseButton) {
      el.addShowExpenseButton.textContent = "Aggiungi spesa";
    }
    if (el.cancelShowExpenseEditButton) {
      el.cancelShowExpenseEditButton.classList.add("hidden");
    }

    if (!clearFields) {
      return;
    }

    el.showExpenseDepartment.value = "";
    el.showExpenseAmount.value = "";
    el.showExpensePaymentType.value = "contanti";
    if (el.showExpenseNoteNumber) {
      el.showExpenseNoteNumber.value = "1";
    }
    el.showExpensePurchaseDate.value = "";
    if (el.showExpenseStore) {
      el.showExpenseStore.value = "";
    }
    el.showExpenseDetail.value = "";
  }

  function startEditShowExpense(expenseId) {
    var expense = state.showDraft.expenses.find(function (item) {
      return item.id === expenseId;
    });
    if (!expense) {
      return;
    }

    state.showExpenseEditingId = expenseId;
    el.showExpenseDepartment.value = expense.department || "";
    el.showExpenseAmount.value = Number(expense.amount || 0) || "";
    el.showExpensePaymentType.value = expense.paymentType || "contanti";
    if (el.showExpenseNoteNumber) {
      el.showExpenseNoteNumber.value = String((Number(expense.noteNumber) || 1) === 2 ? 2 : 1);
    }
    el.showExpensePurchaseDate.value = expense.purchaseDate || "";
    if (el.showExpenseStore) {
      el.showExpenseStore.value = expense.store || "";
    }
    el.showExpenseDetail.value = expense.detail || "";
    if (el.addShowExpenseButton) {
      el.addShowExpenseButton.textContent = "Aggiorna spesa";
    }
    if (el.cancelShowExpenseEditButton) {
      el.cancelShowExpenseEditButton.classList.remove("hidden");
    }
    el.showExpenseDepartment.focus();
  }

  function calculateShowExpenseTotal(show) {
    var expenses = Array.isArray(show.expenses) ? show.expenses : [];
    return expenses.reduce(function (total, expense) {
      return total + (Number(expense.amount) || 0);
    }, 0);
  }

  function openNewResourceForm() {
    resetResourceForm();
    setResourceFormVisible(true);
    var target = el.resourceType.value === "material" ? document.getElementById("resourceBrand") : document.getElementById("resourceFirstName");
    if (target) {
      target.focus();
    }
  }

  function setResourceFormVisible(visible) {
    el.resourceForm.classList.toggle("hidden", !visible);
    el.resetResourceForm.classList.toggle("hidden", visible);
    el.resetResourceForm.setAttribute("aria-expanded", visible ? "true" : "false");
  }

  function resetRoomForm() {
    el.roomForm.reset();
    document.getElementById("roomId").value = "";
  }

  function openNewRoomForm() {
    resetRoomForm();
    setRoomFormVisible(true);
    document.getElementById("roomName").focus();
  }

  function setRoomFormVisible(visible) {
    el.roomForm.classList.toggle("hidden", !visible);
    el.resetRoomForm.setAttribute("aria-expanded", visible ? "true" : "false");
  }

  function populateResourceFilterOptions() {
    el.resourceFilterType.innerHTML = '<option value="">Tutti i tipi</option>' + RESOURCE_GROUPS.map(function (group) {
      return '<option value="' + group.type + '">' + escapeHtml(group.label) + '</option>';
    }).join("");

    el.resourceFilterCategory.innerHTML = '<option value="">Tutte le categorie</option>' + RESOURCE_CATEGORIES.map(function (category) {
      return '<option value="' + category.id + '">' + escapeHtml(category.label) + '</option>';
    }).join("");
  }

  function updateCategoryOptions() {
    var type = el.resourceType.value || "person";
    var group = RESOURCE_GROUPS.filter(function (item) {
      return item.type === type;
    })[0] || RESOURCE_GROUPS[0];

    el.resourceCategory.innerHTML = group.categories.map(function (category) {
      return '<option value="' + category.id + '">' + escapeHtml(category.label) + '</option>';
    }).join("");
    updateResourceDetailFields();
  }

  function updateResourceDetailFields() {
    var type = el.resourceType.value || "person";
    document.querySelectorAll("[data-resource-type]").forEach(function (group) {
      group.classList.toggle("hidden", group.getAttribute("data-resource-type") !== type);
    });
  }

  function updateEventFormFields() {
    var type = el.eventType.value;
    var appointment = type === "appointment";
    var tourne = type === "tourne";
    var tourneKind = el.eventTourneKind ? el.eventTourneKind.value : "allestimento";
    var fixedShow = el.eventForm.dataset.fixedShow === "true";

    // Considera anche i tipi impostati nelle singole righe di data: se almeno una è 'tourne', mostra i campi tourne
    var anyDateRows = Array.prototype.slice.call(el.eventDateList.querySelectorAll('[data-event-type]'));
    var anyRowTourne = anyDateRows.some(function (sel) { return sel.value === 'tourne'; });
    var anyRowAppointment = anyDateRows.some(function (sel) { return sel.value === 'appointment'; });
    var appointmentMode = appointment || anyRowAppointment;

    var showMode = type === "show" || type === "prova" || type === "replica" || type === "allestimento" || (tourne && tourneKind === "show") || anyRowTourne && tourneKind === "show";

    document.querySelectorAll(".event-show-field").forEach(function (field) {
      field.classList.toggle("hidden", fixedShow || !showMode);
    });

    // mostra i campi tournè se il tipo principale è tournè oppure se almeno una riga è tournè
    var showTourneFields = tourne || anyRowTourne;
    document.querySelectorAll(".event-tourne-fields").forEach(function (group) {
      group.classList.toggle("hidden", !showTourneFields);
    });

    // Mostra il titolo libero per gli appuntamenti.
    document.querySelectorAll(".event-title-field").forEach(function (field) {
      field.classList.toggle("hidden", !appointmentMode);
    });

    // Disabilita/nasconde il campo Sala per appuntamenti e tournè.
    var showRoomField = !appointmentMode && !showTourneFields;
    document.querySelectorAll(".event-room-field").forEach(function (field) {
      field.classList.toggle("hidden", !showRoomField);
    });

    var roomSelect = document.getElementById("eventRoom");
    if (roomSelect) {
      roomSelect.disabled = !showRoomField;
      roomSelect.setAttribute('aria-disabled', showRoomField ? 'false' : 'true');
    }

    // I campi restano opzionali: il titolo è usato solo quando necessario.
    el.eventShow.required = false;
    el.eventTitle.required = false;

    if (appointment) {
      el.eventTitle.focus();
    } else if (showTourneFields) {
      if (el.eventTourneKind) {
        el.eventTourneKind.focus();
      } else {
        el.eventType.focus();
      }
    } else if (showMode && !fixedShow) {
      el.eventShow.focus();
    } else {
      el.eventType.focus();
    }
  }

  function printCurrentSection() {
    if (state.section === 'expenses' && el.expenseReportNoteNumber) {
      var currentNumber = Number(el.expenseReportNoteNumber.value) || state.expenseReportNoteNumber || 1;
      if (el.expenseReportNoteDisplay) {
        el.expenseReportNoteDisplay.textContent = currentNumber;
      }
      state.expenseReportNoteNumber = currentNumber + 1;
      el.expenseReportNoteNumber.value = state.expenseReportNoteNumber;
    }
    window.print();
  }

  function printExpenseReport() {
    if (!state.expenseReportShowId) {
      alert("Seleziona uno spettacolo da stampare.");
      return;
    }

    var show = findShow(state.expenseReportShowId);
    if (!show) {
      alert("Lo spettacolo selezionato non è disponibile.");
      return;
    }

    var noteNumber = currentExpenseNoteNumber();
    var expenses = getExpensesForNote(show, noteNumber);
    if (!expenses.length) {
      alert("Nessuna spesa registrata per la nota n. " + noteNumber + ".");
      return;
    }
    var deliveredToAdmin = show.expenseDeliveredToAdmin === "yes";
    var deliveredDateText = formatDateInputValue(show.expenseDeliveredToAdminDate);

    // --- Costruzione HTML (tutto sincrono, prima di aprire la finestra) ---
    var totalsByDepartment = {};
    var totalsByPaymentType = {
      contanti: 0,
      bancomat: 0
    };
    expenses.forEach(function (expense) {
      var dept = expense.department || "Altro";
      totalsByDepartment[dept] = (totalsByDepartment[dept] || 0) + Number(expense.amount || 0);
      var paymentType = String(expense.paymentType || "").toLowerCase();
      if (paymentType === "bancomat") {
        totalsByPaymentType.bancomat += Number(expense.amount || 0);
      } else {
        totalsByPaymentType.contanti += Number(expense.amount || 0);
      }
    });

    var totalText = formatEuro(calculateShowExpenseTotal({ expenses: expenses }));

    var expenseRows = expenses.map(function (expense) {
      return '<tr>' +
        '<td>' + escapeHtml(expense.department || "Altro") + '</td>' +
        '<td>' + escapeHtml(expense.detail || "") + '</td>' +
        '<td>' + escapeHtml(expense.store || "") + '</td>' +
        '<td class="date-col">' + escapeHtml(formatDateInputCompactValue(expense.purchaseDate)) + '</td>' +
        '<td>' + escapeHtml(expense.paymentType || "") + '</td>' +
        '<td class="num">' + escapeHtml(formatEuro(expense.amount || 0)) + '</td>' +
      '</tr>';
    }).join("");

    var summaryRows = Object.keys(totalsByDepartment).sort(function (a, b) {
      return a.localeCompare(b, "it");
    }).map(function (dept) {
      return '<li>' + escapeHtml(dept) + ': <strong>' + escapeHtml(formatEuro(totalsByDepartment[dept])) + '</strong></li>';
    }).join("");

    var html = '<!DOCTYPE html><html lang="it"><head><meta charset="utf-8">';
    html += '<title>Nota spese n.' + noteNumber + ' - ' + escapeHtml(show.name || "") + '</title>';
    html += '<base href="' + document.location.href + '">';
    html += '<style>';
    html += 'body{font-family:Arial,sans-serif;font-size:13px;margin:0;color:#111;line-height:1.45;}';
    html += '.doc{max-width:100%;padding:8mm 10mm;}';
    html += '.letterhead{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;border-bottom:2px solid #333;padding-bottom:8px;margin-bottom:10px;text-align:center;}';
    html += '.letterhead img{max-width:52px;max-height:44px;object-fit:contain;}';
    html += '.letterhead-text{text-align:center;}';
    html += '.letterhead-text p{margin:0;font-size:12px;color:#555;}';
    html += '.letterhead-text h1{margin:2px 0 0;font-size:20px;font-weight:700;}';
    html += '.letterhead-text .sub{margin:3px 0 0;font-size:12px;color:#444;}';
    html += '.doc-title{margin:10px 0 6px;font-size:16px;font-weight:700;}';
    html += '.doc-meta{display:flex;gap:20px;font-size:12px;color:#444;margin-bottom:12px;border-bottom:1px solid #ddd;padding-bottom:8px;flex-wrap:wrap;}';
    html += 'table{width:100%;border-collapse:collapse;margin-bottom:8px;}';
    html += 'th,td{border:1px solid #bbb;padding:6px 8px;font-size:12px;}';
    html += 'th{background:#f0f0f0;font-weight:700;text-align:left;}';
    html += 'th.date-col,td.date-col{width:64px;min-width:64px;max-width:64px;white-space:nowrap;padding-left:4px;padding-right:4px;text-align:center;}';
    html += '.num{text-align:right;}';
    html += 'tfoot td{font-weight:700;background:#f8f8f8;}';
    html += '.summary{margin-top:8px;padding:8px 10px;border:1px solid #ddd;background:#fafafa;font-size:12px;}';
    html += '.summary h4{margin:0 0 6px;font-size:14px;}';
    html += '.summary ul{margin:0;padding-left:16px;}';
    html += '.summary li{margin-bottom:2px;}';
    html += '.signature-area{margin-top:16px;padding-top:10px;border-top:1px solid #ccc;}';
    html += '.signature-row{display:flex;justify-content:space-between;gap:20px;margin-top:10px;}';
    html += '.signature-block{flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;}';
    html += '.signature-line{width:100%;border-bottom:1px solid #000;height:22px;}';
    html += '.signature-label{font-size:12px;color:#444;text-align:center;}';
    html += '@page{size:A4 landscape;margin:10mm;}';
    html += '@media print{body{margin:0;padding-top:6mm;}}';
    html += '</style></head><body>';
    html += '<div class="doc">';
    html += '<div class="letterhead">';
    html += '<img src="logo.png" alt="Logo" onerror="this.style.display=\'none\'">';
    html += '<div class="letterhead-text">';
    html += '<p>Ufficio Allestimenti</p>';
    html += '<h1>Nota spese n.&nbsp;' + escapeHtml(String(noteNumber)) + '</h1>';
    html += '<p class="sub">Data stampa: ' + escapeHtml(formatDateLong(new Date())) + '</p>';
    html += '</div></div>';
    html += '<p class="doc-title">Rendiconto spese &mdash; ' + escapeHtml(show.name || "Spettacolo senza nome") + '</p>';
    html += '<div class="doc-meta">';
    html += '<span><strong>Spettacolo:</strong> ' + escapeHtml(show.name || "") + '</span>';
    html += '<span><strong>Nota n.:</strong> ' + escapeHtml(String(noteNumber)) + '</span>';
    html += '<span><strong>Consegnata in amministrazione:</strong> ' + (deliveredToAdmin ? 'Si' : 'No') + '</span>';
    html += '<span><strong>Data consegna:</strong> ' + escapeHtml(deliveredDateText || '-') + '</span>';
    html += '<span><strong>Totale:</strong> ' + escapeHtml(totalText) + '</span>';
    html += '</div>';
    html += '<table>';
    html += '<thead><tr><th>Reparto</th><th>Dettaglio</th><th>Negozio</th><th class="date-col">Data</th><th>Pagamento</th><th>Importo</th></tr></thead>';
    html += '<tbody>' + expenseRows + '</tbody>';
    html += '<tfoot>';
    html += '<tr><td colspan="5" class="num"><strong>Totale contanti</strong></td><td class="num"><strong>' + escapeHtml(formatEuro(totalsByPaymentType.contanti)) + '</strong></td></tr>';
    html += '<tr><td colspan="5" class="num"><strong>Totale bancomat</strong></td><td class="num"><strong>' + escapeHtml(formatEuro(totalsByPaymentType.bancomat)) + '</strong></td></tr>';
    html += '<tr><td colspan="5" class="num"><strong>Totale globale</strong></td><td class="num"><strong>' + escapeHtml(totalText) + '</strong></td></tr>';
    html += '</tfoot>';
    html += '</table>';
    html += '<div class="summary"><h4>Riepilogo per reparto</h4><ul>' + summaryRows + '</ul></div>';
    html += '<div class="signature-area">';
    html += '<p style="font-size:12px;margin:0 0 6px;">Firme di approvazione</p>';
    html += '<div class="signature-row">';
    html += '<div class="signature-block"><div class="signature-line"></div><span class="signature-label">Ufficio Allestimenti</span></div>';
    html += '<div class="signature-block"><div class="signature-line"></div><span class="signature-label">Amministrazione</span></div>';
    html += '</div></div>';
    html += '</div></body></html>';

    // --- Apertura finestra e scrittura (tutto sincrono, no await) ---
    var printWindow = window.open("", "", "width=900,height=700");
    if (!printWindow) {
      alert("Impossibile aprire la finestra di stampa. Consenti i popup per questa pagina.");
      return;
    }
    printWindow.document.write(html);
    printWindow.document.close();
    setTimeout(function () {
      printWindow.print();
      printWindow.close();
    }, 350);

    // --- Aggiornamento UI numero nota (non persiste come ID per spettacolo) ---
    state.expenseReportNoteNumber = noteNumber;
    if (el.expenseReportNoteDisplay) {
      el.expenseReportNoteDisplay.textContent = noteNumber;
    }
  }

  async function saveExpenseReportDeliveryInfo() {
    if (!state.expenseReportShowId) {
      return;
    }

    var show = findShow(state.expenseReportShowId);
    if (!show) {
      return;
    }

    var deliveredValue = el.expenseReportDeliveredAdmin ? el.expenseReportDeliveredAdmin.value : "no";
    var deliveredDate = el.expenseReportDeliveredAdminDate ? el.expenseReportDeliveredAdminDate.value : "";
    var deliveredYes = deliveredValue === "yes";

    show.expenseDeliveredToAdmin = deliveredYes ? "yes" : "no";
    show.expenseDeliveredToAdminDate = deliveredYes ? deliveredDate : "";

    if (el.expenseReportDeliveredAdminDate) {
      el.expenseReportDeliveredAdminDate.disabled = !deliveredYes;
      if (!deliveredYes) {
        el.expenseReportDeliveredAdminDate.value = "";
      }
    }

    await state.storage.put("shows", show);
  }

  function generateRepeatDates() {
    var startDateStr = el.repeatStartDate.value;
    var endDateStr = el.repeatEndDate.value;
    var startTimeStr = el.repeatStartTime.value;
    var endTimeStr = el.repeatEndTime.value;
    var eventType = el.repeatEventType.value;

    if (!startDateStr || !endDateStr) {
      alert("Compila le date di inizio e fine del periodo.");
      return;
    }

    if (!startTimeStr || !endTimeStr) {
      alert("Compila gli orari di inizio e fine.");
      return;
    }

    var startDate = parseDateKey(startDateStr);
    var endDate = parseDateKey(endDateStr);

    if (startDate >= endDate) {
      alert("La data di fine deve essere dopo la data di inizio.");
      return;
    }

    // Calcola durata in minuti
    var startTimeParts = startTimeStr.split(':');
    var endTimeParts = endTimeStr.split(':');
    var startTotalMinutes = parseInt(startTimeParts[0], 10) * 60 + parseInt(startTimeParts[1], 10);
    var endTotalMinutes = parseInt(endTimeParts[0], 10) * 60 + parseInt(endTimeParts[1], 10);
    var duration = endTotalMinutes - startTotalMinutes;

    if (duration <= 0) {
      alert("L'orario di fine deve essere dopo l'orario di inizio.");
      return;
    }

    var excludedDays = [];
    document.querySelectorAll('[data-exclude-day]').forEach(function (checkbox) {
      if (checkbox.checked) {
        excludedDays.push(parseInt(checkbox.getAttribute('data-exclude-day'), 10));
      }
    });

    var currentDate = new Date(startDate);
    var dates = [];

    while (currentDate <= endDate) {
      var dayOfWeek = currentDate.getDay();
      if (excludedDays.indexOf(dayOfWeek) === -1) {
        var eventDate = new Date(currentDate);
        eventDate.setHours(parseInt(startTimeParts[0], 10), parseInt(startTimeParts[1], 10), 0, 0);
        dates.push({
          start: eventDate,
          duration: duration,
          type: eventType
        });
      }
      currentDate.setDate(currentDate.getDate() + 1);
    }

    if (!dates.length) {
      alert("Nessuna data generata. Verifica le date e i giorni esclusi.");
      return;
    }

    renderEventDateInputs(dates);
    el.enableRepeatPeriod.checked = false;
    el.repeatPeriodSection.classList.add("hidden");
    updateEventFormFields();
    alert("Sono state generate " + dates.length + " date.");
  }

  function populateShowOptions(selectedShowId, targetSelect) {
    var select = targetSelect || el.eventShow;
    var options = ['<option value="">— Nessuno (facoltativo) —</option>'];
    options = options.concat(activeShows().map(function (show) {
      return '<option value="' + show.id + '">' + escapeHtml(show.name) + '</option>';
    }));
    select.innerHTML = options.join("");
    if (selectedShowId && select) {
      select.value = selectedShowId;
    }
  }

  function renderEventDateInputs(dates) {
    el.eventDateList.innerHTML = "";
    dates.forEach(function (date) {
      addEventDateInput(date);
    });
  }

  function addEventDateInput(date) {
    var row = document.createElement("span");
    row.className = "event-date-row";
    row.innerHTML =
      '<div class="event-date-fields">' +
        '<label class="event-date-type-field">' +
            '<select data-event-type>' +
              '<option value="show">Spettacolo</option>' +
              '<option value="appointment">Appuntamento</option>' +
              '<option value="prova">Prova</option>' +
              '<option value="replica">Replica</option>' +
              '<option value="allestimento">Allestimento</option>' +
              '<option value="tourne">Tournè</option>' +
            '</select>' +
        '</label>' +
        '<input type="date" data-event-start-date>' +
        '<input type="time" data-event-start-time>' +
        '<span class="date-sep">→</span>' +
        '<input type="time" data-event-end-time>' +
      '</div>' +
      '<button class="button button-muted button-icon" type="button" data-remove-event-date aria-label="Rimuovi data" title="Rimuovi data">&times;</button>';

    var startDateInput = row.querySelector('[data-event-start-date]');
    var startTimeInput = row.querySelector('[data-event-start-time]');
    var endTimeInput = row.querySelector('[data-event-end-time]');
    var typeInput = row.querySelector('[data-event-type]');
    if (date && date.start) {
      startDateInput.value = dateKey(date.start);
      startTimeInput.value = timeInputValue(date.start);
      if (endTimeInput && date.duration && Number(date.duration) > 0) {
        var endDateTime = new Date(new Date(date.start).getTime() + Number(date.duration) * 60000);
        endTimeInput.value = timeInputValue(endDateTime);
      }
      if (date.type) {
        typeInput.value = date.type;
      } else {
        typeInput.value = el.eventType.value || "show";
      }
    } else {
      var d = nextQuarterHour(new Date());
      startDateInput.value = dateKey(d);
      startTimeInput.value = timeInputValue(d);
      typeInput.value = el.eventType.value || "show";
    }

    // quando il tipo della riga cambia, ricalcola la visibilità dei campi tourne
    typeInput.addEventListener('change', function () {
      updateEventFormFields();
    });

    el.eventDateList.appendChild(row);
  }

  function populateRoomOptions() {
    var roomSelect = document.getElementById("eventRoom");
    if (!roomSelect) {
      return;
    }
    roomSelect.innerHTML = state.rooms.map(function (room) {
      return '<option value="' + room.id + '">' + escapeHtml(room.name) + (room.capacity ? " (" + room.capacity + ")" : "") + '</option>';
    }).join("");

    var calendarSelect = document.getElementById("calendarRoomFilter");
    if (calendarSelect) {
      calendarSelect.innerHTML = '<option value="">Tutte le sale</option>' +
        '<option value="tourne">Tournè</option>' +
        state.rooms.map(function (room) {
          return '<option value="' + room.id + '">' + escapeHtml(room.name) + (room.capacity ? " (" + room.capacity + ")" : "") + '</option>';
        }).join("");
      if (state.calendarRoomFilter) {
        calendarSelect.value = state.calendarRoomFilter;
      }
    }
  }

  function detectConflicts() {
    var conflicts = [];

    state.events.forEach(function (event, index) {
      var roomUnavailable = findRoomUnavailability(event);
      if (roomUnavailable) {
        conflicts.push({
          title: "Sala non disponibile: " + roomName(event.roomId),
          detail: eventTitle(event) + " / " + formatPeriodRange(roomUnavailable)
        });
      }

      findResourceUnavailabilityConflicts(event, eventResourceIds(event)).forEach(function (period) {
        var resource = findResource(period.targetId);
        conflicts.push({
          title: "Risorsa non disponibile: " + (resource ? resource.name : period.targetId),
          detail: eventTitle(event) + " / " + formatPeriodRange(period)
        });
      });

      state.events.slice(index + 1).forEach(function (other) {
        if (!eventsOverlap(event, other)) {
          return;
        }

        if (event.roomId && event.roomId === other.roomId) {
          conflicts.push({
            title: "Sala: " + roomName(event.roomId),
            detail: eventTitle(event) + " / " + eventTitle(other) + " - " + formatDateTime(new Date(event.start))
          });
        }

        var shared = eventResourceIds(event).filter(function (id) {
          return eventResourceIds(other).indexOf(id) !== -1;
        });

        shared.forEach(function (resourceId) {
          var resource = findResource(resourceId);
          conflicts.push({
            title: "Risorsa: " + (resource ? resource.name : resourceId),
            detail: eventTitle(event) + " / " + eventTitle(other) + " - " + formatDateTime(new Date(event.start))
          });
        });
      });
    });

    return conflicts;
  }

  function findRoomConflict(candidate, ignoreId) {
    if (!candidate || !candidate.roomId) return null;
    return state.events.filter(function (event) {
      return event.id !== ignoreId && event.roomId === candidate.roomId && eventsOverlap(candidate, event);
    })[0] || null;
  }

  function findRoomUnavailability(candidate) {
    if (!candidate || !candidate.roomId) return null;
    return targetUnavailability("room", candidate.roomId).filter(function (period) {
      return periodOverlapsEvent(period, candidate);
    })[0] || null;
  }

  function findResourceConflicts(candidate, resourceIds, ignoreId) {
    if (!resourceIds.length) {
      return [];
    }

    return state.events.filter(function (event) {
      if (event.id === ignoreId || !eventsOverlap(candidate, event)) {
        return false;
      }

      return eventResourceIds(event).some(function (resourceId) {
        return resourceIds.indexOf(resourceId) !== -1;
      });
    });
  }

  function resourceConflictForEvent(resourceId, eventId) {
    var event = findEvent(eventId);
    if (!event) {
      return null;
    }

    return state.events.filter(function (candidate) {
      return candidate.id !== event.id && eventResourceIds(candidate).indexOf(resourceId) !== -1 && eventsOverlap(event, candidate);
    })[0] || null;
  }

  function resourceUnavailableForEvent(resourceId, eventId) {
    var event = findEvent(eventId);
    if (!event) {
      return null;
    }

    return targetUnavailability("resource", resourceId).filter(function (period) {
      return periodOverlapsEvent(period, event);
    })[0] || null;
  }

  function findResourceUnavailabilityConflicts(candidate, resourceIds) {
    if (!resourceIds.length) {
      return [];
    }

    return state.unavailability.filter(function (period) {
      return period.targetType === "resource" && resourceIds.indexOf(period.targetId) !== -1 && periodOverlapsEvent(period, candidate);
    });
  }

  function eventsOverlap(a, b) {
    var aStart = new Date(a.start).getTime();
    var bStart = new Date(b.start).getTime();
    var aEnd = aStart + Number(a.duration) * 60000;
    var bEnd = bStart + Number(b.duration) * 60000;
    return rangesOverlap(aStart, aEnd, bStart, bEnd);
  }

  function periodOverlapsEvent(period, event) {
    var eventStart = new Date(event.start).getTime();
    var eventEnd = eventStart + Number(event.duration) * 60000;
    return rangesOverlap(new Date(period.start).getTime(), new Date(period.end).getTime(), eventStart, eventEnd);
  }

  function periodsOverlap(a, b) {
    return rangesOverlap(new Date(a.start).getTime(), new Date(a.end).getTime(), new Date(b.start).getTime(), new Date(b.end).getTime());
  }

  function rangesOverlap(aStart, aEnd, bStart, bEnd) {
    return aStart < bEnd && bStart < aEnd;
  }

  function exportData() {
    var data = {
      version: 4,
      exportedAt: new Date().toISOString(),
      shows: state.shows,
      events: state.events,
      resources: state.resources,
      rooms: state.rooms,
      unavailability: state.unavailability,
      contacts: state.contacts,
      quotes: state.quotes,
      requests: state.requests,
      technicalSheets: state.technicalSheets,
      notes: state.notes
    };
    var blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.href = url;
    link.download = "theater-manager-backup.json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 400);
  }

  function exportCalendar() {
    if (!Array.isArray(state.events) || state.events.length === 0) {
      window.alert("Nessun evento da esportare.");
      return;
    }

    function formatDateTimeForIcs(date) {
      return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
    }

    function escapeIcsText(value) {
      return String(value || "")
        .replace(/\\/g, "\\\\")
        .replace(/;/g, "\\;")
        .replace(/,/g, "\\,")
        .replace(/\r?\n/g, "\\n");
    }

    var now = new Date();
    var lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Theater Manager//Calendar Export//IT",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH"
    ];

    state.events.forEach(function (event) {
      var start = new Date(event.start);
      if (isNaN(start.getTime())) {
        return;
      }
      var durationMinutes = Number(event.duration) || 120;
      var end = new Date(start.getTime() + durationMinutes * 60000);

      lines.push("BEGIN:VEVENT");
      lines.push("UID:" + escapeIcsText(event.id || ("theater-event-" + start.getTime())));
      lines.push("DTSTAMP:" + formatDateTimeForIcs(now));
      lines.push("DTSTART:" + formatDateTimeForIcs(start));
      lines.push("DTEND:" + formatDateTimeForIcs(end));
      lines.push("SUMMARY:" + escapeIcsText(eventTitle(event)));

      var description = escapeIcsText(eventDescription(event));
      if (description) {
        lines.push("DESCRIPTION:" + description);
      }

      var location = escapeIcsText(eventLocationLabel(event));
      if (location) {
        lines.push("LOCATION:" + location);
      }

      lines.push("END:VEVENT");
    });

    lines.push("END:VCALENDAR");

    var blob = new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.href = url;
    link.download = "theater-manager-calendar.ics";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 400);
  }

  function importData(event) {
    var file = event.target.files[0];
    if (!file) {
      return;
    }

    var reader = new FileReader();
    reader.onload = async function () {
      try {
        var data = JSON.parse(String(reader.result || "{}"));
        if (!Array.isArray(data.events) || !Array.isArray(data.resources) || !Array.isArray(data.rooms)) {
          throw new Error("Formato non valido");
        }
        if (!window.confirm("Importare questo archivio? I dati locali saranno sostituiti.")) {
          return;
        }

        state.shows = Array.isArray(data.shows) ? data.shows.map(normalizeShow) : [];
        state.events = data.events.map(normalizeEvent);
        state.resources = data.resources.map(normalizeResource);
        state.rooms = data.rooms.map(normalizeRoom);
        state.contacts = Array.isArray(data.contacts) ? data.contacts.map(normalizeContact) : [];
        state.quotes = Array.isArray(data.quotes) ? data.quotes.map(normalizeQuote) : [];
        state.requests = Array.isArray(data.requests) ? data.requests.map(normalizeRequest) : [];
        state.technicalSheets = Array.isArray(data.technicalSheets) ? data.technicalSheets.map(normalizeTechnicalSheet) : [];
        state.notes = Array.isArray(data.notes) ? data.notes.map(normalizeNote) : [];
        state.unavailability = Array.isArray(data.unavailability) ? data.unavailability.map(normalizeUnavailability).filter(Boolean) : [];
        ensureEventShows();
        sortData();

        await Promise.all(STORES.map(function (store) {
          return state.storage.clear(store);
        }));
        await Promise.all(state.events.map(function (row) {
          return state.storage.put("events", row);
        }));
        await Promise.all(state.shows.map(function (row) {
          return state.storage.put("shows", row);
        }));
        await Promise.all(state.resources.map(function (row) {
          return state.storage.put("resources", row);
        }));
        await Promise.all(state.rooms.map(function (row) {
          return state.storage.put("rooms", row);
        }));
        await Promise.all(state.unavailability.map(function (row) {
          return state.storage.put("unavailability", row);
        }));
        await Promise.all(state.contacts.map(function (row) {
          return state.storage.put("contacts", row);
        }));
        await Promise.all(state.quotes.map(function (row) {
          return state.storage.put("quotes", row);
        }));
        await Promise.all(state.requests.map(function (row) {
          return state.storage.put("requests", row);
        }));
        await Promise.all(state.technicalSheets.map(function (row) {
          return state.storage.put("technicalSheets", row);
        }));
        await Promise.all(state.notes.map(function (row) {
          return state.storage.put("notes", row);
        }));

        renderAll();
      } catch (error) {
        window.alert("Impossibile importare il file JSON.");
      } finally {
        el.importDataInput.value = "";
      }
    };
    reader.readAsText(file);
  }

  function movePeriod(direction) {
    var cursor = new Date(state.cursor.getTime());
    if (state.view === "day") {
      cursor.setDate(cursor.getDate() + direction);
    } else if (state.view === "week") {
      cursor.setDate(cursor.getDate() + direction * 7);
    } else if (state.view === "month") {
      cursor.setMonth(cursor.getMonth() + direction);
    } else {
      cursor.setFullYear(cursor.getFullYear() + direction);
    }
    state.cursor = cursor;
    renderCalendar();
  }

  function periodLabel() {
    if (state.view === "day") {
      return formatDateLong(state.cursor);
    }
    if (state.view === "week") {
      var start = startOfWeek(state.cursor);
      var end = addDays(start, 6);
      return formatDateShort(start) + " - " + formatDateShort(end);
    }
    if (state.view === "month") {
      return monthName(state.cursor) + " " + state.cursor.getFullYear();
    }
    return String(state.cursor.getFullYear());
  }

  function filteredEventsForDate(day) {
    var events = eventsForDate(day).filter(eventMatchesSearch);
    if (state.calendarRoomFilter) {
      if (state.calendarRoomFilter === "tourne") {
        events = events.filter(function (event) {
          return event.type === "tourne";
        });
      } else {
        events = events.filter(function (event) {
          return event.roomId === state.calendarRoomFilter;
        });
      }
    }
    return events;
  }

  function eventsForDate(day) {
    var key = dateKey(day);
    return state.events.filter(function (event) {
      return dateKey(new Date(event.start)) === key;
    });
  }

  function eventMatchesSearch(event) {
    if (!state.search) {
      return true;
    }

    var show = findShow(event.showId);
    var resourceNames = eventResourceIds(event).map(function (id) {
      var resource = findResource(id);
      return resource ? resource.name : "";
    }).join(" ");

    var haystack = [
      eventTitle(event),
      eventLocationLabel(event),
      show ? show.description : event.notes,
      resourceNames
    ].join(" ").toLowerCase();

    return haystack.indexOf(state.search) !== -1;
  }

  function showMatchesSearch(show) {
    if (!state.search) {
      return true;
    }

    var resourceNames = show.resourceIds.map(function (id) {
      var resource = findResource(id);
      return resource ? resource.name : "";
    }).join(" ");

    return [show.name, show.description, resourceNames, formatEuro(show.cost)].join(" ").toLowerCase().indexOf(state.search) !== -1;
  }

  function isShowArchived(show) {
    return !!(show && show.archived);
  }

  function activeShows() {
    return state.shows.filter(function (show) {
      return !isShowArchived(show);
    });
  }

  function archivedShows() {
    return state.shows.filter(function (show) {
      return isShowArchived(show);
    });
  }

  function archiveYearForShow(show) {
    var date = show && show.archivedAt ? new Date(show.archivedAt) : null;
    if (!date || isNaN(date.getTime())) {
      return "Senza anno";
    }
    return String(date.getFullYear());
  }

  function resourceMatchesSearch(resource) {
    if (resource.type === "expense") {
      return false;
    }

    if (!state.search) {
      return true;
    }

    return [
      resource.name,
      resource.firstName,
      resource.lastName,
      resource.brand,
      resource.model,
      categoryLabel(resource.category),
      groupLabel(resource.type),
      resource.phone,
      resource.email
    ].filter(Boolean).join(" ").toLowerCase().indexOf(state.search) !== -1;
  }

  function resourceMatchesFilters(resource) {
    if (resource.type === "expense") {
      return false;
    }
    if (state.resourceTypeFilter && resource.type !== state.resourceTypeFilter) {
      return false;
    }
    if (state.resourceCategoryFilter && resource.category !== state.resourceCategoryFilter) {
      return false;
    }
    return true;
  }

  function findEvent(eventId) {
    return state.events.filter(function (event) {
      return event.id === eventId;
    })[0] || null;
  }

  function findShow(showId) {
    return state.shows.filter(function (show) {
      return show.id === showId;
    })[0] || null;
  }

  function findResource(resourceId) {
    return state.resources.filter(function (resource) {
      return resource.id === resourceId;
    })[0] || null;
  }

  function findRoom(roomId) {
    return state.rooms.filter(function (room) {
      return room.id === roomId;
    })[0] || null;
  }

  function findUnavailability(periodId) {
    return state.unavailability.filter(function (period) {
      return period.id === periodId;
    })[0] || null;
  }

  function targetUnavailability(targetType, targetId) {
    return state.unavailability.filter(function (period) {
      return period.targetType === targetType && period.targetId === targetId;
    }).sort(function (a, b) {
      return new Date(a.start).getTime() - new Date(b.start).getTime();
    });
  }

  function unavailabilityTargetName(targetType, targetId) {
    if (targetType === "room") {
      var room = findRoom(targetId);
      return room ? room.name : "";
    }

    var resource = findResource(targetId);
    return resource ? resource.name : "";
  }

  function roomName(roomId) {
    var room = findRoom(roomId);
    return room ? room.name : "Sala non trovata";
  }

  function eventShow(event) {
    return findShow(event.showId);
  }

  function eventTitle(event) {
    if (event && event.title) {
      return event.title;
    }
    var show = eventShow(event);
    return show ? show.name : "Spettacolo";
  }

  function eventPreviewTitle(event) {
    if (!event) {
      return "Spettacolo";
    }
    var show = eventShow(event);
    if (event.type === "tourne" && show && show.name) {
      return show.name;
    }
    if (event.title) {
      return event.title;
    }
    return show ? show.name : "Spettacolo";
  }

  function eventTypeLabel(event) {
    var type = (event && event.type) || "";
    if (!type) {
      type = (event && event.showId) ? "show" : "appointment";
    }
    var labels = {
      show: "Spettacolo",
      appointment: "Appuntamento",
      prova: "Prova",
      replica: "Replica",
      allestimento: "Allestimento",
      tourne: "Tournè"
    };
    if (type === "tourne") {
      var kind = event && event.tourneKind ? event.tourneKind : (event && event.tourneKind === undefined ? "allestimento" : "allestimento");
      var kindLabel = kind === "show" ? "Spettacolo" : "Allestimento";
      return "Tournè (" + kindLabel + ")";
    }
    return labels[type] || (type.charAt(0).toUpperCase() + type.slice(1));
  }

  function eventDescription(event) {
    var show = eventShow(event);
    return show ? show.description : (event.notes || "");
  }

  function eventLocationLabel(event) {
    if (!event) return "";
    // Prefer city/theater for tournè or if city/theater present
    if (event.type === 'tourne' || event.city || event.theater) {
      var parts = [];
      if (event.city) parts.push(event.city);
      if (event.theater) parts.push(event.theater);
      if (parts.length) return parts.join(' - ');
    }
    return roomName(event.roomId);
  }

  function eventResourceIds(event) {
    if (event && Array.isArray(event.resourceIds)) {
      return event.resourceIds;
    }

    var show = eventShow(event);
    return show ? show.resourceIds : [];
  }

  function categoryLabel(categoryId) {
    var label = categoryId;
    RESOURCE_GROUPS.forEach(function (group) {
      group.categories.forEach(function (category) {
        if (category.id === categoryId) {
          label = category.label;
        }
      });
    });
    return label;
  }

  function validResourceCategory(type, categoryId) {
    var group = RESOURCE_GROUPS.filter(function (item) {
      return item.type === type;
    })[0];

    return Boolean(group && group.categories.some(function (category) {
      return category.id === categoryId;
    }));
  }

  function resourceTypeIndex(type) {
    for (var i = 0; i < RESOURCE_GROUPS.length; i += 1) {
      if (RESOURCE_GROUPS[i].type === type) {
        return i;
      }
    }
    return RESOURCE_GROUPS.length;
  }

  function resourceCategoryIndex(categoryId) {
    for (var i = 0; i < RESOURCE_CATEGORIES.length; i += 1) {
      if (RESOURCE_CATEGORIES[i].id === categoryId) {
        return i;
      }
    }
    return RESOURCE_CATEGORIES.length;
  }

  function groupLabel(type) {
    if (type === "material") {
      return "Materiali";
    }
    if (type === "expense") {
      return "Spese";
    }
    return "Persone";
  }

  function eventColor(event) {
    // Primo: controlla la palette della sala + tipologia evento
    if (event && event.roomId && event.type) {
      var roomPalette = generateRoomColorPalette(event.roomId);
      if (roomPalette && roomPalette[event.type]) {
        return roomPalette[event.type];
      }
    }
    
    // Secondo: usa il colore dello spettacolo se disponibile
    var show = event ? eventShow(event) : null;
    if (show && isHexColor(show.color)) {
      return show.color;
    }
    
    // Terzo: usa il colore dell'evento se disponibile
    if (event && isHexColor(event.color)) {
      return event.color;
    }
    
    // Infine: genera un colore di default
    return defaultEventColor(event ? event.id || eventTitle(event) || event.roomId : "");
  }

  function getColorForEventTypeAndRoom(eventType, roomId) {
    if (roomId && eventType) {
      var roomPalette = generateRoomColorPalette(roomId);
      if (roomPalette && roomPalette[eventType]) {
        return roomPalette[eventType];
      }
    }
    return defaultEventColor(eventType || "event");
  }

  function renderRoomColorLegend() {
    if (!el.roomColorLegend) {
      return;
    }

    if (!state.rooms.length) {
      el.roomColorLegend.innerHTML = '<div class="empty-state">Nessuna sala registrata</div>';
      return;
    }

    el.roomColorLegend.innerHTML = state.rooms.map(function (room) {
      var palette = generateRoomColorPalette(room.id);
      return '<div class="legend-card">' +
        '<div class="legend-card-title">' + escapeHtml(room.name) + '</div>' +
        '<div class="legend-swatch-list">' +
          colorLegendItem(palette.show, 'Spettacolo') +
          colorLegendItem(palette.prova, 'Prova') +
          colorLegendItem(palette.replica, 'Replica') +
          colorLegendItem(palette.allestimento, 'Allestimento') +
          colorLegendItem(palette.appointment, 'Appuntamento') +
        '</div>' +
      '</div>';
    }).join('');
  }

  function renderCalendarColorLegend() {
    if (!el.calendarColorLegend) {
      return;
    }

    if (!state.rooms.length) {
      el.calendarColorLegend.innerHTML = '<div class="empty-state">Nessuna sala registrata</div>';
      return;
    }

    if (state.calendarRoomFilter) {
      var room = state.rooms.find(function (roomItem) {
        return roomItem.id === state.calendarRoomFilter;
      });
      if (!room) {
        el.calendarColorLegend.innerHTML = '<div class="empty-state">Sala non trovata</div>';
        return;
      }
      var palette = generateRoomColorPalette(room.id);
      el.calendarColorLegend.innerHTML = '<div class="legend-card">' +
        '<div class="legend-card-title">Legenda colori per ' + escapeHtml(room.name) + '</div>' +
        '<div class="legend-swatch-list">' +
          colorLegendItem(palette.show, 'Spettacolo') +
          colorLegendItem(palette.prova, 'Prova') +
          colorLegendItem(palette.replica, 'Replica') +
          colorLegendItem(palette.allestimento, 'Allestimento') +
          colorLegendItem(palette.appointment, 'Appuntamento') +
        '</div>' +
      '</div>';
      return;
    }

    el.calendarColorLegend.innerHTML = '<div class="legend-card">' +
      '<div class="legend-card-title">Legenda colori per sale</div>' +
      '<div class="legend-note">Seleziona una sala per visualizzare i colori specifici della sala. Ogni sala usa una palette dedicata per i tipi di evento.</div>' +
      '<div class="legend-swatch-list">' +
        state.rooms.map(function (room) {
          var palette = generateRoomColorPalette(room.id);
          return '<div class="color-legend-item"><span class="color-swatch" style="background:' + palette.show + '"></span><span>' + escapeHtml(room.name) + '</span></div>';
        }).join('') +
      '</div>' +
    '</div>';
  }

  function colorLegendItem(color, label) {
    return '<div class="color-legend-item"><span class="color-swatch" style="background:' + color + '"></span><span>' + escapeHtml(label) + '</span></div>';
  }

  function nextEventColor() {
    var used = state.events.map(function (event) {
      return event.color;
    }).filter(isHexColor);

    for (var i = 0; i < COLORS.length; i += 1) {
      if (used.indexOf(COLORS[i]) === -1) {
        return COLORS[i];
      }
    }

    return generatedColor(state.events.length);
  }

  function defaultEventColor(seed) {
    var value = String(seed || "spettacolo");
    var hash = 0;
    for (var i = 0; i < value.length; i += 1) {
      hash = (hash + value.charCodeAt(i) * (i + 1)) % 360;
    }
    return generatedColor(hash);
  }

  function generatedColor(seed) {
    var hue = (Number(seed) * 137.508) % 360;
    return hslToHex(hue, 52, 38);
  }

  function hslToHex(h, s, l) {
    s /= 100;
    l /= 100;
    var c = (1 - Math.abs(2 * l - 1)) * s;
    var x = c * (1 - Math.abs((h / 60) % 2 - 1));
    var m = l - c / 2;
    var r = 0;
    var g = 0;
    var b = 0;

    if (h < 60) {
      r = c;
      g = x;
    } else if (h < 120) {
      r = x;
      g = c;
    } else if (h < 180) {
      g = c;
      b = x;
    } else if (h < 240) {
      g = x;
      b = c;
    } else if (h < 300) {
      r = x;
      b = c;
    } else {
      r = c;
      b = x;
    }

    return "#" + [r, g, b].map(function (channel) {
      return Math.round((channel + m) * 255).toString(16).padStart(2, "0");
    }).join("");
  }

  function isHexColor(value) {
    return /^#[0-9a-f]{6}$/i.test(String(value || ""));
  }

  function showModal(modal) {
    modal.classList.remove("hidden");
    var firstInput = modal.querySelector("input, select, textarea, button");
    if (firstInput) {
      window.setTimeout(function () {
        firstInput.focus();
      }, 20);
    }
  }

  function closeModals() {
    document.querySelectorAll(".modal-layer").forEach(function (modal) {
      modal.classList.add("hidden");
    });
    state.assignmentEventId = null;
  }

  function uid(prefix) {
    return prefix + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
  }

  function inputDateTime(dateValue, timeValue) {
    var dateParts = dateValue.split("-").map(Number);
    var timeParts = timeValue.split(":").map(Number);
    return new Date(dateParts[0], dateParts[1] - 1, dateParts[2], timeParts[0], timeParts[1] || 0, 0, 0);
  }

  function inputDateTimeLocal(value) {
    var parts = String(value || "").split("T");
    if (parts.length !== 2) {
      return new Date(NaN);
    }
    return inputDateTime(parts[0], parts[1]);
  }

  function parseDateKey(value) {
    var parts = value.split("-").map(Number);
    return new Date(parts[0], parts[1] - 1, parts[2], 0, 0, 0, 0);
  }

  function dateKey(date) {
    return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate());
  }

  function timeInputValue(date) {
    return pad(date.getHours()) + ":" + pad(date.getMinutes());
  }

  function dateTimeInputValue(date) {
    return dateKey(date) + "T" + timeInputValue(date);
  }

  function nextQuarterHour(date) {
    var result = new Date(date.getTime());
    var minutes = result.getMinutes();
    var rounded = Math.ceil(minutes / 15) * 15;
    if (rounded === 60) {
      result.setHours(result.getHours() + 1, 0, 0, 0);
    } else {
      result.setMinutes(rounded, 0, 0);
    }
    return result;
  }

  function minutesOfDay(date) {
    return date.getHours() * 60 + date.getMinutes();
  }

  function startOfDay(date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  function startOfWeek(date) {
    var day = startOfDay(date);
    var weekDay = (day.getDay() + 6) % 7;
    day.setDate(day.getDate() - weekDay);
    return day;
  }

  function startOfMonth(date) {
    return new Date(date.getFullYear(), date.getMonth(), 1);
  }

  function addDays(date, days) {
    var result = new Date(date.getTime());
    result.setDate(result.getDate() + days);
    return result;
  }

  function rangeDays(start, count) {
    return range(0, count).map(function (offset) {
      return addDays(start, offset);
    });
  }

  function range(start, end) {
    var values = [];
    for (var i = start; i < end; i += 1) {
      values.push(i);
    }
    return values;
  }

  function unique(values) {
    return values.filter(function (value, index) {
      return values.indexOf(value) === index;
    });
  }

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  function pad(value) {
    return String(value).padStart(2, "0");
  }

  function weekdayLong(date) {
    return date.toLocaleDateString("it-IT", { weekday: "long" });
  }

  function weekdayShort(date) {
    return date.toLocaleDateString("it-IT", { weekday: "short" });
  }

  function monthName(date) {
    return date.toLocaleDateString("it-IT", { month: "long" }).replace(/^\w/, function (letter) {
      return letter.toUpperCase();
    });
  }

  function formatDateShort(date) {
    return formatDateDmy(date);
  }

  function formatDateLong(date) {
    return formatDateDmy(date);
  }

  function formatDateTime(date) {
    return formatDateDmy(date) + " " + formatTime(date);
  }

  function formatDateDmy(date) {
    if (!(date instanceof Date) || isNaN(date.getTime())) {
      return "";
    }
    return pad(date.getDate()) + " - " + pad(date.getMonth() + 1) + " - " + date.getFullYear();
  }

  function formatDateInputValue(value) {
    if (!value) {
      return "";
    }
    var parsed = parseDateKey(String(value));
    if (isNaN(parsed.getTime())) {
      return String(value);
    }
    return formatDateDmy(parsed);
  }

  function formatDateInputCompactValue(value) {
    if (!value) {
      return "";
    }
    var parsed = parseDateKey(String(value));
    if (isNaN(parsed.getTime())) {
      return String(value);
    }
    return pad(parsed.getDate()) + "/" + pad(parsed.getMonth() + 1) + "/" + String(parsed.getFullYear()).slice(-2);
  }

  function formatTimeRange(event) {
    return formatTime(new Date(event.start)) + "-" + formatTime(eventEndDate(event));
  }

  function formatPeriodRange(period) {
    return formatDateTime(new Date(period.start)) + " - " + formatDateTime(new Date(period.end));
  }

  function formatTime(date) {
    return date.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" });
  }

  function formatEuro(value) {
    return (Number(value) || 0).toLocaleString("it-IT", { style: "currency", currency: "EUR" });
  }

  function eventEndDate(event) {
    return new Date(new Date(event.start).getTime() + Number(event.duration) * 60000);
  }

  function eventStatusLabel(event) {
    var now = Date.now();
    var start = new Date(event.start).getTime();
    var end = eventEndDate(event).getTime();
    if (now > end) {
      return "Concluso";
    }
    if (now >= start && now <= end) {
      return "In corso";
    }
    return "Programmato";
  }

  function periodStatusLabel(period) {
    var now = Date.now();
    var start = new Date(period.start).getTime();
    var end = new Date(period.end).getTime();
    if (now > end) {
      return "Passata";
    }
    if (now >= start && now <= end) {
      return "In corso";
    }
    return "Programmata";
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  // ===== RICHIESTE =====

  function requestYearFromDate(dateValue) {
    var date = dateValue ? new Date(dateValue) : new Date();
    if (!date || isNaN(date.getTime())) {
      return String(new Date().getFullYear());
    }
    return String(date.getFullYear());
  }

  function parseRequestNumber(number) {
    var match = String(number || "").trim().match(/^(\d+)\s*\/\s*(\d{4})$/);
    if (!match) {
      return null;
    }
    return {
      seq: Number(match[1]) || 0,
      year: match[2]
    };
  }

  function nextRequestSequenceForYear(year, excludeRequestId) {
    var max = 0;
    state.requests.forEach(function (request) {
      if (excludeRequestId && request.id === excludeRequestId) {
        return;
      }
      var parsed = parseRequestNumber(request.number);
      if (parsed && parsed.year === year && parsed.seq > max) {
        max = parsed.seq;
      }
    });
    return max + 1;
  }

  function formatRequestNumber(sequence, year) {
    return String(sequence) + "/" + String(year);
  }

  function applyNextRequestNumberForCurrentDate() {
    if (!el.requestNumber || !el.requestDate) {
      return;
    }
    var year = requestYearFromDate(el.requestDate.value);
    var nextSeq = nextRequestSequenceForYear(year, "");
    el.requestNumber.value = formatRequestNumber(nextSeq, year);
    el.requestNumber.dataset.autoGenerated = "true";
  }
  
  function openRequestForm(requestId) {
    el.requestForm.reset();
    el.requestId.value = "";
    var selectedQuoteId = "";

    if (requestId) {
      var request = state.requests.find(function (r) { return r.id === requestId; });
      if (request) {
        el.requestId.value = request.id;
        el.requestType.value = request.type || "";
        el.requestNumber.value = request.number || "";
        el.requestTitle.value = request.title || "";
        el.requestDate.value = request.date || new Date().toISOString().split('T')[0];
        el.requestRequester.value = request.requester || "";
        el.requestOffice.value = request.office || "";
        el.requestSupplier.value = request.supplier || "";
        el.requestContact.value = request.contact || "";
        el.requestManager.value = request.manager || "";
        el.requestPhone.value = request.phone || "";
        el.requestEmail.value = request.email || "";
        el.requestDescription.value = request.description || "";
        el.requestAmount.value = request.amount || "";
        el.requestNotes.value = request.notes || "";
        if (Array.isArray(request.additionalSignatures)) {
          el.requestAdditionalSignature1.value = request.additionalSignatures[0] || "";
          el.requestAdditionalSignature2.value = request.additionalSignatures[1] || "";
          el.requestAdditionalSignature3.value = request.additionalSignatures[2] || "";
        } else {
          el.requestAdditionalSignature1.value = "";
          el.requestAdditionalSignature2.value = "";
          el.requestAdditionalSignature3.value = "";
        }
        selectedQuoteId = request.quoteId || "";
        el.requestNumber.dataset.autoGenerated = "false";
      }
    } else {
      el.requestDate.value = new Date().toISOString().split('T')[0];
      applyNextRequestNumberForCurrentDate();
    }

    populateRequestQuoteOptions();
    if (el.requestQuote) {
      el.requestQuote.value = selectedQuoteId;
    }
    toggleRequestForm(true);
  }

  function toggleRequestForm(visible) {
    el.requestForm.classList.toggle("hidden", !visible);
    el.addRequestButton.setAttribute("aria-expanded", visible ? "true" : "false");
    if (visible) {
      el.requestType.focus();
    }
  }

  function resetRequestForm() {
    el.requestForm.reset();
    el.requestId.value = "";
    el.requestDate.value = new Date().toISOString().split('T')[0];
    if (el.requestNumber) {
      el.requestNumber.dataset.autoGenerated = "false";
    }
  }

  function renderRequests() {
    el.requestList.innerHTML = "";
    if (state.requests.length === 0) {
      el.requestList.innerHTML = '<div class="empty-state">Nessuna richiesta creata. Clicca "Nuova richiesta" per iniziare.</div>';
      return;
    }

    var requestRows = state.requests.map(function (request) {
      return renderRequestRow(request);
    });
    el.requestList.innerHTML = requestRows.join("");
  }

  function renderRequestRow(request) {
    var typeLabels = {
      "acquisto": "Acquisto",
      "preventivo": "Preventivo",
      "gare": "Gare",
      "noleggio": "Noleggio",
      "trasporto": "Trasporto",
      "servizio": "Servizio"
    };

    var attachedQuote = request.quoteId ? state.quotes.find(function (q) { return q.id === request.quoteId; }) : null;
    var requestTitle = request.title || request.description || "Senza titolo";

    var html = '<div class="resource-item">';
    html += '<div class="item-header">';
    html += '<div class="item-title">';
    html += '<h4>' + escapeHtml(requestTitle) + '</h4>';
    html += '<p class="item-meta">';
    html += '<span>' + escapeHtml(request.number || "Senza numero") + '</span>';
    html += '<span class="item-badge">' + (typeLabels[request.type] || request.type) + '</span>';
    if (request.supplier) {
      html += '<span>' + escapeHtml(request.supplier) + '</span>';
    }
    if (request.date) {
      html += '<span>' + formatDateShort(new Date(request.date)) + '</span>';
    }
    if (attachedQuote) {
      html += '<span style="color: #666; font-size: 0.9em;">📎 ' + escapeHtml(attachedQuote.fileName || attachedQuote.name || "Preventivo") + '</span>';
    }
    html += '</p>';
    html += '</div>';
    html += '<div class="item-actions">';
    html += '<button class="icon-button" type="button" data-action="preview-request" data-id="' + escapeHtml(request.id) + '" title="Anteprima">👁</button>';
    html += '<button class="icon-button" type="button" data-action="edit-request" data-id="' + escapeHtml(request.id) + '" title="Modifica">✏</button>';
    html += '<button class="icon-button" type="button" data-action="duplicate-request" data-id="' + escapeHtml(request.id) + '" title="Duplica">⧉</button>';
    html += '<button class="icon-button" type="button" data-action="delete-request" data-id="' + escapeHtml(request.id) + '" title="Elimina">🗑</button>';
    html += '</div>';
    html += '</div>';
    html += '</div>';
    return html;
  }

  async function handleRequestSubmit(event) {
    event.preventDefault();

    var type = el.requestType.value.trim();
    var description = el.requestDescription.value.trim();

    if (!type || !description) {
      alert("Completa il tipo e la descrizione della richiesta");
      return;
    }

    var additionalSignatures = [];
    if (el.requestAdditionalSignature1 && el.requestAdditionalSignature1.value.trim()) {
      additionalSignatures.push(el.requestAdditionalSignature1.value.trim());
    }
    if (el.requestAdditionalSignature2 && el.requestAdditionalSignature2.value.trim()) {
      additionalSignatures.push(el.requestAdditionalSignature2.value.trim());
    }
    if (el.requestAdditionalSignature3 && el.requestAdditionalSignature3.value.trim()) {
      additionalSignatures.push(el.requestAdditionalSignature3.value.trim());
    }

    var request = {
      id: el.requestId.value || uid("request"),
      type: type,
      number: el.requestNumber.value.trim(),
      title: el.requestTitle ? el.requestTitle.value.trim() : "",
      requester: el.requestRequester ? el.requestRequester.value.trim() : "",
      office: el.requestOffice ? el.requestOffice.value.trim() : "",
      date: el.requestDate.value,
      supplier: el.requestSupplier.value.trim(),
      contact: el.requestContact.value.trim(),
      manager: el.requestManager ? el.requestManager.value.trim() : "",
      phone: el.requestPhone.value.trim(),
      email: el.requestEmail.value.trim(),
      description: description,
      amount: Number(el.requestAmount.value) || 0,
      notes: el.requestNotes.value.trim(),
      additionalSignatures: additionalSignatures,
      quoteId: el.requestQuote ? el.requestQuote.value : "",
      createdAt: new Date().toISOString()
    };

    var existingIndex = state.requests.findIndex(function (r) { return r.id === request.id; });
    if (existingIndex >= 0) {
      state.requests[existingIndex] = request;
    } else {
      state.requests.push(request);
    }

    await state.storage.put("requests", request);
    // reload requests from storage to keep state consistent
    try {
      state.requests = (await state.storage.all("requests")).map(normalizeRequest);
    } catch (err) {
      console.warn('Impossibile ricaricare richieste dopo il salvataggio', err);
    }
    resetRequestForm();
    toggleRequestForm(false);
    renderAll();
  }

  function handleRequestListClick(event) {
    var action = event.target.dataset.action;
    var requestId = event.target.dataset.id;

    if (action === "edit-request") {
      openRequestForm(requestId);
    } else if (action === "duplicate-request") {
      duplicateRequest(requestId);
    } else if (action === "delete-request") {
      deleteRequest(requestId);
    } else if (action === "preview-request") {
      previewRequestById(requestId);
    }
  }

  function duplicateRequest(requestId) {
    var request = state.requests.find(function (r) { return r.id === requestId; });
    if (!request) {
      return;
    }

    openRequestForm(requestId);
    el.requestId.value = "";
    applyNextRequestNumberForCurrentDate();
  }

  async function deleteRequest(requestId) {
    if (!confirm("Eliminare questa richiesta?")) {
      return;
    }
    // remove from storage first
    try {
      await state.storage.delete("requests", requestId);
    } catch (err) {
      console.warn('Errore eliminazione richiesta dallo storage', err);
    }
    state.requests = state.requests.filter(function (r) { return r.id !== requestId; });
    renderRequests();
  }

  function openTechnicalForm(technicalId) {
    el.technicalForm.reset();
    el.technicalId.value = "";
    var currentSheet = null;
    if (technicalId) {
      var technicalSheet = state.technicalSheets.find(function (sheet) { return sheet.id === technicalId; });
      if (technicalSheet) {
        currentSheet = technicalSheet;
        el.technicalId.value = technicalSheet.id;
        TECHNICAL_SECTIONS.forEach(function (section) {
          section.fields.forEach(function (field) {
            if (el[field.id]) {
              if (field.type === "file") {
                el[field.id].value = "";
              } else {
                el[field.id].value = technicalSheet[field.id] || "";
              }
            }
          });
        });
      }
    }

    updateTechnicalFileInfos(currentSheet);
    toggleTechnicalForm(true);
  }

  function toggleTechnicalForm(visible) {
    el.technicalForm.classList.toggle("hidden", !visible);
    el.addTechnicalButton.setAttribute("aria-expanded", visible ? "true" : "false");
    if (visible) {
      el.technicalTitle.focus();
    }
  }

  function resetTechnicalForm() {
    el.technicalForm.reset();
    el.technicalId.value = "";
    updateTechnicalFileInfos(null);
  }

  function updateTechnicalFileInfos(technicalSheet) {
    TECHNICAL_SECTIONS.forEach(function (section) {
      section.fields.forEach(function (field) {
        if (field.type !== "file") {
          return;
        }

        var input = el[field.id];
        if (!input) {
          return;
        }

        var infoId = field.id + "Info";
        var infoEl = document.getElementById(infoId);
        if (!infoEl) {
          infoEl = document.createElement("div");
          infoEl.id = infoId;
          infoEl.className = "technical-file-info";
          input.insertAdjacentElement("afterend", infoEl);
        }

        var value = technicalSheet && technicalSheet[field.id] ? technicalSheet[field.id] : "";
        var fileNames = [];
        if (value) {
          try {
            var files = JSON.parse(value);
            if (Array.isArray(files)) {
              fileNames = files.map(function (file) {
                return file && file.name ? file.name : "File allegato";
              });
            }
          } catch (error) {
            fileNames = [];
          }
        }

        if (fileNames.length) {
          infoEl.textContent = "Allegati presenti: " + fileNames.join(", ");
        } else {
          infoEl.textContent = "Nessun allegato presente";
        }
      });
    });
  }

  function renderTechnicalSheets() {
    el.technicalList.innerHTML = "";
    if (!state.technicalSheets.length) {
      el.technicalList.innerHTML = '<div class="empty-state">Nessuna scheda tecnica creata. Clicca "Nuova scheda" per iniziare.</div>';
      return;
    }

    var technicalRows = state.technicalSheets.map(function (sheet) {
      return renderTechnicalSheetRow(sheet);
    });
    el.technicalList.innerHTML = technicalRows.join("");
  }

  function renderTechnicalSheetRow(sheet) {
    var html = '<div class="resource-item">';
    html += '<div class="item-header">';
    html += '<div class="item-title">';
    html += '<h4>' + escapeHtml(sheet.technicalTitle || "Senza titolo") + '</h4>';
    html += '<p class="item-meta">';
    if (sheet.technicalCompany) {
      html += '<span>' + escapeHtml(sheet.technicalCompany) + '</span>';
    }
    if (sheet.technicalAuthor) {
      html += '<span>' + escapeHtml(sheet.technicalAuthor) + '</span>';
    }
    html += '</p>';
    html += '</div>';
    html += '<div class="item-actions">';
    html += '<button class="icon-button" type="button" data-action="preview-technical" data-id="' + escapeHtml(sheet.id) + '" title="Anteprima">👁</button>';
    html += '<button class="icon-button" type="button" data-action="edit-technical" data-id="' + escapeHtml(sheet.id) + '" title="Modifica">✏</button>';
    html += '<button class="icon-button" type="button" data-action="duplicate-technical" data-id="' + escapeHtml(sheet.id) + '" title="Duplica">⧉</button>';
    html += '<button class="icon-button" type="button" data-action="delete-technical" data-id="' + escapeHtml(sheet.id) + '" title="Elimina">🗑</button>';
    html += '</div>';
    html += '</div>';
    html += '</div>';
    return html;
  }

  async function handleTechnicalSubmit(event) {
    event.preventDefault();

    var technicalSheet = {
      id: el.technicalId.value || uid("technical"),
      createdAt: new Date().toISOString()
    };

    // Get existing sheet if editing
    var existingSheet = state.technicalSheets.find(function (sheet) { return sheet.id === technicalSheet.id; });

    for (var sIdx = 0; sIdx < TECHNICAL_SECTIONS.length; sIdx++) {
      var section = TECHNICAL_SECTIONS[sIdx];
      for (var fIdx = 0; fIdx < section.fields.length; fIdx++) {
        var field = section.fields[fIdx];
        var element = el[field.id];
        
        if (!element) {
          technicalSheet[field.id] = existingSheet && existingSheet[field.id] ? existingSheet[field.id] : "";
          continue;
        }
        
        if (field.type === "file") {
          // Handle file uploads
          if (element.files && element.files.length > 0) {
            var fileList = [];
            for (var i = 0; i < element.files.length; i++) {
              var file = element.files[i];
              var reader = new FileReader();
              fileList.push({
                name: file.name,
                type: file.type,
                size: file.size,
                data: await new Promise(function(resolve) {
                  reader.onload = function(e) { resolve(e.target.result); };
                  reader.readAsDataURL(file);
                })
              });
            }
            technicalSheet[field.id] = JSON.stringify(fileList);
          } else {
            // No new files, keep existing ones
            technicalSheet[field.id] = existingSheet && existingSheet[field.id] ? existingSheet[field.id] : "";
          }
        } else {
          technicalSheet[field.id] = element.value.trim();
        }
      }
    }

    var existingIndex = state.technicalSheets.findIndex(function (sheet) { return sheet.id === technicalSheet.id; });
    if (existingIndex >= 0) {
      state.technicalSheets[existingIndex] = technicalSheet;
    } else {
      state.technicalSheets.push(technicalSheet);
    }

    await state.storage.put("technicalSheets", technicalSheet);
    try {
      state.technicalSheets = (await state.storage.all("technicalSheets")).map(normalizeTechnicalSheet);
    } catch (err) {
      console.warn('Impossibile ricaricare schede tecniche dopo il salvataggio', err);
    }
    resetTechnicalForm();
    toggleTechnicalForm(false);
    renderAll();
  }

  function handleTechnicalListClick(event) {
    var button = event.target.closest('[data-action]');
    if (!button) {
      return;
    }

    var action = button.dataset.action;
    var technicalId = button.dataset.id;

    if (action === "edit-technical") {
      openTechnicalForm(technicalId);
    } else if (action === "duplicate-technical") {
      duplicateTechnicalSheet(technicalId);
    } else if (action === "delete-technical") {
      deleteTechnicalSheet(technicalId);
    } else if (action === "preview-technical") {
      previewTechnicalById(technicalId);
    }
  }

  async function duplicateTechnicalSheet(technicalId) {
    var technicalSheet = state.technicalSheets.find(function (sheet) { return sheet.id === technicalId; });
    if (!technicalSheet) {
      return;
    }

    var duplicatedSheet = Object.assign({}, technicalSheet, {
      id: uid("technical"),
      createdAt: new Date().toISOString(),
      technicalTitle: (technicalSheet.technicalTitle || "Scheda tecnica") + " - copia"
    });

    state.technicalSheets.push(duplicatedSheet);
    await state.storage.put("technicalSheets", duplicatedSheet);

    try {
      state.technicalSheets = (await state.storage.all("technicalSheets")).map(normalizeTechnicalSheet);
    } catch (err) {
      console.warn('Impossibile ricaricare schede tecniche dopo la duplicazione', err);
    }

    renderTechnicalSheets();
  }

  async function deleteTechnicalSheet(technicalId) {
    if (!confirm("Eliminare questa scheda tecnica?")) {
      return;
    }
    try {
      await state.storage.delete("technicalSheets", technicalId);
    } catch (err) {
      console.warn('Errore eliminazione scheda tecnica dallo storage', err);
    }
    state.technicalSheets = state.technicalSheets.filter(function (sheet) { return sheet.id !== technicalId; });
    renderTechnicalSheets();
  }

  function previewTechnicalById(technicalId) {
    var technicalSheet = state.technicalSheets.find(function (sheet) { return sheet.id === technicalId; });
    if (technicalSheet) {
      generateTechnicalPreview(technicalSheet);
    }
  }

  async function previewTechnical() {
    var technicalSheet = {
      id: el.technicalId.value || uid("technical"),
      createdAt: new Date().toISOString()
    };
    
    for (var sIdx = 0; sIdx < TECHNICAL_SECTIONS.length; sIdx++) {
      var section = TECHNICAL_SECTIONS[sIdx];
      for (var fIdx = 0; fIdx < section.fields.length; fIdx++) {
        var field = section.fields[fIdx];
        var element = el[field.id];
        
        if (!element) {
          technicalSheet[field.id] = "";
          continue;
        }
        
        if (field.type === "file") {
          if (element.files && element.files.length > 0) {
            var fileList = [];
            for (var i = 0; i < element.files.length; i++) {
              var file = element.files[i];
              var reader = new FileReader();
              fileList.push({
                name: file.name,
                type: file.type,
                size: file.size,
                data: await new Promise(function(resolve) {
                  reader.onload = function(e) { resolve(e.target.result); };
                  reader.readAsDataURL(file);
                })
              });
            }
            technicalSheet[field.id] = JSON.stringify(fileList);
          } else {
            technicalSheet[field.id] = "";
          }
        } else {
          technicalSheet[field.id] = element.value.trim();
        }
      }
    }
    
    generateTechnicalPreview(technicalSheet);
  }

  function generateTechnicalPreview(technicalSheet) {
    var today = new Date();
    var dateStr = formatDateDmy(today);

    function renderField(field) {
      var value = technicalSheet[field.id] || "";
      if (!value) {
        return "";
      }
      
      if (field.type === "file") {
        // Handle file display
        var files = [];
        try {
          files = JSON.parse(value);
        } catch (e) {
          return "";
        }
        
        var html = '<div>';
        html += '<strong>' + escapeHtml(field.label.replace(/\s*\([^)]*\)/g, '')) + ':</strong>';
        for (var i = 0; i < files.length; i++) {
          var file = files[i];
          if (file.type.startsWith('image/')) {
            html += '<img src="' + file.data + '" style="max-width: 100%; margin: 10px 0; border: 1px solid #ccc;">';
          } else if (file.type === 'application/pdf') {
            html += '<p><strong>' + escapeHtml(file.name) + '</strong></p>';
            html += '<iframe src="' + file.data + '" style="width:100%; min-height:480px; margin: 10px 0; border: 1px solid #ccc;" frameborder="0"></iframe>';
            html += '<p><a href="' + file.data + '" target="_blank">Apri PDF in una nuova scheda</a></p>';
          } else {
            html += '<p>📎 ' + escapeHtml(file.name) + ' (' + (file.size / 1024).toFixed(1) + ' KB)</p>';
          }
        }
        html += '</div>';
        return '<div style="margin: 10px 0;">' + html + '</div>';
      } else {
        var cleanLabel = field.label.replace(/\s*\([^)]*\)/g, '');
        return '<p><strong>' + escapeHtml(cleanLabel) + ':</strong> ' + escapeHtml(value).replace(/\n/g, '<br>') + '</p>';
      }
    }

    var html = '<div class="request-document" id="technicalDocument">';
    html += '<div class="request-print-logo"><img src="logo.png" alt="Logo Ufficio Allestimenti" onerror="this.style.display=\'none\'"></div>';
    html += '<div class="document-header">';
    var title = 'Scheda Tecnica';
    if (technicalSheet.technicalTitle) {
      title += ' - ' + technicalSheet.technicalTitle;
    }
    html += '<h2>' + escapeHtml(title) + '</h2>';
    html += '<div class="document-date">Data: ' + escapeHtml(dateStr) + '</div>';
    html += '</div>';

    TECHNICAL_SECTIONS.forEach(function (section) {
      var sectionContent = '';
      section.fields.forEach(function (field) {
        sectionContent += renderField(field);
      });
      if (sectionContent) {
        html += '<div class="document-section">';
        html += '<h3>' + escapeHtml(section.heading) + '</h3>';
        html += sectionContent;
        html += '</div>';
      }
    });

    html += '</div>';

    el.technicalPreviewBody.innerHTML = html;
    el.technicalPreviewModal.classList.remove("hidden");
  }

  function printTechnical() {
    var technicalDoc = document.getElementById("technicalDocument");
    if (!technicalDoc) {
      alert("Nessun documento da stampare");
      return;
    }

    var printWindow = window.open("", "", "width=800,height=600");
    printWindow.document.write("<!DOCTYPE html><html><head><meta charset='utf-8'>");
    printWindow.document.write("<title>Stampa Scheda Tecnica</title>");
    printWindow.document.write("<base href='" + document.location.href + "'>");
    printWindow.document.write("<style>");
    printWindow.document.write("body { font-family: Arial, sans-serif; margin: 0; line-height: 1.6; padding: 6mm 10mm 10mm; }");
    printWindow.document.write(".request-document { max-width: 800px; margin: 0 auto; }");
    printWindow.document.write(".document-header { border-bottom: 2px solid #333; padding-bottom: 20px; margin-bottom: 30px; text-align: center; }");
    printWindow.document.write(".document-header h2 { margin: 0 0 10px 0; font-size: 24px; }");
    printWindow.document.write(".document-date { font-size: 12px; color: #666; }");
    printWindow.document.write(".document-section { margin-bottom: 25px; }");
    printWindow.document.write(".document-section h3 { border-bottom: 1px solid #ddd; padding-bottom: 5px; margin-bottom: 10px; font-size: 14px; text-transform: uppercase; }");
    printWindow.document.write(".document-section p { margin: 5px 0; font-size: 12px; }");
    printWindow.document.write(".document-section strong { font-weight: bold; }");
    printWindow.document.write(".document-section img, .document-section iframe, .document-section object { max-width: 100%; width: 100%; min-height: 320px; height: auto; margin: 10px 0; border: 1px solid #ccc; page-break-inside: avoid; }");
    printWindow.document.write(".document-section div { margin: 10px 0; }");
    printWindow.document.write(".document-section a { color: #0066cc; text-decoration: none; }");
    printWindow.document.write(".request-print-logo { display: flex; justify-content: center; margin: 2mm 0 10px; }");
    printWindow.document.write(".request-print-logo img { max-width: 50px; max-height: 40px; width: auto; height: auto; display: block; object-fit: contain; }");
    printWindow.document.write("@page { size: A4; margin: 10mm; @top-left { content: none; } @top-center { content: none; } @top-right { content: none; } @bottom-left { content: none; } @bottom-center { content: none; } @bottom-right { content: none; } }");
    printWindow.document.write("@media print { ");
    printWindow.document.write("html { margin: 0; padding: 0; }");
    printWindow.document.write("body { margin: 0; padding: 6mm 10mm 10mm; background: #fff !important; color: #000 !important; }");
    printWindow.document.write(".document-section img, .document-section iframe, .document-section object { page-break-inside: avoid; }");
    printWindow.document.write("* { -webkit-print-color-adjust: exact; print-color-adjust: exact; }");
    printWindow.document.write("}");
    printWindow.document.write("</style></head><body>");
    printWindow.document.write(technicalDoc.innerHTML);
    printWindow.document.write("</body></html>");
    printWindow.document.close();

    setTimeout(function () {
      printWindow.print();
      printWindow.close();
    }, 250);
  }

  function copyPreviewToClipboard(previewBodyId) {
    var container = document.getElementById(previewBodyId);
    if (!container) {
      alert("Anteprima non disponibile");
      return;
    }
    var text = container.innerText.trim();
    if (!text) {
      alert("Nessun contenuto da copiare");
      return;
    }
    navigator.clipboard.writeText(text).then(function () {
      alert("Appunti copiati negli appunti");
    }).catch(function () {
      alert("Impossibile copiare negli appunti. Prova a farlo manualmente.");
    });
  }

  async function addNote() {
    if (!el.noteText) return;
    var text = el.noteText.value.trim();
    if (!text) {
      alert("Inserisci un testo per l'appunto");
      return;
    }
    var note = {
      id: uid("note"),
      text: text,
      createdAt: new Date().toISOString()
    };
    try {
      await state.storage.put("notes", note);
      state.notes = (await state.storage.all("notes")).map(normalizeNote);
      el.noteText.value = "";
      renderNotes();
    } catch (err) {
      console.warn('Impossibile salvare appunto', err);
      alert('Errore salvataggio appunto');
    }
  }

  async function deleteNote(noteId) {
    if (!confirm('Eliminare questo appunto?')) return;
    try {
      await state.storage.delete('notes', noteId);
      state.notes = (await state.storage.all('notes')).map(normalizeNote);
      renderNotes();
    } catch (err) {
      console.warn('Errore eliminazione appunto', err);
    }
  }

  function renderNotes() {
    if (!el.notesList) return;
    var notes = Array.isArray(state.notes) ? state.notes.slice().reverse() : [];
    if (!notes.length) {
      el.notesList.innerHTML = '<div class="empty-state">Nessun appunto salvato.</div>';
      return;
    }
    var html = notes.map(function(n) {
      var dt = new Date(n.createdAt).toLocaleString();
      return '<div class="note-item"><div><div class="note-text">' + escapeHtml(n.text) + '</div><div class="note-meta">' + escapeHtml(dt) + '</div></div><div><button class="button button-muted" type="button" data-note-delete="' + escapeHtml(n.id) + '">Elimina</button></div></div>';
    }).join('');
    el.notesList.innerHTML = html;
  }

  // delegate delete clicks for notes
  document.addEventListener('click', function(e) {
    var btn = e.target.closest('[data-note-delete]');
    if (btn) {
      var id = btn.getAttribute('data-note-delete');
      deleteNote(id);
    }
  });

  function normalizeTechnicalSheet(technicalSheet) {
    var normalized = {
      id: technicalSheet.id || uid("technical"),
      createdAt: technicalSheet.createdAt || new Date().toISOString()
    };
    TECHNICAL_SECTIONS.forEach(function (section) {
      section.fields.forEach(function (field) {
        normalized[field.id] = technicalSheet[field.id] || "";
      });
    });
    return normalized;
  }

  function normalizeNote(note) {
    return {
      id: note.id || note._id || uid("note"),
      text: note.text || note.note || "",
      createdAt: note.createdAt || new Date().toISOString()
    };
  }

  // Persist main state stores to storage
  async function saveData() {
    if (!state.storage) return;
    var stores = ["shows", "events", "resources", "rooms", "unavailability", "contacts", "quotes", "requests", "technicalSheets", "notes"];
    try {
      for (var i = 0; i < stores.length; i += 1) {
        var name = stores[i];
        var list = Array.isArray(state[name]) ? state[name] : [];
        for (var j = 0; j < list.length; j += 1) {
          await state.storage.put(name, list[j]);
        }
      }
    } catch (err) {
      console.warn('Impossibile salvare i dati:', err);
    }
  }

  function populateRequestQuoteOptions() {
    if (!el.requestQuote) return;
    var quoteOptions = state.quotes.map(function (quote) {
      var displayName = quote.name || quote.fileName || "Preventivo";
      return '<option value="' + escapeHtml(quote.id) + '">' + escapeHtml(displayName) + '</option>';
    }).join("");
    el.requestQuote.innerHTML = '<option value="">Nessun preventivo</option>' + quoteOptions;
  }

  function handleRequestQuoteFileUpload(event) {
    var file = event.target.files[0];
    if (!file) {
      return;
    }

    var maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) {
      window.alert("Il file è troppo grande. Dimensione massima: 10 MB");
      el.requestQuoteFile.value = "";
      return;
    }

    var reader = new FileReader();
    reader.onload = function (e) {
      state.requestDraft.quoteFileName = file.name;
      state.requestDraft.quoteFileData = e.target.result;
      renderRequestQuotePreview();
    };
    reader.readAsDataURL(file);
  }

  function renderRequestQuotePreview() {
    if (!el.requestQuotePreview) {
      return;
    }

    var fileName = state.requestDraft.quoteFileName || "";
    if (!fileName) {
      el.requestQuotePreview.innerHTML = "";
      return;
    }

    var html = '<div class="file-preview">' +
      '<div class="preview-item">' +
        '<span class="file-icon">📎</span>' +
        '<span class="file-name">' + escapeHtml(fileName) + '</span>' +
        '<button class="button button-danger button-icon" type="button" id="removeRequestQuoteFile" aria-label="Rimuovi preventivo" title="Rimuovi preventivo">' +
          '<svg class="trash-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
            '<path d="M9 3h6l1 2h5v2H3V5h5l1-2zm1 6h2v9h-2V9zm4 0h2v9h-2V9zM6 9h12l-1 12H7L6 9z"></path>' +
          '</svg>' +
        '</button>' +
      '</div>' +
    '</div>';
    el.requestQuotePreview.innerHTML = html;

    var removeButton = document.getElementById("removeRequestQuoteFile");
    if (removeButton) {
      removeButton.addEventListener("click", function () {
        state.requestDraft.quoteFileName = "";
        state.requestDraft.quoteFileData = "";
        if (el.requestQuoteFile) {
          el.requestQuoteFile.value = "";
        }
        renderRequestQuotePreview();
      });
    }
  }

  function previewRequestById(requestId) {
    var request = state.requests.find(function (r) { return r.id === requestId; });
    if (request) {
      generateRequestPreview(request, {
        includeQuote: el.requestPreviewIncludeQuote ? el.requestPreviewIncludeQuote.checked : false
      });
    }
  }

  function previewRequest() {
    var type = el.requestType.value.trim();
    var description = el.requestDescription.value.trim();

    if (!type || !description) {
      alert("Completa il tipo e la descrizione della richiesta");
      return;
    }

    var additionalSignatures = [];
    if (el.requestAdditionalSignature1 && el.requestAdditionalSignature1.value.trim()) {
      additionalSignatures.push(el.requestAdditionalSignature1.value.trim());
    }
    if (el.requestAdditionalSignature2 && el.requestAdditionalSignature2.value.trim()) {
      additionalSignatures.push(el.requestAdditionalSignature2.value.trim());
    }
    if (el.requestAdditionalSignature3 && el.requestAdditionalSignature3.value.trim()) {
      additionalSignatures.push(el.requestAdditionalSignature3.value.trim());
    }

    var request = {
      id: el.requestId.value || uid("request"),
      type: type,
      number: el.requestNumber.value.trim(),
      title: el.requestTitle ? el.requestTitle.value.trim() : "",
      requester: el.requestRequester ? el.requestRequester.value.trim() : "",
      office: el.requestOffice ? el.requestOffice.value.trim() : "",
      date: el.requestDate.value,
      supplier: el.requestSupplier.value.trim(),
      contact: el.requestContact.value.trim(),
      manager: el.requestManager ? el.requestManager.value.trim() : "",
      phone: el.requestPhone.value.trim(),
      email: el.requestEmail.value.trim(),
      description: description,
      amount: Number(el.requestAmount.value) || 0,
      notes: el.requestNotes.value.trim(),
      additionalSignatures: additionalSignatures,
      quoteId: el.requestQuote ? el.requestQuote.value : "",
      createdAt: new Date().toISOString()
    };

    generateRequestPreview(request, {
      includeQuote: el.requestPreviewIncludeQuote ? el.requestPreviewIncludeQuote.checked : false
    });
  }

  function generateRequestPreview(request, options) {
    var typeLabels = {
      "acquisto": "Richiesta di Acquisto",
      "preventivo": "Richiesta di Preventivo",
      "gare": "Richiesta per Gare d'Appalto",
      "noleggio": "Richiesta di Noleggio",
      "trasporto": "Richiesta di Trasporto",
      "servizio": "Richiesta di Servizio"
    };

    currentRequestPreviewRequest = request;
    var typeTitle = typeLabels[request.type] || request.type;
    var today = new Date();
    var dateStr = formatDateDmy(today);
    var requester = request.requester || request.contact || request.manager || "";
    var requestingOffice = request.office || "";
    var includeQuote = !!(options && options.includeQuote);
    var attachedQuote = request.quoteId ? state.quotes.find(function (q) { return q.id === request.quoteId; }) : null;

    if (el.requestPreviewIncludeQuote) {
      el.requestPreviewIncludeQuote.checked = includeQuote && !!attachedQuote;
      el.requestPreviewIncludeQuote.disabled = !attachedQuote;
    }

    var html = '<div class="request-document" id="requestDocument">';
    html += '<div class="request-print-logo"><img src="logo.png" alt="Logo Ufficio Allestimenti" onerror="this.style.display=\'none\'"></div>';
    html += '<div class="document-header">';
    html += '<h2>' + escapeHtml(typeTitle) + '</h2>';
    html += '<div class="document-date">Data: ' + escapeHtml(dateStr) + '</div>';
    html += '<div class="document-meta-line"><strong>Numero richiesta:</strong> ' + escapeHtml(request.number || "Senza numero") + '</div>';
    html += '<div class="document-meta-line"><strong>Richiedente:</strong> ' + escapeHtml(requester || "-") + '</div>';
    html += '<div class="document-meta-line"><strong>Ufficio richiedente:</strong> ' + escapeHtml(requestingOffice || "-") + '</div>';
    html += '</div>';

    html += '<div class="document-section">';
    html += '<h3>Riferimento</h3>';
    if (request.title) {
      html += '<p><strong>Titolo richiesta:</strong> ' + escapeHtml(request.title) + '</p>';
    }
    html += '<p><strong>Data richiesta:</strong> ' + escapeHtml(formatDateInputValue(request.date)) + '</p>';
    html += '</div>';

    if (request.supplier || request.contact || request.phone || request.email) {
      html += '<div class="document-section">';
      html += '<h3>Destinatario / Fornitore</h3>';
      if (request.supplier) {
        html += '<p><strong>Ditta:</strong> ' + escapeHtml(request.supplier) + '</p>';
      }
      if (request.contact) {
        html += '<p><strong>Contatto:</strong> ' + escapeHtml(request.contact) + '</p>';
      }
      if (request.phone) {
        html += '<p><strong>Telefono:</strong> ' + escapeHtml(request.phone) + '</p>';
      }
      if (request.email) {
        html += '<p><strong>Email:</strong> ' + escapeHtml(request.email) + '</p>';
      }
      html += '</div>';
    }

    html += '<div class="document-section">';
    html += '<h3>Descrizione Richiesta</h3>';
    html += '<p>' + escapeHtml(request.description).replace(/\n/g, '<br>') + '</p>';
    html += '</div>';

    if (request.amount > 0) {
      html += '<div class="document-section">';
      html += '<h3>Importo</h3>';
      html += '<p><strong>Importo stimato:</strong> ' + formatEuro(request.amount) + '</p>';
      html += '</div>';
    }

    if (request.notes) {
      html += '<div class="document-section">';
      html += '<h3>Note Aggiuntive</h3>';
      html += '<p>' + escapeHtml(request.notes).replace(/\n/g, '<br>') + '</p>';
      html += '</div>';
    }

    if (includeQuote && attachedQuote) {
      html += '<div class="document-section">';
      html += '<h3>Preventivo allegato</h3>';
      html += '<p><strong>Titolo:</strong> ' + escapeHtml(attachedQuote.name || attachedQuote.reference || "Preventivo") + '</p>';
      if (attachedQuote.fileName) {
        html += '<p><strong>File:</strong> ' + escapeHtml(attachedQuote.fileName) + '</p>';
      }
      if (attachedQuote.notes) {
        html += '<p><strong>Note:</strong> ' + escapeHtml(attachedQuote.notes).replace(/\n/g, '<br>') + '</p>';
      }
      html += '</div>';
    }

    html += '<div class="document-footer">';
    html += '<div class="signature-columns">';
    html += '<div class="signature-block">';
    html += '<div class="signature-label">Firma dirigente</div>';
    html += '<div class="signature-label">' + (request.manager ? escapeHtml(request.manager) : '') + '</div>';
    html += '<div class="signature-line">_____________________</div>';
    html += '</div>';
    if (Array.isArray(request.additionalSignatures) && request.additionalSignatures.length) {
      request.additionalSignatures.forEach(function (sig) {
        html += '<div class="signature-block">';
        html += '<div class="signature-label">' + escapeHtml(sig) + '</div>';
        html += '<div class="signature-line">_____________________</div>';
        html += '</div>';
      });
    }

    html += '</div>';
    html += '</div>';

    el.requestPreviewBody.innerHTML = html;
    el.requestPreviewModal.classList.remove("hidden");
  }

  function printRequest() {
    var requestDoc = document.getElementById("requestDocument");
    if (!requestDoc) {
      alert("Nessun documento da stampare");
      return;
    }

    var printWindow = window.open("", "", "width=800,height=600");
    printWindow.document.write("<!DOCTYPE html><html><head><meta charset='utf-8'>");
    printWindow.document.write("<title>Stampa Richiesta</title>");
    printWindow.document.write("<base href='" + document.location.href + "'>");
    printWindow.document.write("<style>");
    printWindow.document.write("body { font-family: Arial, sans-serif; margin: 0; line-height: 1.6; padding: 6mm 10mm 10mm; }");
    printWindow.document.write(".request-document { max-width: 800px; margin: 0 auto; }");
    printWindow.document.write(".document-header { border-bottom: 2px solid #333; padding-bottom: 20px; margin-bottom: 30px; text-align: center; }");
    printWindow.document.write(".document-header h2 { margin: 0 0 10px 0; font-size: 24px; }");
    printWindow.document.write(".document-date { font-size: 12px; color: #666; }");
    printWindow.document.write(".document-meta-line { font-size: 12px; margin-top: 4px; }");
    printWindow.document.write(".document-section { margin-bottom: 25px; }");
    printWindow.document.write(".document-section h3 { border-bottom: 1px solid #ddd; padding-bottom: 5px; margin-bottom: 10px; font-size: 14px; text-transform: uppercase; }");
    printWindow.document.write(".document-section p { margin: 5px 0; font-size: 12px; }");
    printWindow.document.write(".document-section strong { font-weight: bold; }");
    printWindow.document.write(".document-footer { margin-top: 50px; padding-top: 30px; border-top: 1px solid #ddd; }");
    printWindow.document.write(".signature-columns { display: flex; justify-content: space-between; gap: 40px; }");
    printWindow.document.write(".signature-block { display: flex; flex-direction: column; align-items: center; gap: 5px; width: 45%; }");
    printWindow.document.write(".signature-line { width: 200px; border-bottom: 1px solid #000; height: 20px; }");
    printWindow.document.write(".signature-label { font-size: 11px; text-align: center; }");
    printWindow.document.write(".request-print-logo { display: flex; justify-content: center; margin: 2mm 0 10px; }");
    printWindow.document.write(".request-print-logo img { max-width: 50px; max-height: 40px; width: auto; height: auto; display: block; object-fit: contain; }");
    printWindow.document.write("@page { size: A4; margin: 10mm; @top-left { content: none; } @top-center { content: none; } @top-right { content: none; } @bottom-left { content: none; } @bottom-center { content: none; } @bottom-right { content: none; } }");
    printWindow.document.write("@media print { body { margin: 0; padding: 6mm 10mm 10mm; background: #fff !important; color: #000 !important; } }");
    printWindow.document.write("</style></head><body>");
    printWindow.document.write(requestDoc.innerHTML);
    printWindow.document.write("</body></html>");
    printWindow.document.close();

    setTimeout(function () {
      printWindow.print();
      printWindow.close();
    }, 250);
  }

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('service-worker.js').then(function (registration) {
        console.log('Service worker registrato con successo:', registration.scope);
      }).catch(function (error) {
        console.warn('Registrazione service worker fallita:', error);
      });
    });
  }
})();
