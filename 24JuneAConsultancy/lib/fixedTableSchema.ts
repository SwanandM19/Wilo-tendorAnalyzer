// lib/fixedTableSchema.ts

export type FieldDefinition = {
  key: string;
  label: string;
  section: string;
  required: boolean;
  searchHint: string;
};

// Fields outside the "General" section may carry more than one distinct
// value in a source document (e.g. separate duty/standby pump items). Those
// fields are allowed to split into tag1/tag2/tag3 rows instead of being
// merged into one value — "General" (client/project details) never splits.
export const GENERAL_SECTION = "General";
export const isTaggableField = (f: FieldDefinition) =>
  f.section !== GENERAL_SECTION;

// A taggable field's common value (fieldKey) and its per-item tag1/tag2/tag3
// values are independent — a field counts as "found" if ANY of them are
// present, not just the common value. Used for missing-field checks and
// found/status badges on both the API and UI side.
export const hasFieldValue = (
  fields: Record<string, string>,
  key: string
): boolean => {
  if ((fields[key] ?? "Not found") !== "Not found") return true;
  return (["__tag1", "__tag2", "__tag3"] as const).some((suffix) => {
    const v = fields[`${key}${suffix}`];
    return !!v && v !== "Not found";
  });
};

// ─────────────────────────────────────────────────────────────────────────────
// BSC – HVAC SCHEMA
// ─────────────────────────────────────────────────────────────────────────────

export const BSC_HVAC_SCHEMA: FieldDefinition[] = [

  // ── GENERAL ───────────────────────────────────────────────────────────────
  { key: "end_user",                  label: "End User Name / End User / Client Name",                          section: "General",                    required: true,  searchHint: "BOQ/Tender Specification" },
  { key: "hvac_contractor",           label: "HVAC Contractor",                                                 section: "General",                    required: false, searchHint: "BOQ/Tender Specification" },
  { key: "hvac_consultant",           label: "HVAC Consultant / Consultant",                                    section: "General",                    required: false, searchHint: "BOQ/Tender Specification" },
  { key: "project_name",              label: "Project Name",                                                    section: "General",                    required: true,  searchHint: "BOQ/Tender Specification" },
  { key: "project_location",          label: "Project Location",                                                section: "General",                    required: true,  searchHint: "BOQ/Tender Specification" },
  { key: "altitude",                  label: "Altitude from Sea Level / Altitude",                              section: "General",                    required: false, searchHint: "BOQ/Tender Specification" },
  { key: "ambient_temperature",       label: "Ambient Temperature",                                             section: "General",                    required: false, searchHint: "BOQ/Tender Specification" },
  { key: "item_tag_name",             label: "Item Number or Tag Name / Item Number / Tag Name",                section: "General",                    required: true,  searchHint: "BOQ/Tender Specification" },

  // ── SYSTEM OPERATING CONDITION ────────────────────────────────────────────
  { key: "primary_variable",          label: "Primary Variable",                                                section: "System Operating Condition", required: true,  searchHint: "BOQ/Tender Specification" },
  { key: "secondary_variable",        label: "Secondary Variable",                                              section: "System Operating Condition", required: true,  searchHint: "BOQ/Tender Specification" },
  { key: "tertiary_variable",         label: "Tertiary Variable",                                               section: "System Operating Condition", required: true,  searchHint: "BOQ/Tender Specification" },
  { key: "primary_variable_sensorless", label: "Primary Variable Sensorless",                                   section: "System Operating Condition", required: true,  searchHint: "BOQ/Tender Specification" },

  // ── OPERATING CONDITIONS ──────────────────────────────────────────────────
  { key: "pump_type_vertical_inline", label: "Vertical Single Stage In-Line",                                   section: "Operating Conditions",       required: true,  searchHint: "BOQ/Tender Specification" },
  { key: "pump_type_end_suction",     label: "End Suction / Type of Pump (End Suction/Multistage/VT/VS etc.)", section: "Operating Conditions",       required: true,  searchHint: "BOQ/Tender Specification" },
  { key: "pump_type_split_case",      label: "Horizontal Split Case",                                           section: "Operating Conditions",       required: true,  searchHint: "BOQ/Tender Specification" },
  { key: "pump_type_monobloc",        label: "Monobloc",                                                        section: "Operating Conditions",       required: true,  searchHint: "BOQ/Tender Specification" },
  { key: "qty_working_standby",       label: "Qty - Working / Assist or Standby / Qty - Total / Standby / Working", section: "Operating Conditions", required: true,  searchHint: "BOQ/Tender Specification" },
  { key: "fluid_handled",             label: "Pump Fluid - Clear Water / Glycol-Water Mix / Fluid Handled / Liquid Handled", section: "Operating Conditions", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "fluid_temperature",         label: "Temperature - Deg C / Fluid Temperature (Deg C)",                 section: "Operating Conditions",       required: true,  searchHint: "BOQ/Tender Specification" },
  { key: "rated_flow",                label: "Rated Flow : Usgpm / m3/hr / LPM / Rated Flow / Design Flow (m3/hr) / Capacity", section: "Operating Conditions",  required: true,  searchHint: "BOQ/Tender Specification" },
  { key: "rated_head",                label: "Rated Head : m / bar / Rated Head / Design Head / Differential Head (for close loop system)", section: "Operating Conditions", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "suction_pressure",          label: "Suction Pressure kg/cm2 or Bar / Suction Pressure",               section: "Operating Conditions",       required: true,  searchHint: "BOQ/Tender Specification" },
  { key: "no_of_zones_dpt",           label: "No. of Zones / No. of DPT",                                       section: "Operating Conditions",       required: true,  searchHint: "BOQ/Tender Specification" },

  // ── MECHANICAL ────────────────────────────────────────────────────────────
  { key: "moc_casing",                label: "Casing MOC / MOC - Casing",                                       section: "Mechanical",                 required: true,  searchHint: "BOQ/Tender Specification" },
  { key: "moc_shaft",                 label: "Shaft MOC / MOC - Shaft",                                         section: "Mechanical",                 required: true,  searchHint: "BOQ/Tender Specification" },
  { key: "moc_sleeve",                label: "Sleeve MOC / MOC - Sleeve",                                       section: "Mechanical",                 required: true,  searchHint: "BOQ/Tender Specification" },
  { key: "seal_type",                 label: "Sealing Type - Gland Packing / Mechanical Seal / Gland Packing or Mechanical Seal", section: "Mechanical", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "mechanical_seal_pressure",  label: "Mechanical Seal Working Pressure / Mechanical Seal Specific Requirement", section: "Mechanical",        required: true,  searchHint: "BOQ/Tender Specification" },
  { key: "pump_min_efficiency",       label: "Pump Minimum Efficiency Any Criteria / Pump Minimum Efficiency Criteria", section: "Mechanical",         required: false, searchHint: "BOQ/Tender Specification" },
  { key: "speed_restriction",         label: "Speed in RPM or No. of Pole / Speed Restriction",                  section: "Mechanical",                 required: true,  searchHint: "BOQ/Tender Specification" },
  { key: "bep_flow_restriction",      label: "BEP (Best Efficiency Point) Flow Zone % Requirement / BEP Flow Zone % Restriction", section: "Mechanical", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "mawp",                      label: "MAWP (Maximum Allowable Working Pressure) / Pump Design Pressure",  section: "Mechanical",                 required: false, searchHint: "BOQ/Tender Specification" },
  { key: "hydrotest_pressure",        label: "Hydrotest Pressure Requirement",                                   section: "Mechanical",                 required: true,  searchHint: "BOQ/Tender Specification" },
  { key: "parallel_operation",        label: "Parallel Operation Yes or No",                                     section: "Mechanical",                 required: true,  searchHint: "BOQ/Tender Specification" },
  { key: "existing_pumps_parallel",   label: "Existing Pumps - Parallel Operation (for replacement job)",        section: "Mechanical",                 required: false, searchHint: "BOQ/Tender Specification" },
  { key: "existing_foundations",      label: "Existing Pump Foundations Details (for replacement job)",          section: "Mechanical",                 required: false, searchHint: "BOQ/Tender Specification" },
  { key: "pump_design_standard",      label: "Pump Design Standard or Applicable Code",                          section: "Mechanical",                 required: true,  searchHint: "BOQ/Tender Specification" },
  { key: "pump_testing_standard",     label: "Pump Testing Standard",                                           section: "Mechanical",                 required: true,  searchHint: "BOQ/Tender Specification" },
  { key: "noise_limit",               label: "Any Noise Limit or Standard",                                     section: "Mechanical",                 required: false, searchHint: "BOQ/Tender Specification" },
  { key: "vibration_limit",           label: "Any Vibration Limit or Standard",                                 section: "Mechanical",                 required: false, searchHint: "BOQ/Tender Specification" },
  { key: "insulated_bearing",         label: "Insulated Bearing Requirement",                                   section: "Mechanical",                 required: false, searchHint: "BOQ/Tender Specification" },
  { key: "bearing_life",              label: "Bearing Life Requirement / Bearing Life Requirement (L10 hours)",  section: "Mechanical",                 required: false, searchHint: "BOQ/Tender Specification" },
  { key: "coating_required",          label: "Coating Requirement for Casings and Impeller / Any Coating Required (Pump/Casing/Impeller)", section: "Mechanical", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "air_vent_valve",            label: "Air Vent Valve",                                                   section: "Mechanical",                 required: false, searchHint: "BOQ/Tender Specification" },
  { key: "grease_lubricators",        label: "No. of Grease Lubricators or Nipples / Bearing Lubrication (Grease or Oil)", section: "Mechanical",     required: false, searchHint: "BOQ/Tender Specification" },
  { key: "pump_installation_type",    label: "Pump Installation on Pipe Support / No Requirement of Foundation / Concrete Foundation", section: "Mechanical", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "pump_alignment_criteria",   label: "Pump Alignment Criteria",                                         section: "Mechanical",                 required: false, searchHint: "BOQ/Tender Specification" },
  { key: "base_plate",                label: "Base Plate / Base Frame / Special Anti-Corrosion Coating or CED", section: "Mechanical",                 required: true,  searchHint: "BOQ/Tender Specification" },
  { key: "companion_flanges",         label: "Companion Flanges Details / Companion Flanges",                   section: "Mechanical",                 required: false, searchHint: "BOQ/Tender Specification" },
  { key: "foundation_bolts",          label: "Foundation Bolts Details / Foundation Bolts",                     section: "Mechanical",                 required: true,  searchHint: "BOQ/Tender Specification" },
  { key: "coupling_type",             label: "Coupling Details / Coupling Type / Coupling Guard",               section: "Mechanical",                 required: true,  searchHint: "BOQ/Tender Specification" },

  // ── INSTRUMENTATION ───────────────────────────────────────────────────────
  { key: "digital_flow_meter",        label: "Digital Flow Meter",                                              section: "Instrumentation",            required: false, searchHint: "BOQ/Tender Specification" },
  { key: "pump_btd",                  label: "Bearing Temperature Detector (BTD) / Pump RTDs / BTDs",          section: "Instrumentation",            required: false, searchHint: "BOQ/Tender Specification" },
  { key: "ptc_thermistor",            label: "PTC (Positive Temperature Coefficient) Thermistor",               section: "Instrumentation",            required: false, searchHint: "BOQ/Tender Specification" },
  { key: "pump_rtd",                  label: "Resistance Temperature Detector (RTD) / Pump RTDs / BTDs",       section: "Instrumentation",            required: false, searchHint: "BOQ/Tender Specification" },
  { key: "pump_vibration_sensor",     label: "Vibration Sensor for Pump / Pump Vibration Probes / Accelerometers", section: "Instrumentation",        required: false, searchHint: "BOQ/Tender Specification" },
  { key: "motor_vibration_sensor",    label: "Vibration Sensor for Motor / Motor Vibration Probes / Accelerometers", section: "Instrumentation",      required: false, searchHint: "BOQ/Tender Specification" },
  { key: "pump_rtd_btd",              label: "Pump RTDs / BTDs (Instrumentation)",                             section: "Instrumentation",            required: false, searchHint: "BOQ/Tender Specification" },
  { key: "pump_temp_gauge",           label: "Pump Temperature Gauge",                                         section: "Instrumentation",            required: false, searchHint: "BOQ/Tender Specification" },
  { key: "pump_pressure_gauge",       label: "Pressure Gauge - Discharge or Suction / Pump Pressure Gauge (Suction/Discharge)", section: "Instrumentation", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "diff_pressure_transmitter", label: "Differential Pressure Transmitter",                               section: "Instrumentation",            required: false, searchHint: "BOQ/Tender Specification" },
  { key: "pump_vibration_probes",     label: "Vibration Probes / Accelerometers (Pump)",                       section: "Instrumentation",            required: false, searchHint: "BOQ/Tender Specification" },
  { key: "pump_temp_transmitters",    label: "Temperature Transmitters (Pump)",                                 section: "Instrumentation",            required: false, searchHint: "BOQ/Tender Specification" },
  { key: "pump_junction_box",         label: "Junction Box (Pump)",                                            section: "Instrumentation",            required: false, searchHint: "BOQ/Tender Specification" },
  { key: "pump_cables",               label: "Cables (Pump)",                                                   section: "Instrumentation",            required: false, searchHint: "BOQ/Tender Specification" },
  { key: "pump_vms_mcms",             label: "Vibration Monitoring System (VMS) / Machine Control & Monitoring System (MCMS) - Pump", section: "Instrumentation", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "motor_rtd_btd",             label: "Motor RTDs / BTDs",                                              section: "Instrumentation",            required: false, searchHint: "BOQ/Tender Specification" },
  { key: "motor_temp_gauge",          label: "Dial Type Thermometer / Motor Temperature Gauge",                section: "Instrumentation",            required: false, searchHint: "BOQ/Tender Specification" },
  { key: "motor_vibration_probes",    label: "Vibration Probes / Accelerometers (Motor)",                      section: "Instrumentation",            required: false, searchHint: "BOQ/Tender Specification" },
  { key: "motor_temp_transmitters",   label: "Temperature Transmitters (Motor)",                                section: "Instrumentation",            required: false, searchHint: "BOQ/Tender Specification" },
  { key: "space_heater",              label: "Space Heater / Anti Condensation Heater",                        section: "Instrumentation",            required: false, searchHint: "BOQ/Tender Specification" },
  { key: "current_transformers",      label: "Current Transformers (CT)",                                      section: "Instrumentation",            required: false, searchHint: "BOQ/Tender Specification" },
  { key: "motor_junction_box",        label: "Junction Box (Motor)",                                           section: "Instrumentation",            required: false, searchHint: "BOQ/Tender Specification" },
  { key: "motor_cables",              label: "Cables (Motor)",                                                  section: "Instrumentation",            required: false, searchHint: "BOQ/Tender Specification" },
  { key: "motor_vms_mcms",            label: "Vibration Monitoring System (VMS) / MCMS - Motor",               section: "Instrumentation",            required: false, searchHint: "BOQ/Tender Specification" },

  // ── ELECTRICAL - MOTOR ────────────────────────────────────────────────────
  { key: "motor_design_standard",     label: "Motor Design Standard IEC or NEMA / Motor Design Standard (IEC/NEMA/UL/FM)", section: "Electrical",    required: true,  searchHint: "BOQ/Tender Specification" },
  { key: "motor_location",            label: "Location - Indoor / Outdoor / Motor Location - Indoor / Outdoor", section: "Electrical",               required: false, searchHint: "BOQ/Tender Specification" },
  { key: "voltage_freq_phase",        label: "Voltage and Frequency / Phase / Voltage / Frequency / Phase",    section: "Electrical",                 required: true,  searchHint: "BOQ/Tender Specification" },
  { key: "motor_speed_restriction",   label: "Motor Speed Restriction / Speed Restriction",                    section: "Electrical",                 required: false, searchHint: "BOQ/Tender Specification" },
  { key: "motor_overloading",         label: "Motor Overloading or Non-Overloading Details",                   section: "Electrical",                 required: false, searchHint: "BOQ/Tender Specification" },
  { key: "motor_ip_rating",           label: "IP Rating or Explosion Proof Motor Requirement / Motor IP Rating (IP55/IP65/IP21/IP23/Explosion Proof)", section: "Electrical", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "motor_cooling_type",        label: "Cooling Type - TEFC / Motor Cooling Type (TEFC/CACA/TETV/CACW/SPDP)", section: "Electrical",           required: true,  searchHint: "BOQ/Tender Specification" },
  { key: "motor_bearing_type",        label: "Bearing Type (DE / NDE) / Motor Bearing Type (DE/NDE) - Antifriction / Sleeve", section: "Electrical", required: true,  searchHint: "BOQ/Tender Specification" },
  { key: "motor_lubrication",         label: "Lubrication Type / Motor Lubrication Type",                      section: "Electrical",                 required: true,  searchHint: "BOQ/Tender Specification" },
  { key: "motor_efficiency_guarantee",label: "Motor Efficiency at 100% / 75% / 50% / 25% / Motor Efficiency Guarantee", section: "Electrical",       required: false, searchHint: "BOQ/Tender Specification" },
  { key: "power_factor",              label: "Power Factor 100% / 75% / 50% / 25% / Power Factor Guarantee",  section: "Electrical",                 required: false, searchHint: "BOQ/Tender Specification" },
  { key: "efficiency_class",          label: "Efficiency Class",                                               section: "Electrical",                 required: true,  searchHint: "BOQ/Tender Specification" },
  { key: "painting_requirement",      label: "Non-Standard Painting Requirement C3 / C5 / Non-Standard Painting Requirement (C3/C5 etc.)", section: "Electrical", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "approved_makes",            label: "Approved Make List / List of Makes / Approved Makes / List of Makes", section: "Electrical",            required: true,  searchHint: "BOQ/Tender Specification" },
  { key: "temperature_rise_class",    label: "Temperature Rise Class",                                         section: "Electrical",                 required: true,  searchHint: "BOQ/Tender Specification" },
  { key: "insulated_bearing_elec",    label: "Insulated Bearing Requirement (Motor)",                          section: "Electrical",                 required: false, searchHint: "BOQ/Tender Specification" },
  { key: "vpi_requirement",           label: "Vacuum Pressure Impregnation (VPI) Requirement",                 section: "Electrical",                 required: false, searchHint: "BOQ/Tender Specification" },
  { key: "terminal_box_type",         label: "Terminal Box Type - Any Special Requirement",                    section: "Electrical",                 required: false, searchHint: "BOQ/Tender Specification" },
  { key: "motor_canopy",              label: "Motor Canopy Required",                                          section: "Electrical",                 required: false, searchHint: "BOQ/Tender Specification" },
  { key: "motor_noise_level",         label: "Noise Level Restriction / Motor Noise Level Restriction",        section: "Electrical",                 required: false, searchHint: "BOQ/Tender Specification" },

  // ── PLC & LOGIC ───────────────────────────────────────────────────────────
  { key: "plc_ul_listed",             label: "UL Listed Requirement or Any Other Regulation",                   section: "PLC & Logic",                required: false, searchHint: "BOQ/Tender Specification" },
  { key: "plc_pump_flow_surges",      label: "PLC Function - Pump Flow Surges",                                 section: "PLC & Logic",                required: false, searchHint: "BOQ/Tender Specification" },
  { key: "plc_hunting",               label: "PLC Function - Hunting",                                          section: "PLC & Logic",                required: false, searchHint: "BOQ/Tender Specification" },
  { key: "plc_end_of_curve",          label: "PLC Function - End of Curve",                                     section: "PLC & Logic",                required: false, searchHint: "BOQ/Tender Specification" },
  { key: "plc_system_overpressure",   label: "PLC Function - System Over Pressure",                             section: "PLC & Logic",                required: false, searchHint: "BOQ/Tender Specification" },
  { key: "plc_remote_signals",        label: "Capability of Remote Process Variable Signals",                   section: "PLC & Logic",                required: false, searchHint: "BOQ/Tender Specification" },
  { key: "plc_parallel_pumps",        label: "PLC Capability of Controlling No. of Pumps in Parallel",          section: "PLC & Logic",                required: false, searchHint: "BOQ/Tender Specification" },
  { key: "plc_analog_eoc",            label: "PLC Capability of Additional Analog Signal for End of Curve Protection", section: "PLC & Logic",         required: false, searchHint: "BOQ/Tender Specification" },
  { key: "plc_fault_memory",          label: "Memory for No. of Faults",                                        section: "PLC & Logic",                required: false, searchHint: "BOQ/Tender Specification" },
  { key: "plc_display",               label: "Display Capability - No. of Lines / No. of Characters",           section: "PLC & Logic",                required: false, searchHint: "BOQ/Tender Specification" },
  { key: "plc_bas_bms",               label: "Communication Features for BAS / BMS / Building Management System", section: "PLC & Logic",              required: false, searchHint: "BOQ/Tender Specification" },
  { key: "plc_remote_start_stop",     label: "Remote Start and Stop / Read and Write",                          section: "PLC & Logic",                required: false, searchHint: "BOQ/Tender Specification" },
  { key: "plc_process_variables",     label: "Process Variables (Output Current / Output Power)",               section: "PLC & Logic",                required: false, searchHint: "BOQ/Tender Specification" },
  { key: "plc_analog_input",          label: "Individual Analog Input",                                         section: "PLC & Logic",                required: false, searchHint: "BOQ/Tender Specification" },
  { key: "plc_zone_setpoints",        label: "Individual Zone Set Points",                                      section: "PLC & Logic",                required: false, searchHint: "BOQ/Tender Specification" },
  { key: "plc_pump_afd_status",       label: "Individual Pump / AFD On/Off Status",                             section: "PLC & Logic",                required: false, searchHint: "BOQ/Tender Specification" },
  { key: "plc_system_speed",          label: "System Percent Speed",                                            section: "PLC & Logic",                required: false, searchHint: "BOQ/Tender Specification" },
  { key: "plc_operation_mode",        label: "System Operation Mode",                                           section: "PLC & Logic",                required: false, searchHint: "BOQ/Tender Specification" },
  { key: "plc_kw_signals",            label: "Individual KW Signals",                                           section: "PLC & Logic",                required: false, searchHint: "BOQ/Tender Specification" },
  { key: "plc_system_flow",           label: "System Flow (when optional flow sensor is provided)",             section: "PLC & Logic",                required: false, searchHint: "BOQ/Tender Specification" },

  // ── ELECTRICAL - VFD ─────────────────────────────────────────────────────
  { key: "vfd_location",              label: "VFD Location - Indoor / Outdoor",                                 section: "Electrical - VFD",           required: false, searchHint: "BOQ/Tender Specification" },
  { key: "vfd_voltage",               label: "VFD Voltage / Frequency / Phase",                                 section: "Electrical - VFD",           required: false, searchHint: "BOQ/Tender Specification" },
  { key: "vfd_bypass",                label: "With Bypass or Without Bypass Arrangement / VFD With / Without Bypass / Inline", section: "Electrical - VFD", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "vfd_approved_makes",        label: "Approved Makes for VFD or Soft Starter / Approved Makes for VFD / Soft Starter", section: "Electrical - VFD", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "vfd_harmonic_filter",       label: "Active Harmonic Filters / THD Requirement / Total Harmonic Distortion", section: "Electrical - VFD",     required: false, searchHint: "BOQ/Tender Specification" },
  { key: "vfd_standards",             label: "Applicable Standards or Marks",                                   section: "Electrical - VFD",           required: false, searchHint: "BOQ/Tender Specification" },
  { key: "vfd_ip_rating",             label: "VFD Enclosure IP Rating",                                         section: "Electrical - VFD",           required: false, searchHint: "BOQ/Tender Specification" },
  { key: "vfd_power_factor",          label: "VFD Power Factor Requirement",                                    section: "Electrical - VFD",           required: false, searchHint: "BOQ/Tender Specification" },
  { key: "vfd_dc_choke",              label: "Built-in DC Choke",                                               section: "Electrical - VFD",           required: false, searchHint: "BOQ/Tender Specification" },
  { key: "vfd_algorithm",             label: "Algorithm Requirement to Optimise Drive Performance",             section: "Electrical - VFD",           required: false, searchHint: "BOQ/Tender Specification" },
  { key: "vfd_interlock",             label: "Specific Requirement on Interlock",                               section: "Electrical - VFD",           required: false, searchHint: "BOQ/Tender Specification" },
  { key: "vfd_adjustments",           label: "Modifiable Adjustments (Accel Time / Decel Time / Min-Max Frequency)", section: "Electrical - VFD",      required: false, searchHint: "BOQ/Tender Specification" },
  { key: "vfd_comm_protocol",         label: "Communication Protocol",                                          section: "Electrical - VFD",           required: false, searchHint: "BOQ/Tender Specification" },
  { key: "vfd_energy_saving",         label: "Energy Saving Feature",                                           section: "Electrical - VFD",           required: false, searchHint: "BOQ/Tender Specification" },
  { key: "vfd_elevation_suitable",    label: "Suitable for Elevations / Altitude",                              section: "Electrical - VFD",           required: false, searchHint: "BOQ/Tender Specification" },
  { key: "vfd_ambient_temp",          label: "VFD Ambient Temperature",                                         section: "Electrical - VFD",           required: false, searchHint: "BOQ/Tender Specification" },
  { key: "vfd_display_params",        label: "Parameters to be Displayed on Screen (Frequency / Voltage / Current / kWh / Fault / Torque / Power / RPM)", section: "Electrical - VFD", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "vfd_ieee518",               label: "IEEE 518 Requirements",                                           section: "Electrical - VFD",           required: false, searchHint: "BOQ/Tender Specification" },

  // ── SPARES & TOOLS ────────────────────────────────────────────────────────
  { key: "commissioning_spares",      label: "Commissioning Spares Required",                                   section: "Spares & Tools",             required: false, searchHint: "BOQ/Tender Specification" },
  { key: "mandatory_spares",          label: "Mandatory Spares Required / Spares List / Tools List",            section: "Spares & Tools",             required: false, searchHint: "BOQ/Tender Specification" },
  { key: "special_tools",             label: "Special Tools & Tackles",                                         section: "Spares & Tools",             required: false, searchHint: "BOQ/Tender Specification" },
  { key: "two_year_spares",           label: "2 Year Spares Required",                                          section: "Spares & Tools",             required: false, searchHint: "BOQ/Tender Specification" },

  // ── INSPECTION & TESTING ──────────────────────────────────────────────────
  { key: "performance_witness",       label: "Performance Witness - 100% / 1 per Tag",                         section: "Inspection & Testing",       required: false, searchHint: "BOQ/Tender Specification" },
  { key: "ndt_requirements",          label: "RT / UT / DP / NDT / IGC / PMI",                                 section: "Inspection & Testing",       required: false, searchHint: "BOQ/Tender Specification" },
  { key: "dynamic_balancing",         label: "Dynamic Balancing",                                               section: "Inspection & Testing",       required: false, searchHint: "BOQ/Tender Specification" },
  { key: "hydrotest_witness",         label: "Hydrotest Witness - 100% / 1 per Tag",                           section: "Inspection & Testing",       required: false, searchHint: "BOQ/Tender Specification" },
  { key: "dimension_witness",         label: "Dimension Witness",                                               section: "Inspection & Testing",       required: false, searchHint: "BOQ/Tender Specification" },
  { key: "site_test_sat",             label: "Site Test / SAT - Guarantee",                                     section: "Inspection & Testing",       required: false, searchHint: "BOQ/Tender Specification" },
  { key: "testing_standards",         label: "Testing Standards",                                               section: "Inspection & Testing",       required: false, searchHint: "BOQ/Tender Specification" },
  { key: "painting_dft_witness",      label: "Painting DFT & Shade - Witness",                                  section: "Inspection & Testing",       required: false, searchHint: "BOQ/Tender Specification" },
  { key: "special_inspection",        label: "Any Special Inspection & Testing Requirement",                    section: "Inspection & Testing",       required: false, searchHint: "BOQ/Tender Specification" },
  { key: "tpi_agency",                label: "Third Party Inspection Agency List",                              section: "Inspection & Testing",       required: false, searchHint: "BOQ/Tender Specification" },

  // ── DRAWINGS ──────────────────────────────────────────────────────────────
  { key: "pump_house_drawing",        label: "Pump House Drawing",                                              section: "Drawings",                   required: false, searchHint: "BOQ/Tender Specification" },
  { key: "existing_pump_drawing",     label: "Existing Pump Drawing",                                          section: "Drawings",                   required: false, searchHint: "BOQ/Tender Specification" },
  { key: "scheme_layout",             label: "Scheme Layout",                                                   section: "Drawings",                   required: false, searchHint: "BOQ/Tender Specification" },

  // ── COMMERCIAL ────────────────────────────────────────────────────────────
  { key: "warranty_period",           label: "Warranty / Guarantee Period",                                     section: "Commercial",                 required: false, searchHint: "BOQ/Tender Specification" },
  { key: "delivery_period",           label: "Delivery Period",                                                 section: "Commercial",                 required: false, searchHint: "BOQ/Tender Specification" },
  { key: "payment_terms",             label: "Payment Terms",                                                   section: "Commercial",                 required: false, searchHint: "BOQ/Tender Specification" },
  { key: "liquidated_damages",        label: "Liquidated Damages (LD) Clause",                                  section: "Commercial",                 required: false, searchHint: "BOQ/Tender Specification" },
  { key: "abg_pbg_cpbg",              label: "ABG / PBG / CPBG / SBLC",                                        section: "Commercial",                 required: false, searchHint: "BOQ/Tender Specification" },
];

export const BSC_HVAC_SECTIONS = [
  "General",
  "System Operating Condition",
  "Operating Conditions",
  "Mechanical",
  "Instrumentation",
  "Electrical",
  "PLC & Logic",
  "Electrical - VFD",
  "Spares & Tools",
  "Inspection & Testing",
  "Drawings",
  "Commercial",
] as const;

export type BSCSectionName = typeof BSC_HVAC_SECTIONS[number];

// ─────────────────────────────────────────────────────────────────────────────
// BSC – HYPN / HYDROPNEUMATIC PLUMBING SCHEMA
// ─────────────────────────────────────────────────────────────────────────────

export const BSC_HYPN_SCHEMA: FieldDefinition[] = [
  // ── GENERAL ───────────────────────────────────────────────────────────────
  { key: "end_user", label: "End User Name", section: "General", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "hvac_contractor", label: "HVAC Contractor", section: "General", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "hvac_consultant", label: "HVAC Consultant", section: "General", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "project_name", label: "Project Name", section: "General", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "project_location", label: "Project Location", section: "General", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "altitude", label: "Altitude from Sea Level", section: "General", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "ambient_temperature", label: "Ambient Temperature", section: "General", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "item_tag_name", label: "Item Number or Tag Name", section: "General", required: true, searchHint: "BOQ/Tender Specification" },

  // ── SYSTEM OPERATING CONDITION ────────────────────────────────────────────
  { key: "single_tank_filling", label: "Single Tank Filling Application", section: "System Operating Condition", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "multiple_tank_filling", label: "Multiple Tank Filling Application", section: "System Operating Condition", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "direct_boosting", label: "Direct Boosting or Direct to Tap Application", section: "System Operating Condition", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "terrace_booster", label: "Terrace Booster Application", section: "System Operating Condition", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "water_transfer", label: "Water Transfer Application", section: "System Operating Condition", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "pressure_booster_type", label: "Pressure Booster / Hydropneumatic System / Package Pumping System", section: "System Operating Condition", required: true, searchHint: "BOQ/Tender Specification" },

  // ── OPERATING CONDITIONS ──────────────────────────────────────────────────
  { key: "pump_type_vertical_multistage", label: "Vertical Multistage In-Line Pump or Fabricated", section: "Operating Conditions", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "pump_type_vertical_inline", label: "Vertical Single Stage In-Line", section: "Operating Conditions", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "pump_type_end_suction", label: "End Suction", section: "Operating Conditions", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "pump_type_split_case", label: "Horizontal Split Case", section: "Operating Conditions", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "pump_type_monobloc", label: "Monobloc", section: "Operating Conditions", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "pump_type_openwell_borewell", label: "Open Well Pump or Borewell Pump", section: "Operating Conditions", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "pump_type_vertical_turbine", label: "Vertical Turbine Pump for Jackwell Application", section: "Operating Conditions", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "qty_working_standby", label: "Qty - Working / Assist or Standby", section: "Operating Conditions", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "fluid_handled", label: "Pump Fluid - Clear Water / De-ionise Water / Glycol-Water Mix", section: "Operating Conditions", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "fluid_temperature", label: "Temperature - Deg C", section: "Operating Conditions", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "rated_flow", label: "Rated Flow Usgpm / m3hr / LPM / Capacity", section: "Operating Conditions", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "rated_head", label: "Rated Head m / bar", section: "Operating Conditions", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "suction_pressure", label: "Suction Pressure kg/cm2 or Bar", section: "Operating Conditions", required: false, searchHint: "BOQ/Tender Specification" },

  // ── MECHANICAL ────────────────────────────────────────────────────────────
  { key: "casing_details", label: "Casing Details", section: "Mechanical", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "impeller_shaft_details", label: "Impeller Shaft Details", section: "Mechanical", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "shaft_details", label: "Shaft Details", section: "Mechanical", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "sleeve_details", label: "Sleeve Details", section: "Mechanical", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "mechanical_seal_details", label: "Mechanical Seal Details", section: "Mechanical", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "mechanical_seal_pressure", label: "Mechanical Seal Working Pressure", section: "Mechanical", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "pump_min_efficiency", label: "Pump Minimum Efficiency Any Criteria", section: "Mechanical", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "speed_restriction", label: "Speed in RPM or No. of Pole", section: "Mechanical", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "bep_flow_restriction", label: "BEP Best Efficiency Point Flow Zone Requirement", section: "Mechanical", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "mawp", label: "MAWP Maximum Allowable Working Pressure / Pump Design Pressure", section: "Mechanical", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "hydrotest_pressure", label: "Hydrotest Pressure Requirement", section: "Mechanical", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "parallel_operation", label: "Parallel Operation Yes or No", section: "Mechanical", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "existing_pumps_parallel", label: "Existing Pumps - Parallel Operation for Replacement Job", section: "Mechanical", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "existing_foundations", label: "Existing Pump Foundations Details for Replacement Job", section: "Mechanical", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "pump_design_standard", label: "Pump Design Standard or Applicable Code", section: "Mechanical", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "pump_testing_standard", label: "Pump Testing Standard", section: "Mechanical", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "noise_limit", label: "Any Noise Limit or Standard", section: "Mechanical", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "vibration_limit", label: "Any Vibration Limit or Standard", section: "Mechanical", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "bearing_life", label: "Bearing Life Requirement", section: "Mechanical", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "outer_surface_coating", label: "Special Anti-Corrosion Coating on Outer Surface or CED", section: "Mechanical", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "air_vent_valve", label: "Air Vent Valve", section: "Mechanical", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "grease_lubricators", label: "No. of Grease Lubricators or Nipples", section: "Mechanical", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "drain_plug", label: "Drain Plug", section: "Mechanical", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "pump_installation_type", label: "Pump Installation on Pipe Support / No Requirement of Foundation / Concrete Foundation", section: "Mechanical", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "pump_alignment_criteria", label: "Pump Alignment Criteria", section: "Mechanical", required: false, searchHint: "BOQ/Tender Specification" },

  // ── PUMP ACCESSORIES ──────────────────────────────────────────────────────
  { key: "base_plate", label: "Base Plate / Base Frame / Special Anti-Corrosion Coating or CED", section: "Pump Accessories", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "companion_flanges", label: "Companion Flanges Details", section: "Pump Accessories", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "foundation_bolts", label: "Foundation Bolts Details", section: "Pump Accessories", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "coupling_details", label: "Coupling Details", section: "Pump Accessories", required: true, searchHint: "BOQ/Tender Specification" },

  // ── INSTRUMENTATION ───────────────────────────────────────────────────────
  { key: "digital_flow_meter", label: "Digital Flow Meter", section: "Instrumentation", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "pump_btd", label: "Bearing Temperature Detector or BTD", section: "Instrumentation", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "ptc_thermistor", label: "PTC Positive Temperature Coefficient Thermistor", section: "Instrumentation", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "pump_rtd", label: "Resistance Temperature Detector or RTD", section: "Instrumentation", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "pump_vibration_sensor", label: "Vibration Sensor for Pump", section: "Instrumentation", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "motor_vibration_sensor", label: "Vibration Sensor for Motor", section: "Instrumentation", required: false, searchHint: "BOQ/Tender Specification" },

  // ── ELECTRICAL ────────────────────────────────────────────────────────────
  { key: "motor_design_standard", label: "Motor Design Standard IEC or NEMA", section: "Electrical", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "motor_location", label: "Location - Indoor / Outdoor", section: "Electrical", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "voltage_freq_phase", label: "Voltage and Frequency / Phase", section: "Electrical", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "motor_phase_pole", label: "No. of Phase / No. of Pole", section: "Electrical", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "motor_speed_restriction", label: "Motor Speed Restriction", section: "Electrical", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "motor_overloading", label: "Motor Overloading or Non-Over Loading Details", section: "Electrical", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "motor_ip_rating", label: "IP Rating or Explosion Proof Motor Requirement", section: "Electrical", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "motor_cooling_type", label: "Cooling Type - TEFC", section: "Electrical", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "motor_bearing_type", label: "Bearing Type DE / NDE", section: "Electrical", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "motor_lubrication", label: "Lubrication Type", section: "Electrical", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "motor_efficiency_guarantee", label: "Motor Efficiency at 100% / 75% / 50% / 25% or Specific Value Asked by Customer", section: "Electrical", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "power_factor", label: "Power Factor 100% / 75% / 50% / 25% or Specific Value Asked by Customer", section: "Electrical", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "efficiency_class", label: "Efficiency Class", section: "Electrical", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "painting_requirement", label: "Non Standard Painting Requirement C3 / C5", section: "Electrical", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "approved_makes", label: "Approved Make List / List of Makes", section: "Electrical", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "temperature_rise_class", label: "Temperature Rise Class", section: "Electrical", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "insulated_bearing", label: "Insulated Bearing Requirement", section: "Electrical", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "vpi_requirement", label: "Vacuum Pressure Impregnation VPI Requirement", section: "Electrical", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "terminal_box_type", label: "Terminal Box Type - Any Special Requirement", section: "Electrical", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "motor_canopy", label: "Motor Canopy Required", section: "Electrical", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "motor_noise_level", label: "Noise Level Restriction", section: "Electrical", required: false, searchHint: "BOQ/Tender Specification" },

  // ── PLC & LOGIC ───────────────────────────────────────────────────────────
  { key: "plc_ul_listed", label: "UL Listed Requirement or Any Other Regulation", section: "PLC & Logic", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "plc_functions", label: "PLC Functions", section: "PLC & Logic", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "plc_pump_flow_surges", label: "Pump Flow Surges", section: "PLC & Logic", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "plc_hunting", label: "Hunting", section: "PLC & Logic", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "plc_end_of_curve", label: "End of Curve", section: "PLC & Logic", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "plc_system_overpressure", label: "System Over Pressure", section: "PLC & Logic", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "plc_multiple_setpoint_schedule", label: "Multiple Set Point Based on Different Time Schedule", section: "PLC & Logic", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "plc_dry_run_without_switch", label: "Dry Run Function Without Switch", section: "PLC & Logic", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "plc_remote_signals", label: "Capability of Remote Process Variable Signals", section: "PLC & Logic", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "plc_parallel_pumps", label: "PLC Capability of Controlling No. of Pumps in Parallel", section: "PLC & Logic", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "plc_analog_eoc", label: "PLC Capability of Additional Analog Signal for End of Curve Protection", section: "PLC & Logic", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "plc_fault_memory", label: "Memory for No. of Faults", section: "PLC & Logic", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "plc_display", label: "Display Capability of No. of Lines with No. of Characters", section: "PLC & Logic", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "plc_bas_bms", label: "Communication Features for Building Automation System or Building Management System", section: "PLC & Logic", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "plc_remote_start_stop", label: "Remote Start and Stop or Read and Write", section: "PLC & Logic", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "plc_process_variables", label: "Process Variables", section: "PLC & Logic", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "plc_output_current", label: "Output Current", section: "PLC & Logic", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "plc_output_power", label: "Output Power", section: "PLC & Logic", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "plc_analog_input", label: "Individual Analog Input", section: "PLC & Logic", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "plc_multiple_setpoints", label: "Multiple Set-points", section: "PLC & Logic", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "plc_pump_afd_status", label: "Individual Pump / AFD On-Off Status", section: "PLC & Logic", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "plc_system_speed", label: "System Percent Speed", section: "PLC & Logic", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "plc_operation_mode", label: "System Operation Mode", section: "PLC & Logic", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "plc_kw_signals", label: "Individual KW Signals", section: "PLC & Logic", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "plc_system_flow", label: "System Flow when Optional Flow Sensor is Provided", section: "PLC & Logic", required: false, searchHint: "BOQ/Tender Specification" },

  // ── ELECTRICAL - VFD ─────────────────────────────────────────────────────
  { key: "vfd_location", label: "Location - Indoor / Outdoor", section: "Electrical - VFD", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "vfd_voltage", label: "Voltage / Frequency / Phase", section: "Electrical - VFD", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "vfd_bypass", label: "With Bypass or Without Bypass Arrangement", section: "Electrical - VFD", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "vfd_approved_makes", label: "Approved Makes for VFD or Soft Starter", section: "Electrical - VFD", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "vfd_harmonic_filter", label: "Active Harmonic Filters / THID Requirement / Total Harmonic Distortion", section: "Electrical - VFD", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "vfd_standards", label: "Applicable Standards or Marks", section: "Electrical - VFD", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "vfd_ip_rating", label: "VFD Enclosure IP Rating", section: "Electrical - VFD", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "vfd_power_factor", label: "Power Factor Requirement", section: "Electrical - VFD", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "vfd_dc_choke", label: "Built in DC Choke", section: "Electrical - VFD", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "vfd_emc_filter", label: "EMC Filter Requirement C1 / C2 / C3", section: "Electrical - VFD", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "vfd_algorithm", label: "Algorithm Requirement to Optimise Drive Performance", section: "Electrical - VFD", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "vfd_interlock", label: "Specific Requirement on Interlock", section: "Electrical - VFD", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "vfd_adjustments", label: "Modifiable Adjustments", section: "Electrical - VFD", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "vfd_accel_time", label: "Accel Time", section: "Electrical - VFD", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "vfd_decel_time", label: "Decel Time", section: "Electrical - VFD", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "vfd_min_frequency", label: "Minimum Frequency", section: "Electrical - VFD", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "vfd_max_frequency", label: "Maximum Frequency", section: "Electrical - VFD", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "vfd_comm_protocol", label: "Communication Protocol", section: "Electrical - VFD", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "vfd_energy_saving", label: "Energy Saving Feature", section: "Electrical - VFD", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "vfd_elevation_suitable", label: "Suitable for Elevations", section: "Electrical - VFD", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "vfd_ambient_temp", label: "Ambient Temperature", section: "Electrical - VFD", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "vfd_display_params", label: "Parameters to be Displayed on Screen", section: "Electrical - VFD", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "vfd_display_frequency", label: "Frequency", section: "Electrical - VFD", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "vfd_display_voltage", label: "Voltage", section: "Electrical - VFD", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "vfd_display_current", label: "Current", section: "Electrical - VFD", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "vfd_display_kwh", label: "Kilowatts per Hour", section: "Electrical - VFD", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "vfd_display_fault", label: "Fault Identification", section: "Electrical - VFD", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "vfd_display_torque", label: "Percent Torque", section: "Electrical - VFD", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "vfd_display_power", label: "Percent Power", section: "Electrical - VFD", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "vfd_display_rpm", label: "RPM", section: "Electrical - VFD", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "vfd_ieee518", label: "IEEE 518 Requirements", section: "Electrical - VFD", required: false, searchHint: "BOQ/Tender Specification" },

  // ── CONTROL PANEL FEATURES ────────────────────────────────────────────────
  { key: "cp_modbus_rs485", label: "MODBUS RS 485 Card", section: "Control Panel Features", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "cp_bacnet_card", label: "BACnet Card", section: "Control Panel Features", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "cp_modbus_tcpip", label: "MODBUS TCP/IP Card", section: "Control Panel Features", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "cp_clock_programming", label: "Clock Programming", section: "Control Panel Features", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "cp_rtc_timer", label: "RTC Timer", section: "Control Panel Features", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "cp_dual_incomer", label: "Dual Incomer", section: "Control Panel Features", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "cp_fault_lamp", label: "Extra Indication Lamp on Door for Fault", section: "Control Panel Features", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "cp_hooter_alarm", label: "Hooter Alarm for Low Level / High Level with Reset Push Button", section: "Control Panel Features", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "cp_level_switch_ops", label: "Level Switch Operations", section: "Control Panel Features", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "cp_pressure_switch_transmitter", label: "Pressure Switch with Pressure Transmitter", section: "Control Panel Features", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "cp_analog_voltmeter", label: "Analog Voltmeter", section: "Control Panel Features", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "cp_analog_ammeter_ct", label: "Analog Ammeter with CT", section: "Control Panel Features", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "cp_voltage_selector_switch", label: "Voltage Selector Switch - Salzer / Technique / Esbee", section: "Control Panel Features", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "cp_panel_enclosure_ss304", label: "Panel Enclosure SS304", section: "Control Panel Features", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "cp_selectable_start_stop", label: "Selectable No. of Start Stop", section: "Control Panel Features", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "cp_remote_start_stop", label: "Remote Start/Stop i.e. Read/Write", section: "Control Panel Features", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "cp_extra_float_switch", label: "Provision of Extra Float Switch for Priming Tank", section: "Control Panel Features", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "cp_internal_wiring", label: "Internal Wiring FRLSZH", section: "Control Panel Features", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "cp_mccb_in_place_of_hrc", label: "MCCB in Place of HRC Fuse Lauritz Kudsen", section: "Control Panel Features", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "cp_additional_terminals", label: "Additional Terminals TB in Panel", section: "Control Panel Features", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "cp_fire_retardant_glands", label: "Fire Flame Retardant Glands", section: "Control Panel Features", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "cp_ptc_connection", label: "PTC Thermistor Connection Provision in Panel", section: "Control Panel Features", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "cp_double_compression_gland", label: "Double Compression Cable Gland", section: "Control Panel Features", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "cp_spp_lamp", label: "SPP Indication Lamp on Door", section: "Control Panel Features", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "cp_bypass_starters", label: "By-pass Starters in Panel", section: "Control Panel Features", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "cp_ats", label: "Auto Transfer Switch ATS", section: "Control Panel Features", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "cp_mfm_panel_door", label: "MFM on Panel Door", section: "Control Panel Features", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "cp_mcb_d_curve", label: "MCB D Curve", section: "Control Panel Features", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "cp_type2_coordination", label: "Type 2 Coordination Switch Gears for MV Only", section: "Control Panel Features", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "cp_vfd_panel_level_sensor", label: "VFD Panel with Level Sensor Operation", section: "Control Panel Features", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "cp_earth_leakage_relay", label: "Earth Leakage Relay", section: "Control Panel Features", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "cp_busbar_copper", label: "BUSBAR - COPPER", section: "Control Panel Features", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "cp_pot_on_door", label: "POT on Door Panel", section: "Control Panel Features", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "cp_iot_monitoring", label: "IoT for Health Monitoring", section: "Control Panel Features", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "cp_ac_line_choke", label: "AC Line Choke Input-Output", section: "Control Panel Features", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "cp_manual_reset_switch", label: "Manual Reset Switch on Panel Door", section: "Control Panel Features", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "cp_spd", label: "Transient Surge Protection Device SPD", section: "Control Panel Features", required: false, searchHint: "BOQ/Tender Specification" },

  // ── INSTRUMENTATION - PUMP ────────────────────────────────────────────────
  { key: "pump_rtd_btd", label: "RTDs / BTDs if Any", section: "Instrumentation - Pump", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "pump_temp_gauge", label: "Temperature Gauge if Any", section: "Instrumentation - Pump", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "pump_pressure_gauge", label: "Pressure Gauge - Discharge or Suction", section: "Instrumentation - Pump", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "diff_pressure_transmitter", label: "Differential Pressure Transmitter", section: "Instrumentation - Pump", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "pump_vibration_probes", label: "Vibration Probes / Accelerometers if Any", section: "Instrumentation - Pump", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "pump_temp_transmitters", label: "Temperature Transmitters", section: "Instrumentation - Pump", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "pump_junction_box", label: "Junction Box", section: "Instrumentation - Pump", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "pump_cables", label: "Cables if Any", section: "Instrumentation - Pump", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "pump_vms_mcms", label: "Vibration Monitoring System VMS or Machine Control Monitoring System MCMS if Any", section: "Instrumentation - Pump", required: false, searchHint: "BOQ/Tender Specification" },

  // ── INSTRUMENTATION - MOTOR ───────────────────────────────────────────────
  { key: "motor_rtd_btd", label: "RTDs / BTDs if Any", section: "Instrumentation - Motor", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "motor_temp_gauge", label: "Dial Type Thermometer / Temperature Gauge if Any", section: "Instrumentation - Motor", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "motor_vibration_probes", label: "Vibration Probes / Accelerometers if Any", section: "Instrumentation - Motor", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "motor_temp_transmitters", label: "Temperature Transmitters", section: "Instrumentation - Motor", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "space_heater", label: "Space Heater / Anti Condensation Heater", section: "Instrumentation - Motor", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "current_transformers", label: "Current Transformers CT", section: "Instrumentation - Motor", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "motor_junction_box", label: "Junction Box", section: "Instrumentation - Motor", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "motor_cables", label: "Cables if Any", section: "Instrumentation - Motor", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "motor_vms_mcms", label: "Vibration Monitoring System VMS or Machine Control Monitoring System MCMS if Any", section: "Instrumentation - Motor", required: false, searchHint: "BOQ/Tender Specification" },

  // ── SPARES & TOOLS ────────────────────────────────────────────────────────
  { key: "commissioning_spares", label: "Commissioning Spares Required", section: "Spares & Tools", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "mandatory_spares", label: "Mandatory Spares Required / Spares List / Tools List", section: "Spares & Tools", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "special_tools", label: "Special Tools & Tackles if Any", section: "Spares & Tools", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "two_year_spares", label: "2 Years Spares Required if Any", section: "Spares & Tools", required: false, searchHint: "BOQ/Tender Specification" },

  // ── INSPECTION & TESTING ──────────────────────────────────────────────────
  { key: "performance_witness", label: "Performance Witness - 100% / 1 per Tag etc.", section: "Inspection & Testing", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "ndt_requirements", label: "RT / UT / DP / NDT / IGC / PMI", section: "Inspection & Testing", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "dynamic_balancing", label: "Dynamic Balancing", section: "Inspection & Testing", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "hydrotest_witness", label: "Hydrotest Witness - 100% / 1 per Tag etc.", section: "Inspection & Testing", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "dimension_witness", label: "Dimension Witness", section: "Inspection & Testing", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "site_test_sat", label: "Site Test / SAT - Guarantee if Any", section: "Inspection & Testing", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "testing_standards", label: "Testing Standards", section: "Inspection & Testing", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "painting_dft_witness", label: "Painting DFT / Shade - Witness", section: "Inspection & Testing", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "special_inspection", label: "Any Special Inspection and Testing Requirement", section: "Inspection & Testing", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "tpi_agency", label: "Third Party Inspection Agency List if Any", section: "Inspection & Testing", required: false, searchHint: "BOQ/Tender Specification" },

  // ── DRAWINGS ──────────────────────────────────────────────────────────────
  { key: "pump_house_drawing", label: "Pump House Drawing", section: "Drawings", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "existing_pump_drawing", label: "Existing Pump Drawing", section: "Drawings", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "scheme_layout", label: "Scheme Layout if Any", section: "Drawings", required: false, searchHint: "BOQ/Tender Specification" },

  // ── COMMERCIAL ────────────────────────────────────────────────────────────
  { key: "warranty_period", label: "Warranty / Guarantee Period", section: "Commercial", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "delivery_period", label: "Delivery Period", section: "Commercial", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "payment_terms", label: "Payment Terms", section: "Commercial", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "liquidated_damages", label: "Liquidated Damages LD Clause if Any", section: "Commercial", required: false, searchHint: "BOQ/Tender Specification" },
  { key: "abg_pbg_cpbg_sblc", label: "ABG / PBG / CPBG / SBLC", section: "Commercial", required: false, searchHint: "BOQ/Tender Specification" },

  // ── FIRE FIGHTING ─────────────────────────────────────────────────────────
  { key: "fm_ul_approval", label: "Any FM Factory Mutual or UL Underwriters Laboratories Approval Requirement", section: "Fire Fighting", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "nfpa_tac_requirement", label: "NFPA 20 / TAC Requirement", section: "Fire Fighting", required: true, searchHint: "BOQ/Tender Specification" },
  { key: "ff_rpm_restriction", label: "RPM / Speed / Revolution per Minute Restriction", section: "Fire Fighting", required: true, searchHint: "BOQ/Tender Specification" },
];

export const BSC_HYPN_SECTIONS = [
  "General",
  "System Operating Condition",
  "Operating Conditions",
  "Mechanical",
  "Pump Accessories",
  "Instrumentation",
  "Electrical",
  "PLC & Logic",
  "Electrical - VFD",
  "Control Panel Features",
  "Instrumentation - Pump",
  "Instrumentation - Motor",
  "Spares & Tools",
  "Inspection & Testing",
  "Drawings",
  "Commercial",
  "Fire Fighting",
] as const;

export type BSC_HYPN_SectionName = typeof BSC_HYPN_SECTIONS[number];
// ─────────────────────────────────────────────────────────────────────────────
// INDUSTRY & WATER MANAGEMENT SCHEMA
// (Same base as FIXED_PUMP_SCHEMA from your existing file — with BSC/WW
//  cross-terminology merged into the label field using " / ")
// ─────────────────────────────────────────────────────────────────────────────

export const IW_SCHEMA: FieldDefinition[] = [

  // ── GENERAL ───────────────────────────────────────────────────────────────
  { key: "client_name",             label: "Client Name / Contractor Name",                                     section: "General",               required: true,  searchHint: "MR/RFQ/Tender" },
  { key: "customer_ref",            label: "Customer Reference / Tender Number",                                section: "General",               required: false, searchHint: "MR/RFQ/Tender" },
  { key: "end_user",                label: "End User / End User Name",                                          section: "General",               required: true,  searchHint: "MR/RFQ/Tender" },
  { key: "consultant",              label: "Consultant / HVAC Consultant",                                      section: "General",               required: false, searchHint: "MR/RFQ/Tender" },
  { key: "tender_due_date",         label: "Tender Due Date",                                                   section: "General",               required: false, searchHint: "MR/RFQ/Tender" },
  { key: "project_name",            label: "Project Name",                                                      section: "General",               required: true,  searchHint: "MR/RFQ/Tender" },
  { key: "project_location",        label: "Project Location",                                                  section: "General",               required: true,  searchHint: "MR/RFQ/Tender" },
  { key: "project_site_details",    label: "Project Site Details",                                              section: "General",               required: false, searchHint: "MR/RFQ/Tender" },
  { key: "location_pump_house",     label: "Location / Stage / Pump House",                                     section: "General",               required: false, searchHint: "MR/RFQ/Tender" },
  { key: "altitude",                label: "Altitude / Altitude from Sea Level",                                section: "General",               required: true,  searchHint: "MR/RFQ/Tender" },
  { key: "ambient_temperature",     label: "Ambient Temperature",                                               section: "General",               required: true,  searchHint: "MR/RFQ/Tender" },
  { key: "humidity",                label: "Humidity",                                                          section: "General",               required: false, searchHint: "MR/RFQ/Tender" },

  // ── OPERATING CONDITIONS ──────────────────────────────────────────────────
  { key: "item_tag_name",           label: "Item Number / Tag Name / Item Number or Tag Name",                  section: "Operating Conditions",  required: true,  searchHint: "Pump Datasheet" },
  { key: "pump_type_detail",        label: "Type of Pump (End Suction/Multistage/VT/VS etc.) / End Suction / Horizontal Split Case / Vertical Single Stage In-Line / Monobloc", section: "Operating Conditions", required: true, searchHint: "Pump Datasheet" },
  { key: "qty_total_standby",       label: "Qty - Total / Standby / Working / Qty - Working / Assist or Standby", section: "Operating Conditions", required: true, searchHint: "Pump Datasheet" },
  { key: "application_usage",       label: "Application / Usage",                                               section: "Operating Conditions",  required: true,  searchHint: "Pump Datasheet" },
  { key: "service_type",            label: "Service - Continuous or Intermittent",                              section: "Operating Conditions",  required: true,  searchHint: "Pump Datasheet" },
  { key: "fluid_handled",           label: "Fluid Handled / Liquid Handled / Pump Fluid - Clear Water / Glycol-Water Mix", section: "Operating Conditions", required: true, searchHint: "Pump Datasheet" },
  { key: "specific_gravity",        label: "Specific Gravity",                                                  section: "Operating Conditions",  required: true,  searchHint: "Pump Datasheet" },
  { key: "fluid_temperature",       label: "Fluid Temperature (Deg C) / Temperature - Deg C",                  section: "Operating Conditions",  required: true,  searchHint: "Pump Datasheet" },
  { key: "solids_tss_tds",          label: "Any Solids - TSS / TDS / Solid Size",                               section: "Operating Conditions",  required: true,  searchHint: "Pump Datasheet" },
  { key: "viscosity_turbidity",     label: "Viscosity / Turbidity",                                             section: "Operating Conditions",  required: true,  searchHint: "Pump Datasheet" },
  { key: "total_flow",              label: "Total Flow (m3/hr / LPS / Cusecs)",                                  section: "Operating Conditions",  required: true,  searchHint: "Pump Datasheet" },
  { key: "static_head",             label: "Static Head",                                                       section: "Operating Conditions",  required: true,  searchHint: "Pump Datasheet" },
  { key: "rated_flow",              label: "Rated Flow / Design Flow (m3/hr) / Rated Flow : Usgpm / m3/hr / LPM / Capacity", section: "Operating Conditions", required: true, searchHint: "Pump Datasheet" },
  { key: "rated_head",              label: "Rated Head / Design Head (m) / Rated Head : m / bar / Differential Head (for close loop system)", section: "Operating Conditions", required: true, searchHint: "Pump Datasheet" },
  { key: "suction_pressure",        label: "Suction Pressure / Suction Pressure kg/cm2 or Bar",                section: "Operating Conditions",  required: true,  searchHint: "Pump Datasheet" },
  { key: "npshr",                   label: "NPSHa (NPSH Available)",                                            section: "Operating Conditions",  required: true,  searchHint: "Pump Datasheet" },

  // ── MECHANICAL ────────────────────────────────────────────────────────────
  { key: "driver_type",             label: "Driver Type (Electric Motor / Diesel Engine / Steam Turbine)",      section: "Mechanical",            required: true,  searchHint: "Pump Datasheet/Specification" },
  { key: "pump_design_criteria",    label: "Pump Design Criteria",                                              section: "Mechanical",            required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "min_continuous_flow",     label: "Minimum Continuous Flow",                                           section: "Mechanical",            required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "pump_mounting_type",      label: "Type of Pump - Horizontal / Vertical / Mounting Type",             section: "Mechanical",            required: true,  searchHint: "Pump Datasheet/Specification" },
  { key: "casing_type",             label: "Casing (Type / Mount / Split)",                                     section: "Mechanical",            required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "impeller_type",           label: "Impeller Type (Closed/Semi-Open/Open/Non Clog)",                   section: "Mechanical",            required: true,  searchHint: "Pump Datasheet/Specification" },
  { key: "pump_min_efficiency",     label: "Pump Minimum Efficiency Criteria / Pump Minimum Efficiency Any Criteria", section: "Mechanical",    required: true,  searchHint: "Pump Datasheet/Specification" },
  { key: "npsha_npshr_criteria",    label: "NPSHa & NPSHr Criteria",                                            section: "Mechanical",            required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "shutoff_head_restriction",label: "Any Pump Shut Off Head Restriction",                                section: "Mechanical",            required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "min_impeller_dia",        label: "Min Impeller Diameter Restriction",                                 section: "Mechanical",            required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "max_impeller_dia",        label: "Max Impeller Diameter Restriction",                                 section: "Mechanical",            required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "speed_restriction",       label: "Speed Restriction / Speed in RPM or No. of Pole",                  section: "Mechanical",            required: true,  searchHint: "Pump Datasheet/Specification" },
  { key: "head_rise_restriction",   label: "Head Rise from Rated to Shutoff Restriction",                      section: "Mechanical",            required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "bep_flow_restriction",    label: "BEP Flow Zone % Restriction / BEP (Best Efficiency Point) Flow Zone % Requirement", section: "Mechanical", required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "bearing_lubrication",     label: "Bearing Lubrication (Grease or Oil) / No. of Grease Lubricators or Nipples", section: "Mechanical", required: true, searchHint: "Pump Datasheet/Specification" },
  { key: "seal_type",               label: "Gland Packing or Mechanical Seal / Sealing Type - Gland Packing / Mechanical Seal", section: "Mechanical", required: true, searchHint: "Pump Datasheet/Specification" },
  { key: "mechanical_seal_req",     label: "Mechanical Seal Specific Requirement / Mechanical Seal Working Pressure", section: "Mechanical",    required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "mawp",                    label: "MAWP / Pump Design Pressure / MAWP (Maximum Allowable Working Pressure)", section: "Mechanical",    required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "downstem_design_pressure",label: "Downstem Design Pressure",                                          section: "Mechanical",            required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "hydrotest_pressure",      label: "Hydrotest Pressure Requirement",                                    section: "Mechanical",            required: true,  searchHint: "Pump Datasheet/Specification" },
  { key: "pump_design_temp",        label: "Pump Design Temperature",                                           section: "Mechanical",            required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "nozzle_loads",            label: "Nozzle Loads Requirement",                                          section: "Mechanical",            required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "specific_speed",          label: "Specific Speed Restriction",                                        section: "Mechanical",            required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "suction_specific_speed",  label: "Suction Specific Speed Restriction",                                section: "Mechanical",            required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "parallel_operation",      label: "Parallel Operation - Yes or No / Parallel Operation Yes or No",    section: "Mechanical",            required: true,  searchHint: "Pump Datasheet/Specification" },
  { key: "system_resistance_curve", label: "System Resistance Curve Available",                                 section: "Mechanical",            required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "existing_pumps_parallel", label: "Existing Pumps Parallel Operation / Existing Pumps - Parallel Operation (for replacement job)", section: "Mechanical", required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "existing_foundations",    label: "Existing Pump Foundations to Match / Existing Pump Foundations Details (for replacement job)", section: "Mechanical", required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "guaranteed_power",        label: "Guaranteed Power Consumption",                                      section: "Mechanical",            required: true,  searchHint: "Pump Datasheet/Specification" },
  { key: "pump_design_standard",    label: "Pump Design Standard / Applicable Code / Pump Design Standard or Applicable Code", section: "Mechanical", required: true, searchHint: "Pump Datasheet/Specification" },
  { key: "pump_testing_standard",   label: "Pump Testing Standard",                                             section: "Mechanical",            required: true,  searchHint: "Pump Datasheet/Specification" },
  { key: "tolerances",              label: "Permissible Tolerances - Flow / Head / Efficiency",                 section: "Mechanical",            required: true,  searchHint: "Pump Datasheet/Specification" },
  { key: "noise_limit",             label: "Any Noise Limit / Standard / Any Noise Limit or Standard",         section: "Mechanical",            required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "vibration_limit",         label: "Any Vibration Limit / Standard / Any Vibration Limit or Standard", section: "Mechanical",            required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "bearing_life",            label: "Bearing Life Requirement (L10 hours) / Bearing Life Requirement",  section: "Mechanical",            required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "moc_defined",             label: "Material of Construction Defined",                                  section: "Mechanical",            required: true,  searchHint: "Pump Datasheet/Specification" },
  { key: "moc_casing",              label: "MOC - Casing / Casing MOC",                                         section: "Mechanical",            required: true,  searchHint: "Pump Datasheet/Specification" },
  { key: "moc_impeller",            label: "MOC - Impeller",                                                    section: "Mechanical",            required: true,  searchHint: "Pump Datasheet/Specification" },
  { key: "moc_shaft",               label: "MOC - Shaft / Shaft MOC",                                           section: "Mechanical",            required: true,  searchHint: "Pump Datasheet/Specification" },
  { key: "moc_sleeve",              label: "MOC - Sleeve / Sleeve MOC",                                         section: "Mechanical",            required: true,  searchHint: "Pump Datasheet/Specification" },
  { key: "coating_required",        label: "Any Coating Required (Pump/Casing/Impeller) / Coating Requirement for Casings and Impeller", section: "Mechanical", required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "min_design_metal_temp",   label: "Minimum Design Metal Temperature",                                  section: "Mechanical",            required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "hardness_requirement",    label: "Hardness Requirement (50 BHN etc.)",                                section: "Mechanical",            required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "range_flow",              label: "Range of Operation Flow (+10% to -25%)",                            section: "Mechanical",            required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "range_head",              label: "Range of Operation Head (+10% to -25%)",                            section: "Mechanical",            required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "suction_pipe_size",       label: "Suction Pipeline Size (mm)",                                        section: "Mechanical",            required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "delivery_pipe_size",      label: "Delivery Pipeline Size (mm)",                                       section: "Mechanical",            required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "pump_shaft_diameter",     label: "Pump Shaft Diameter (mm)",                                          section: "Mechanical",            required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "base_plate",              label: "Base Plate / Base Frame / Base Plate / Base Frame Special Anti-Corrosion Coating or CED", section: "Mechanical", required: true, searchHint: "Pump Datasheet/Specification/Scope" },
  { key: "companion_flanges",       label: "Companion Flanges / Companion Flanges Details",                    section: "Mechanical",            required: false, searchHint: "Pump Datasheet/Specification/Scope" },
  { key: "foundation_bolts",        label: "Foundation Bolts / Foundation Bolts Details",                      section: "Mechanical",            required: false, searchHint: "Pump Datasheet/Specification/Scope" },
  { key: "mechanical_seal_acc",     label: "Mechanical Seal (Accessory)",                                       section: "Mechanical",            required: true,  searchHint: "Pump Datasheet/Specification/Scope" },
  { key: "coupling_type",           label: "Coupling Type / Coupling Guard / Coupling Details",                section: "Mechanical",            required: true,  searchHint: "Pump Datasheet/Specification/Scope" },
  { key: "bearing_isolator",        label: "Bearing Isolator",                                                  section: "Mechanical",            required: false, searchHint: "Pump Datasheet/Specification/Scope" },
  { key: "constant_oil_leveller",   label: "Constant Oil Leveller",                                             section: "Mechanical",            required: false, searchHint: "Pump Datasheet/Specification/Scope" },

  // ── MECHANICAL - VERTICAL ─────────────────────────────────────────────────
  { key: "vertical_type",           label: "Vertical Type - VS1 / VS4",                                         section: "Mechanical - Vertical", required: true,  searchHint: "Pump Datasheet/Specification" },
  { key: "arrangement",             label: "Arrangement - Above Floor / Sub Surface / Two Floor",               section: "Mechanical - Vertical", required: true,  searchHint: "Pump Datasheet/Specification/Pump House Drawing" },
  { key: "sump_depth",              label: "Sump Depth",                                                        section: "Mechanical - Vertical", required: true,  searchHint: "Pump Datasheet/Specification/Pump House Drawing" },
  { key: "pump_length",             label: "Pump Length / Suspension Length",                                   section: "Mechanical - Vertical", required: true,  searchHint: "Pump Datasheet/Specification/Pump House Drawing" },
  { key: "water_levels",            label: "Low / Min / Max Water Level",                                       section: "Mechanical - Vertical", required: true,  searchHint: "Pump Datasheet/Specification/Pump House Drawing" },
  { key: "sump_floor_levels",       label: "Sump Bottom / Pump Floor / Motor Floor / Valve Floor Level",        section: "Mechanical - Vertical", required: true,  searchHint: "Pump Datasheet/Specification/Pump House Drawing" },
  { key: "rated_head_location",     label: "Rated Head Location (Discharge Flange / Bowl / Other)",             section: "Mechanical - Vertical", required: true,  searchHint: "Pump Datasheet/Specification" },
  { key: "min_submergence",         label: "Minimum Submergence Criteria",                                      section: "Mechanical - Vertical", required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "moc_column_pipes",        label: "MOC for Column Pipes (ERW/MS Fabricated)",                          section: "Mechanical - Vertical", required: true,  searchHint: "Pump Datasheet/Specification" },
  { key: "shaft_lubrication",       label: "Line Shaft Lubrication (Self Water / External / Oil)",              section: "Mechanical - Vertical", required: true,  searchHint: "Pump Datasheet/Specification" },
  { key: "thrust_bearing_type",     label: "Thrust Bearing Type (Antifriction/Tilting Pad)",                   section: "Mechanical - Vertical", required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "line_shaft_bearings",     label: "Line Shaft Bearings Requirement",                                   section: "Mechanical - Vertical", required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "bearing_span",            label: "Bearing Span / Column Length",                                      section: "Mechanical - Vertical", required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "shaft_column_thickness",  label: "Shaft Diameter / Column Pipe Thickness / Sole Plate Thickness",    section: "Mechanical - Vertical", required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "no_of_stages",            label: "Number of Stages",                                                  section: "Mechanical - Vertical", required: true,  searchHint: "Pump Datasheet/Specification" },
  { key: "forced_water_lubrication",label: "Forced Water Lubrication Details / Filters / Booster Pump",        section: "Mechanical - Vertical", required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "velocity_restriction",    label: "Any Velocity Restriction",                                          section: "Mechanical - Vertical", required: true,  searchHint: "Pump Datasheet/Specification" },
  { key: "shaft_transmission",      label: "Cardan / Transmission / Universal Joint / Direct Mounting",         section: "Mechanical - Vertical", required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "gear_box",                label: "Gear Box",                                                          section: "Mechanical - Vertical", required: false, searchHint: "Pump Datasheet/Specification" },

  // ── ELECTRICAL ────────────────────────────────────────────────────────────
  { key: "motor_design_standard",   label: "Motor Design Standard (IEC/NEMA/UL/FM) / Motor Design Standard IEC or NEMA", section: "Electrical", required: true, searchHint: "Motor Datasheet/Specification" },
  { key: "motor_location",          label: "Motor Location - Indoor / Outdoor / Location - Indoor / Outdoor",  section: "Electrical",            required: false, searchHint: "Motor Datasheet/Specification" },
  { key: "motor_mounting",          label: "Motor Mounting",                                                    section: "Electrical",            required: true,  searchHint: "Motor Datasheet/Specification" },
  { key: "motor_voltage_type",      label: "Motor Type - HT / HV / LV / LT / MV",                              section: "Electrical",            required: true,  searchHint: "Motor Datasheet/Specification" },
  { key: "voltage_freq_phase",      label: "Voltage / Frequency / Phase",                                       section: "Electrical",            required: true,  searchHint: "Motor Datasheet/Specification" },
  { key: "motor_ip_rating",         label: "Motor IP Rating (IP55/IP65/IP21/IP23/Explosion Proof) / IP Rating or Explosion Proof Motor Requirement", section: "Electrical", required: true, searchHint: "Motor Datasheet/Specification" },
  { key: "motor_cooling_type",      label: "Motor Cooling Type (TEFC/CACA/TETV/CACW/SPDP) / Cooling Type - TEFC", section: "Electrical",        required: true,  searchHint: "Motor Datasheet/Specification" },
  { key: "motor_bearing_type",      label: "Motor Bearing Type (DE/NDE) - Antifriction / Sleeve / Bearing Type (DE/NDE)", section: "Electrical", required: true, searchHint: "Motor Datasheet/Specification" },
  { key: "motor_lubrication",       label: "Motor Lubrication Type / Lubrication Type",                        section: "Electrical",            required: true,  searchHint: "Motor Datasheet/Specification" },
  { key: "motor_efficiency_guarantee", label: "Motor Efficiency Guarantee (100%/75%/50%/25%) / Motor Efficiency at 100%/75%/50%/25%", section: "Electrical", required: false, searchHint: "Motor Datasheet/Specification" },
  { key: "power_factor",            label: "Power Factor Guarantee / Power Factor 100%/75%/50%/25%",           section: "Electrical",            required: false, searchHint: "Motor Datasheet/Specification" },
  { key: "motor_applicable_spec",   label: "Motor Applicable Specification / Efficiency Class",                section: "Electrical",            required: false, searchHint: "Motor Datasheet/Specification" },
  { key: "end_of_curve_operation",  label: "Motor Required for End of Curve Operation",                        section: "Electrical",            required: false, searchHint: "Motor Datasheet/Specification" },
  { key: "starting_current",        label: "Starting Current Requirement",                                     section: "Electrical",            required: true,  searchHint: "Motor Datasheet/Specification" },
  { key: "starting_method",         label: "Starting Method (DOL / VFD / Soft Starter)",                       section: "Electrical",            required: true,  searchHint: "Motor Datasheet/Specification" },
  { key: "area_classification",     label: "Area of Classification",                                           section: "Electrical",            required: true,  searchHint: "Motor Datasheet/Specification" },
  { key: "painting_requirement",    label: "Non-Standard Painting Requirement (C3/C5 etc.) / Non-Standard Painting Requirement C3/C5", section: "Electrical", required: false, searchHint: "Motor Datasheet/Specification" },
  { key: "approved_makes",          label: "Approved Makes / List of Makes / Approved Make List",              section: "Electrical",            required: true,  searchHint: "Motor Datasheet/Specification" },
  { key: "vfd_suitable",            label: "VFD Driven / VFD Suitable",                                        section: "Electrical",            required: true,  searchHint: "Motor Datasheet/Specification" },
  { key: "temperature_rise_class",  label: "Temperature Rise Class",                                           section: "Electrical",            required: true,  searchHint: "Motor Datasheet/Specification" },
  { key: "shaft_type",              label: "Solid Shaft or Hollow Shaft",                                       section: "Electrical",            required: false, searchHint: "Motor Datasheet/Specification" },
  { key: "insulated_bearing",       label: "Insulated Bearing Requirement",                                    section: "Electrical",            required: false, searchHint: "Motor Datasheet/Specification" },
  { key: "vpi_requirement",         label: "Vacuum Pressure Impregnation (VPI) Requirement",                   section: "Electrical",            required: false, searchHint: "Motor Datasheet/Specification" },
  { key: "terminal_box_type",       label: "Terminal Box Type / Special Requirement / Terminal Box Type - Any Special Requirement", section: "Electrical", required: false, searchHint: "Motor Datasheet/Specification" },
  { key: "motor_canopy",            label: "Motor Canopy Required",                                             section: "Electrical",            required: false, searchHint: "Motor Datasheet/Specification" },
  { key: "motor_noise_level",       label: "Motor Noise Level Restriction / Noise Level Restriction",          section: "Electrical",            required: false, searchHint: "Motor Datasheet/Specification" },
  { key: "vfd_ss_type",             label: "VFD / Soft Starter Type (FCMA / with-without capacitor)",          section: "Electrical",            required: false, searchHint: "VFD/Soft Starter Datasheet" },
  { key: "vfd_location",            label: "VFD Location - Indoor / Outdoor",                                  section: "Electrical",            required: false, searchHint: "VFD/Soft Starter Datasheet" },
  { key: "vfd_voltage",             label: "VFD Voltage / Frequency / Phase",                                  section: "Electrical",            required: false, searchHint: "VFD/Soft Starter Datasheet" },
  { key: "vfd_bypass",              label: "VFD With / Without Bypass / Inline / With Bypass or Without Bypass Arrangement", section: "Electrical", required: false, searchHint: "VFD/Soft Starter Datasheet" },
  { key: "vfd_approved_makes",      label: "Approved Makes for VFD / Soft Starter",                            section: "Electrical",            required: false, searchHint: "VFD/Soft Starter Datasheet" },
  { key: "soft_starter_side",       label: "Soft Starter - Line Side or Neutral Side",                         section: "Electrical",            required: false, searchHint: "VFD/Soft Starter Datasheet" },
  { key: "sld_available",           label: "SLD Diagram Available",                                            section: "Electrical",            required: false, searchHint: "VFD/Soft Starter Datasheet" },

  // ── INSTRUMENTATION ───────────────────────────────────────────────────────
  { key: "pump_rtd_btd",            label: "Pump RTDs / BTDs / Resistance Temperature Detector (RTD) / Bearing Temperature Detector (BTD)", section: "Instrumentation", required: false, searchHint: "Instrument Specifications/Scope" },
  { key: "pump_temp_gauge",         label: "Pump Temperature Gauge",                                           section: "Instrumentation",       required: false, searchHint: "Instrument Specifications/Scope" },
  { key: "pump_pressure_gauge",     label: "Pump Pressure Gauge (Suction/Discharge) / Pressure Gauge - Discharge or Suction", section: "Instrumentation", required: false, searchHint: "Instrument Specifications/Scope" },
  { key: "pump_vibration_probes",   label: "Pump Vibration Probes / Accelerometers / Vibration Sensor for Pump", section: "Instrumentation",   required: false, searchHint: "Instrument Specifications/Scope" },
  { key: "pump_temp_transmitters",  label: "Pump Temperature Transmitters",                                    section: "Instrumentation",       required: false, searchHint: "Instrument Specifications/Scope" },
  { key: "pump_junction_box",       label: "Pump Junction Box / Junction Box (Pump)",                          section: "Instrumentation",       required: false, searchHint: "Instrument Specifications/Scope" },
  { key: "pump_cables",             label: "Pump Cables / Cables (Pump)",                                      section: "Instrumentation",       required: false, searchHint: "Instrument Specifications/Scope" },
  { key: "pump_vms_mcms",           label: "Pump VMS / MCMS System",                                           section: "Instrumentation",       required: false, searchHint: "Instrument Specifications/Scope" },
  { key: "motor_rtd_btd",           label: "Motor RTDs / BTDs",                                                section: "Instrumentation",       required: false, searchHint: "Instrument Specifications/Scope" },
  { key: "motor_temp_gauge",        label: "Motor Temperature Gauge / Dial Type Thermometer",                  section: "Instrumentation",       required: false, searchHint: "Instrument Specifications/Scope" },
  { key: "motor_vibration_probes",  label: "Motor Vibration Probes / Accelerometers / Vibration Sensor for Motor", section: "Instrumentation", required: false, searchHint: "Instrument Specifications/Scope" },
  { key: "motor_temp_transmitters", label: "Motor Temperature Transmitters",                                   section: "Instrumentation",       required: false, searchHint: "Instrument Specifications/Scope" },
  { key: "space_heater",            label: "Space Heater / Anti Condensation Heater",                         section: "Instrumentation",       required: false, searchHint: "Instrument Specifications/Scope" },
  { key: "current_transformers",    label: "Current Transformers (CT)",                                        section: "Instrumentation",       required: false, searchHint: "Instrument Specifications/Scope" },
  { key: "motor_junction_box",      label: "Motor Junction Box / Junction Box (Motor)",                        section: "Instrumentation",       required: false, searchHint: "Instrument Specifications/Scope" },
  { key: "motor_cables",            label: "Motor Cables / Cables (Motor)",                                    section: "Instrumentation",       required: false, searchHint: "Instrument Specifications/Scope" },
  { key: "motor_vms_mcms",          label: "Motor VMS / MCMS System",                                          section: "Instrumentation",       required: false, searchHint: "Instrument Specifications/Scope" },

  // ── FIRE FIGHTING ─────────────────────────────────────────────────────────
  { key: "fm_ul_approval",          label: "FM / UL Approval Requirement",                                     section: "Fire Fighting",         required: true,  searchHint: "Pump Datasheet/Specification" },
  { key: "nfpa_tac_pump",           label: "NFPA 20 / TAC Requirement (Pump)",                                 section: "Fire Fighting",         required: true,  searchHint: "Pump Datasheet/Specification" },
  { key: "ff_rpm_restriction",      label: "Fire Fighting RPM Restriction",                                    section: "Fire Fighting",         required: true,  searchHint: "Pump Datasheet/Specification" },
  { key: "engine_cooling_type",     label: "Engine Cooling (HE Cooled / Radiator Cooled)",                     section: "Fire Fighting",         required: true,  searchHint: "Engine Datasheet/Specification" },
  { key: "engine_fm_ul",            label: "Engine FM / UL Approval",                                          section: "Fire Fighting",         required: true,  searchHint: "Engine Datasheet/Specification" },
  { key: "engine_approved_makes",   label: "Engine Approved Makes",                                            section: "Fire Fighting",         required: true,  searchHint: "Engine Datasheet/Specification" },
  { key: "engine_rpm_restriction",  label: "Engine RPM Restriction",                                           section: "Fire Fighting",         required: true,  searchHint: "Engine Datasheet/Specification" },
  { key: "engine_area_classification", label: "Engine Area of Classification",                                 section: "Fire Fighting",         required: true,  searchHint: "Engine Datasheet/Specification" },
  { key: "engine_site_details",     label: "Engine Site Details (Location/Altitude/Temp/Humidity)",            section: "Fire Fighting",         required: true,  searchHint: "Engine Datasheet/Specification" },
  { key: "battery_type",            label: "Battery Type (Lead Acid / Ni-CAD)",                                section: "Fire Fighting",         required: false, searchHint: "Engine Datasheet/Specification" },
  { key: "silencer_type",           label: "Industrial / Residential Silencer / Spark Arrestor",               section: "Fire Fighting",         required: false, searchHint: "Engine Datasheet/Specification" },
  { key: "fuel_tank",               label: "Fuel Tank / Diesel Day Tank Details",                              section: "Fire Fighting",         required: false, searchHint: "Engine Datasheet/Specification" },
  { key: "fuel_tank_piping",        label: "Fuel Tank Piping",                                                 section: "Fire Fighting",         required: false, searchHint: "Engine Datasheet/Specification" },
  { key: "engine_exhaust_piping",   label: "Engine Exhaust Piping",                                            section: "Fire Fighting",         required: false, searchHint: "Engine Datasheet/Specification" },
  { key: "he_cooling_piping",       label: "HE Cooling Piping",                                                section: "Fire Fighting",         required: false, searchHint: "Engine Datasheet/Specification" },
  { key: "psv_prv",                 label: "Pressure Safety Valve / Pressure Regulating Valve",               section: "Fire Fighting",         required: false, searchHint: "Engine Datasheet/Specification" },
  { key: "crv",                     label: "Circulation Relief Valve (CRV)",                                   section: "Fire Fighting",         required: false, searchHint: "Engine Datasheet/Specification" },
  { key: "diesel_level_transmitter",label: "Diesel Tank Level Transmitter (Radar / Magnetic)",                 section: "Fire Fighting",         required: false, searchHint: "Engine Datasheet/Specification" },
  { key: "diesel_engine_panel",     label: "Diesel Engine Local Control Panel (SMPS/PLC/Thyristor)",           section: "Fire Fighting",         required: false, searchHint: "Engine Datasheet/Specification" },
  { key: "battery_charger_make",    label: "Battery Charger Make",                                             section: "Fire Fighting",         required: false, searchHint: "Engine Datasheet/Specification" },
  { key: "engine_gear_box",         label: "Engine Gear Box Approved Makes",                                   section: "Fire Fighting",         required: false, searchHint: "Engine Datasheet/Specification" },
  { key: "engine_gear_box_spec",    label: "Engine Gear Box Spec (FM/UL/AGMA/Service Factor)",                section: "Fire Fighting",         required: false, searchHint: "Engine Datasheet/Specification" },
  { key: "acoustic_enclosure",      label: "Acoustic Enclosure",                                               section: "Fire Fighting",         required: false, searchHint: "Engine Datasheet/Specification" },
  { key: "nfpa_tac_engine",         label: "NFPA 20 / TAC Requirement (Engine)",                               section: "Fire Fighting",         required: true,  searchHint: "Engine Datasheet/Specification" },

  // ── SPARES & TOOLS ────────────────────────────────────────────────────────
  { key: "commissioning_spares",    label: "Commissioning Spares Required",                                    section: "Spares & Tools",        required: false, searchHint: "Spares List/Scope of Supply" },
  { key: "mandatory_spares",        label: "Mandatory Spares / Spares List / Tools List",                     section: "Spares & Tools",        required: false, searchHint: "Spares List/Scope of Supply" },
  { key: "special_tools",           label: "Special Tools & Tackles",                                          section: "Spares & Tools",        required: false, searchHint: "Spares List/Tools List/Scope of Supply" },
  { key: "two_year_spares",         label: "2 Year Spares Required",                                           section: "Spares & Tools",        required: false, searchHint: "Spares List/Scope of Supply" },

  // ── ANALYSIS & STUDIES ────────────────────────────────────────────────────
  { key: "model_study_cfd",         label: "Sump Model Study / CFD / Transient / Torsional Analysis",         section: "Analysis & Studies",    required: false, searchHint: "Pump Datasheet/Specification/Scope" },

  // ── INSPECTION & TESTING ──────────────────────────────────────────────────
  { key: "performance_witness",     label: "Performance Witness (100% / 1 per Tag)",                          section: "Inspection & Testing",  required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "ndt_requirements",        label: "RT / UT / DP / NDT / IGC / PMI",                                  section: "Inspection & Testing",  required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "dynamic_balancing",       label: "Dynamic Balancing",                                                section: "Inspection & Testing",  required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "hydrotest_witness",       label: "Hydrotest Witness (100% / 1 per Tag)",                            section: "Inspection & Testing",  required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "dimension_witness",       label: "Dimension Witness",                                                section: "Inspection & Testing",  required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "site_test_sat",           label: "Site Test / SAT Guarantee / Site Test / SAT - Guarantee",         section: "Inspection & Testing",  required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "testing_standards",       label: "Testing Standards",                                                section: "Inspection & Testing",  required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "painting_dft_witness",    label: "Painting DFT & Shade Witness",                                    section: "Inspection & Testing",  required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "special_inspection",      label: "Any Special Inspection & Testing Requirement",                    section: "Inspection & Testing",  required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "tpi_agency",              label: "Third Party Inspection Agency List",                               section: "Inspection & Testing",  required: false, searchHint: "Pump Datasheet/Specification" },

  // ── DRAWINGS ──────────────────────────────────────────────────────────────
  { key: "pump_house_drawing",      label: "Pump House Drawing",                                               section: "Drawings",              required: false, searchHint: "Drawings" },
  { key: "existing_pump_drawing",   label: "Existing Pump Drawing",                                           section: "Drawings",              required: false, searchHint: "Drawings" },
  { key: "scheme_layout",           label: "Scheme Layout",                                                    section: "Drawings",              required: false, searchHint: "Drawings" },

  // ── COMMERCIAL ────────────────────────────────────────────────────────────
  { key: "warranty_period",         label: "Warranty / Guarantee Period",                                      section: "Commercial",            required: false, searchHint: "MR/Commercial/Terms-Conditions" },
  { key: "delivery_period",         label: "Delivery Period",                                                  section: "Commercial",            required: false, searchHint: "MR/Commercial/Terms-Conditions" },
  { key: "payment_terms",           label: "Payment Terms",                                                    section: "Commercial",            required: false, searchHint: "MR/Commercial/Terms-Conditions" },
  { key: "liquidated_damages",      label: "Liquidated Damages (LD) Clause",                                   section: "Commercial",            required: false, searchHint: "MR/Commercial/Terms-Conditions" },
  { key: "abg_pbg_cpbg",            label: "ABG / PBG / CPBG / SBLC",                                         section: "Commercial",            required: false, searchHint: "MR/Commercial/Terms-Conditions" },
];

export const IW_SECTIONS = [
  "General",
  "Operating Conditions",
  "Mechanical",
  "Mechanical - Vertical",
  "Electrical",
  "Instrumentation",
  "Fire Fighting",
  "Spares & Tools",
  "Analysis & Studies",
  "Inspection & Testing",
  "Drawings",
  "Commercial",
] as const;

export type IWSectionName = typeof IW_SECTIONS[number];


// ─────────────────────────────────────────────────────────────────────────────
// WASTEWATER MANAGEMENT SCHEMA
// (Fields from WW format with IW/BSC cross-terminology merged using " / ")
// ─────────────────────────────────────────────────────────────────────────────

export const WW_SCHEMA: FieldDefinition[] = [

  // ── GENERAL ───────────────────────────────────────────────────────────────
  { key: "client_name",             label: "Client Name / Contractor Name",                                     section: "General",               required: true,  searchHint: "MR/RFQ/Tender" },
  { key: "customer_ref",            label: "Customer Reference / Tender Number",                                section: "General",               required: false, searchHint: "MR/RFQ/Tender" },
  { key: "end_user",                label: "End User / End User Name",                                          section: "General",               required: true,  searchHint: "MR/RFQ/Tender" },
  { key: "consultant",              label: "Consultant / HVAC Consultant",                                      section: "General",               required: false, searchHint: "MR/RFQ/Tender" },
  { key: "tender_due_date",         label: "Tender Due Date",                                                   section: "General",               required: false, searchHint: "MR/RFQ/Tender" },
  { key: "project_name",            label: "Project Name",                                                      section: "General",               required: true,  searchHint: "MR/RFQ/Tender" },
  { key: "project_location",        label: "Project Location",                                                  section: "General",               required: true,  searchHint: "MR/RFQ/Tender" },
  { key: "project_site_details",    label: "Project Site Details",                                              section: "General",               required: false, searchHint: "MR/RFQ/Tender" },
  { key: "location_pump_house",     label: "Location / Stage / Pump House",                                     section: "General",               required: false, searchHint: "MR/RFQ/Tender" },
  { key: "altitude",                label: "Altitude / Altitude from Sea Level",                                section: "General",               required: true,  searchHint: "MR/RFQ/Tender" },
  { key: "ambient_temperature",     label: "Ambient Temperature",                                               section: "General",               required: true,  searchHint: "MR/RFQ/Tender" },
  { key: "humidity",                label: "Humidity",                                                          section: "General",               required: false, searchHint: "MR/RFQ/Tender" },

  // ── OPERATING CONDITIONS ──────────────────────────────────────────────────
  { key: "item_tag_name",           label: "Item Number / Tag Name / Item Number or Tag Name",                  section: "Operating Conditions",  required: true,  searchHint: "Pump Datasheet" },
  { key: "pump_type_detail",        label: "Type of Pump (Submersible/Non-Clog/Dry Pit/End Suction etc.) / End Suction / Horizontal Split Case / Monobloc", section: "Operating Conditions", required: true, searchHint: "Pump Datasheet" },
  { key: "qty_total_standby",       label: "Qty - Total / Standby / Working / Qty - Working / Assist or Standby", section: "Operating Conditions", required: true, searchHint: "Pump Datasheet" },
  { key: "application_usage",       label: "Application / Usage",                                               section: "Operating Conditions",  required: true,  searchHint: "Pump Datasheet" },
  { key: "service_type",            label: "Service - Continuous or Intermittent",                              section: "Operating Conditions",  required: true,  searchHint: "Pump Datasheet" },
  { key: "fluid_handled",           label: "Fluid Handled / Liquid Handled / Sewage / Sludge / Effluent",      section: "Operating Conditions",  required: true,  searchHint: "Pump Datasheet" },
  { key: "specific_gravity",        label: "Specific Gravity",                                                  section: "Operating Conditions",  required: true,  searchHint: "Pump Datasheet" },
  { key: "fluid_temperature",       label: "Fluid Temperature (Deg C) / Temperature - Deg C",                  section: "Operating Conditions",  required: true,  searchHint: "Pump Datasheet" },
  { key: "solids_tss_tds",          label: "Any Solids - TSS / TDS / Solid Size / Fibrous Content",            section: "Operating Conditions",  required: true,  searchHint: "Pump Datasheet" },
  { key: "viscosity_turbidity",     label: "Viscosity / Turbidity / pH Value",                                  section: "Operating Conditions",  required: true,  searchHint: "Pump Datasheet" },
  { key: "total_flow",              label: "Total Flow (m3/hr / LPS / Cusecs)",                                  section: "Operating Conditions",  required: true,  searchHint: "Pump Datasheet" },
  { key: "static_head",             label: "Static Head",                                                       section: "Operating Conditions",  required: true,  searchHint: "Pump Datasheet" },
  { key: "rated_flow",              label: "Rated Flow / Design Flow (m3/hr) / Rated Flow : Usgpm / m3/hr / LPM / Capacity", section: "Operating Conditions", required: true, searchHint: "Pump Datasheet" },
  { key: "rated_head",              label: "Rated Head / Design Head (m) / Rated Head : m / bar / Differential Head (for close loop system)", section: "Operating Conditions", required: true, searchHint: "Pump Datasheet" },
  { key: "suction_pressure",        label: "Suction Pressure / Suction Pressure kg/cm2 or Bar",                section: "Operating Conditions",  required: true,  searchHint: "Pump Datasheet" },
  { key: "npshr",                   label: "NPSHa (NPSH Available)",                                            section: "Operating Conditions",  required: true,  searchHint: "Pump Datasheet" },
  { key: "free_passage_diameter",   label: "Free Passage Diameter / Sphere Passage",                           section: "Operating Conditions",  required: true,  searchHint: "Pump Datasheet" },

  // ── MECHANICAL ────────────────────────────────────────────────────────────
  { key: "driver_type",             label: "Driver Type (Electric Motor / Diesel Engine / Steam Turbine)",      section: "Mechanical",            required: true,  searchHint: "Pump Datasheet/Specification" },
  { key: "pump_design_criteria",    label: "Pump Design Criteria",                                              section: "Mechanical",            required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "min_continuous_flow",     label: "Minimum Continuous Flow",                                           section: "Mechanical",            required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "pump_mounting_type",      label: "Type of Pump - Submersible / Dry Pit / Horizontal / Vertical / Mounting Type", section: "Mechanical", required: true, searchHint: "Pump Datasheet/Specification" },
  { key: "casing_type",             label: "Casing (Type / Mount / Split)",                                     section: "Mechanical",            required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "impeller_type",           label: "Impeller Type (Non-Clog / Vortex / Screw / Channel / Closed)",     section: "Mechanical",            required: true,  searchHint: "Pump Datasheet/Specification" },
  { key: "pump_min_efficiency",     label: "Pump Minimum Efficiency Criteria / Pump Minimum Efficiency Any Criteria", section: "Mechanical",    required: true,  searchHint: "Pump Datasheet/Specification" },
  { key: "npsha_npshr_criteria",    label: "NPSHa & NPSHr Criteria",                                            section: "Mechanical",            required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "shutoff_head_restriction",label: "Any Pump Shut Off Head Restriction",                                section: "Mechanical",            required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "speed_restriction",       label: "Speed Restriction / Speed in RPM or No. of Pole",                  section: "Mechanical",            required: true,  searchHint: "Pump Datasheet/Specification" },
  { key: "bep_flow_restriction",    label: "BEP Flow Zone % Restriction / BEP (Best Efficiency Point) Flow Zone % Requirement", section: "Mechanical", required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "bearing_lubrication",     label: "Bearing Lubrication (Grease or Oil) / No. of Grease Lubricators or Nipples", section: "Mechanical", required: true, searchHint: "Pump Datasheet/Specification" },
  { key: "seal_type",               label: "Gland Packing or Mechanical Seal / Sealing Type - Gland Packing / Mechanical Seal", section: "Mechanical", required: true, searchHint: "Pump Datasheet/Specification" },
  { key: "mechanical_seal_req",     label: "Mechanical Seal Specific Requirement / Mechanical Seal Working Pressure", section: "Mechanical",    required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "mawp",                    label: "MAWP / Pump Design Pressure / MAWP (Maximum Allowable Working Pressure)", section: "Mechanical",    required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "hydrotest_pressure",      label: "Hydrotest Pressure Requirement",                                    section: "Mechanical",            required: true,  searchHint: "Pump Datasheet/Specification" },
  { key: "pump_design_temp",        label: "Pump Design Temperature",                                           section: "Mechanical",            required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "parallel_operation",      label: "Parallel Operation - Yes or No / Parallel Operation Yes or No",    section: "Mechanical",            required: true,  searchHint: "Pump Datasheet/Specification" },
  { key: "existing_pumps_parallel", label: "Existing Pumps Parallel Operation / Existing Pumps - Parallel Operation (for replacement job)", section: "Mechanical", required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "existing_foundations",    label: "Existing Pump Foundations to Match / Existing Pump Foundations Details (for replacement job)", section: "Mechanical", required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "guaranteed_power",        label: "Guaranteed Power Consumption",                                      section: "Mechanical",            required: true,  searchHint: "Pump Datasheet/Specification" },
  { key: "pump_design_standard",    label: "Pump Design Standard / Applicable Code / Pump Design Standard or Applicable Code", section: "Mechanical", required: true, searchHint: "Pump Datasheet/Specification" },
  { key: "pump_testing_standard",   label: "Pump Testing Standard",                                             section: "Mechanical",            required: true,  searchHint: "Pump Datasheet/Specification" },
  { key: "tolerances",              label: "Permissible Tolerances - Flow / Head / Efficiency",                 section: "Mechanical",            required: true,  searchHint: "Pump Datasheet/Specification" },
  { key: "noise_limit",             label: "Any Noise Limit / Standard / Any Noise Limit or Standard",         section: "Mechanical",            required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "vibration_limit",         label: "Any Vibration Limit / Standard / Any Vibration Limit or Standard", section: "Mechanical",            required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "bearing_life",            label: "Bearing Life Requirement (L10 hours) / Bearing Life Requirement",  section: "Mechanical",            required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "moc_defined",             label: "Material of Construction Defined",                                  section: "Mechanical",            required: true,  searchHint: "Pump Datasheet/Specification" },
  { key: "moc_casing",              label: "MOC - Casing / Casing MOC",                                         section: "Mechanical",            required: true,  searchHint: "Pump Datasheet/Specification" },
  { key: "moc_impeller",            label: "MOC - Impeller",                                                    section: "Mechanical",            required: true,  searchHint: "Pump Datasheet/Specification" },
  { key: "moc_shaft",               label: "MOC - Shaft / Shaft MOC",                                           section: "Mechanical",            required: true,  searchHint: "Pump Datasheet/Specification" },
  { key: "moc_sleeve",              label: "MOC - Sleeve / Sleeve MOC",                                         section: "Mechanical",            required: true,  searchHint: "Pump Datasheet/Specification" },
  { key: "coating_required",        label: "Any Coating Required (Pump/Casing/Impeller) / Coating Requirement for Casings and Impeller", section: "Mechanical", required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "base_plate",              label: "Base Plate / Base Frame / Base Plate / Base Frame Special Anti-Corrosion Coating or CED", section: "Mechanical", required: true, searchHint: "Pump Datasheet/Specification/Scope" },
  { key: "companion_flanges",       label: "Companion Flanges / Companion Flanges Details",                    section: "Mechanical",            required: false, searchHint: "Pump Datasheet/Specification/Scope" },
  { key: "foundation_bolts",        label: "Foundation Bolts / Foundation Bolts Details",                      section: "Mechanical",            required: false, searchHint: "Pump Datasheet/Specification/Scope" },
  { key: "mechanical_seal_acc",     label: "Mechanical Seal (Accessory)",                                       section: "Mechanical",            required: true,  searchHint: "Pump Datasheet/Specification/Scope" },
  { key: "coupling_type",           label: "Coupling Type / Coupling Guard / Coupling Details",                section: "Mechanical",            required: true,  searchHint: "Pump Datasheet/Specification/Scope" },
  { key: "range_flow",              label: "Range of Operation Flow (+10% to -25%)",                            section: "Mechanical",            required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "range_head",              label: "Range of Operation Head (+10% to -25%)",                            section: "Mechanical",            required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "suction_pipe_size",       label: "Suction Pipeline Size (mm)",                                        section: "Mechanical",            required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "delivery_pipe_size",      label: "Delivery Pipeline Size (mm)",                                       section: "Mechanical",            required: false, searchHint: "Pump Datasheet/Specification" },

  // ── MECHANICAL - VERTICAL / SUBMERSIBLE ───────────────────────────────────
  { key: "vertical_type",           label: "Vertical Type - VS1 / VS4 / Submersible Type",                     section: "Mechanical - Vertical", required: true,  searchHint: "Pump Datasheet/Specification" },
  { key: "sump_depth",              label: "Sump Depth / Wet Well Depth",                                       section: "Mechanical - Vertical", required: true,  searchHint: "Pump Datasheet/Specification/Pump House Drawing" },
  { key: "pump_length",             label: "Pump Length / Suspension Length / Motor Cable Length",             section: "Mechanical - Vertical", required: true,  searchHint: "Pump Datasheet/Specification/Pump House Drawing" },
  { key: "water_levels",            label: "Low / Min / Max Water Level / Wet Well Water Levels",              section: "Mechanical - Vertical", required: true,  searchHint: "Pump Datasheet/Specification/Pump House Drawing" },
  { key: "sump_floor_levels",       label: "Sump Bottom / Pump Floor / Motor Floor / Valve Floor Level",        section: "Mechanical - Vertical", required: true,  searchHint: "Pump Datasheet/Specification/Pump House Drawing" },
  { key: "min_submergence",         label: "Minimum Submergence Criteria",                                      section: "Mechanical - Vertical", required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "no_of_stages",            label: "Number of Stages",                                                  section: "Mechanical - Vertical", required: true,  searchHint: "Pump Datasheet/Specification" },
  { key: "velocity_restriction",    label: "Any Velocity Restriction",                                          section: "Mechanical - Vertical", required: true,  searchHint: "Pump Datasheet/Specification" },
  { key: "auto_coupling_guide_rail",label: "Auto Coupling / Guide Rail / Rail System",                         section: "Mechanical - Vertical", required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "lifting_chain_arrangement",label: "Lifting Chain / Arrangement",                                     section: "Mechanical - Vertical", required: false, searchHint: "Pump Datasheet/Specification" },

  // ── ELECTRICAL ────────────────────────────────────────────────────────────
  { key: "motor_design_standard",   label: "Motor Design Standard (IEC/NEMA/UL/FM) / Motor Design Standard IEC or NEMA", section: "Electrical", required: true, searchHint: "Motor Datasheet/Specification" },
  { key: "motor_location",          label: "Motor Location - Indoor / Outdoor / Location - Indoor / Outdoor",  section: "Electrical",            required: false, searchHint: "Motor Datasheet/Specification" },
  { key: "motor_mounting",          label: "Motor Mounting / Submersible Motor Mounting",                      section: "Electrical",            required: true,  searchHint: "Motor Datasheet/Specification" },
  { key: "motor_voltage_type",      label: "Motor Type - HT / HV / LV / LT / MV",                              section: "Electrical",            required: true,  searchHint: "Motor Datasheet/Specification" },
  { key: "voltage_freq_phase",      label: "Voltage / Frequency / Phase",                                      section: "Electrical",            required: true,  searchHint: "Motor Datasheet/Specification" },
  { key: "motor_ip_rating",         label: "Motor IP Rating / IP68 (Submersible) / IP55/IP65 / Explosion Proof / IP Rating or Explosion Proof Motor Requirement", section: "Electrical", required: true, searchHint: "Motor Datasheet/Specification" },
  { key: "motor_cooling_type",      label: "Motor Cooling Type (TEFC/Water Jacket Cooled/Oil Cooled) / Cooling Type - TEFC", section: "Electrical", required: true, searchHint: "Motor Datasheet/Specification" },
  { key: "motor_bearing_type",      label: "Motor Bearing Type (DE/NDE) - Antifriction / Sleeve / Bearing Type (DE/NDE)", section: "Electrical", required: true, searchHint: "Motor Datasheet/Specification" },
  { key: "motor_lubrication",       label: "Motor Lubrication Type / Lubrication Type",                        section: "Electrical",            required: true,  searchHint: "Motor Datasheet/Specification" },
  { key: "motor_efficiency_guarantee", label: "Motor Efficiency Guarantee (100%/75%/50%/25%) / Motor Efficiency at 100%/75%/50%/25%", section: "Electrical", required: false, searchHint: "Motor Datasheet/Specification" },
  { key: "power_factor",            label: "Power Factor Guarantee / Power Factor 100%/75%/50%/25%",           section: "Electrical",            required: false, searchHint: "Motor Datasheet/Specification" },
  { key: "starting_current",        label: "Starting Current Requirement",                                     section: "Electrical",            required: true,  searchHint: "Motor Datasheet/Specification" },
  { key: "starting_method",         label: "Starting Method (DOL / VFD / Soft Starter)",                       section: "Electrical",            required: true,  searchHint: "Motor Datasheet/Specification" },
  { key: "area_classification",     label: "Area of Classification",                                           section: "Electrical",            required: true,  searchHint: "Motor Datasheet/Specification" },
  { key: "painting_requirement",    label: "Non-Standard Painting Requirement (C3/C5 etc.) / Non-Standard Painting Requirement C3/C5", section: "Electrical", required: false, searchHint: "Motor Datasheet/Specification" },
  { key: "approved_makes",          label: "Approved Makes / List of Makes / Approved Make List",              section: "Electrical",            required: true,  searchHint: "Motor Datasheet/Specification" },
  { key: "vfd_suitable",            label: "VFD Driven / VFD Suitable",                                        section: "Electrical",            required: true,  searchHint: "Motor Datasheet/Specification" },
  { key: "temperature_rise_class",  label: "Temperature Rise Class",                                           section: "Electrical",            required: true,  searchHint: "Motor Datasheet/Specification" },
  { key: "insulated_bearing",       label: "Insulated Bearing Requirement",                                    section: "Electrical",            required: false, searchHint: "Motor Datasheet/Specification" },
  { key: "vpi_requirement",         label: "Vacuum Pressure Impregnation (VPI) Requirement",                   section: "Electrical",            required: false, searchHint: "Motor Datasheet/Specification" },
  { key: "terminal_box_type",       label: "Terminal Box Type / Special Requirement / Terminal Box Type - Any Special Requirement", section: "Electrical",            required: false, searchHint: "Motor Datasheet/Specification" },
  { key: "motor_canopy",            label: "Motor Canopy Required",                                             section: "Electrical",            required: false, searchHint: "Motor Datasheet/Specification" },
  { key: "motor_noise_level",       label: "Motor Noise Level Restriction / Noise Level Restriction",          section: "Electrical",            required: false, searchHint: "Motor Datasheet/Specification" },
  { key: "vfd_ss_type",             label: "VFD / Soft Starter Type (FCMA / with-without capacitor)",          section: "Electrical",            required: false, searchHint: "VFD/Soft Starter Datasheet" },
  { key: "vfd_location",            label: "VFD Location - Indoor / Outdoor",                                  section: "Electrical",            required: false, searchHint: "VFD/Soft Starter Datasheet" },
  { key: "vfd_voltage",             label: "VFD Voltage / Frequency / Phase",                                  section: "Electrical",            required: false, searchHint: "VFD/Soft Starter Datasheet" },
  { key: "vfd_bypass",              label: "VFD With / Without Bypass / Inline / With Bypass or Without Bypass Arrangement", section: "Electrical",            required: false, searchHint: "VFD/Soft Starter Datasheet" },
  { key: "vfd_approved_makes",      label: "Approved Makes for VFD / Soft Starter",                            section: "Electrical",            required: false, searchHint: "VFD/Soft Starter Datasheet" },
  { key: "soft_starter_side",       label: "Soft Starter - Line Side or Neutral Side",                         section: "Electrical",            required: false, searchHint: "VFD/Soft Starter Datasheet" },
  { key: "sld_available",           label: "SLD Diagram Available",                                            section: "Electrical",            required: false, searchHint: "VFD/Soft Starter Datasheet" },

  // ── INSTRUMENTATION ───────────────────────────────────────────────────────
  { key: "pump_rtd_btd",            label: "Pump RTDs / BTDs / Resistance Temperature Detector (RTD) / Bearing Temperature Detector (BTD)", section: "Instrumentation",       required: false, searchHint: "Instrument Specifications/Scope" },
  { key: "pump_temp_gauge",         label: "Pump Temperature Gauge",                                           section: "Instrumentation",       required: false, searchHint: "Instrument Specifications/Scope" },
  { key: "pump_pressure_gauge",     label: "Pump Pressure Gauge (Suction/Discharge) / Pressure Gauge - Discharge or Suction", section: "Instrumentation",       required: false, searchHint: "Instrument Specifications/Scope" },
  { key: "pump_vibration_probes",   label: "Pump Vibration Probes / Accelerometers / Vibration Sensor for Pump", section: "Instrumentation",       required: false, searchHint: "Instrument Specifications/Scope" },
  { key: "pump_temp_transmitters",  label: "Pump Temperature Transmitters",                                    section: "Instrumentation",       required: false, searchHint: "Instrument Specifications/Scope" },
  { key: "pump_junction_box",       label: "Pump Junction Box / Junction Box (Pump)",                          section: "Instrumentation",       required: false, searchHint: "Instrument Specifications/Scope" },
  { key: "pump_cables",             label: "Pump Cables / Cables (Pump)",                                      section: "Instrumentation",       required: false, searchHint: "Instrument Specifications/Scope" },
  { key: "pump_vms_mcms",           label: "Pump VMS / MCMS System",                                           section: "Instrumentation",       required: false, searchHint: "Instrument Specifications/Scope" },
  { key: "motor_rtd_btd",           label: "Motor RTDs / BTDs",                                                section: "Instrumentation",       required: false, searchHint: "Instrument Specifications/Scope" },
  { key: "motor_temp_gauge",        label: "Motor Temperature Gauge / Dial Type Thermometer",                  section: "Instrumentation",       required: false, searchHint: "Instrument Specifications/Scope" },
  { key: "motor_vibration_probes",  label: "Motor Vibration Probes / Accelerometers / Vibration Sensor for Motor", section: "Instrumentation",   required: false, searchHint: "Instrument Specifications/Scope" },
  { key: "motor_temp_transmitters", label: "Motor Temperature Transmitters",                                   section: "Instrumentation",       required: false, searchHint: "Instrument Specifications/Scope" },
  { key: "space_heater",            label: "Space Heater / Anti Condensation Heater",                          section: "Instrumentation",       required: false, searchHint: "Instrument Specifications/Scope" },
  { key: "current_transformers",    label: "Current Transformers (CT)",                                        section: "Instrumentation",       required: false, searchHint: "Instrument Specifications/Scope" },
  { key: "motor_junction_box",      label: "Motor Junction Box / Junction Box (Motor)",                        section: "Instrumentation",       required: false, searchHint: "Instrument Specifications/Scope" },
  { key: "motor_cables",            label: "Motor Cables / Cables (Motor)",                                    section: "Instrumentation",       required: false, searchHint: "Instrument Specifications/Scope" },
  { key: "motor_vms_mcms",          label: "Motor VMS / MCMS System",                                          section: "Instrumentation",       required: false, searchHint: "Instrument Specifications/Scope" },
  { key: "submersible_cable_entry", label: "Submersible Motor Cable Entry / Cable Gland / Junction Box",       section: "Instrumentation",       required: false, searchHint: "Instrument Specifications/Scope" },
  { key: "leakage_sensor",          label: "Leakage Sensor / Moisture Sensor / Seal Failure Sensor",           section: "Instrumentation",       required: false, searchHint: "Instrument Specifications/Scope" },
  { key: "thermal_protection",      label: "Thermal Protection Relay / Motor PTC / Winding Thermistor",        section: "Instrumentation",       required: false, searchHint: "Instrument Specifications/Scope" },

  // ── SPARES & TOOLS ────────────────────────────────────────────────────────
  { key: "commissioning_spares",    label: "Commissioning Spares Required",                                    section: "Spares & Tools",        required: false, searchHint: "Spares List/Scope of Supply" },
  { key: "mandatory_spares",        label: "Mandatory Spares / Spares List / Tools List",                     section: "Spares & Tools",        required: false, searchHint: "Spares List/Scope of Supply" },
  { key: "special_tools",           label: "Special Tools & Tackles",                                          section: "Spares & Tools",        required: false, searchHint: "Spares List/Tools List/Scope of Supply" },
  { key: "two_year_spares",         label: "2 Year Spares Required",                                           section: "Spares & Tools",        required: false, searchHint: "Spares List/Scope of Supply" },

  // ── ANALYSIS & STUDIES ────────────────────────────────────────────────────
  { key: "model_study_cfd",         label: "Sump Model Study / CFD / Transient / Torsional Analysis",         section: "Analysis & Studies",    required: false, searchHint: "Pump Datasheet/Specification/Scope" },

  // ── INSPECTION & TESTING ──────────────────────────────────────────────────
  { key: "performance_witness",     label: "Performance Witness (100% / 1 per Tag)",                          section: "Inspection & Testing",  required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "ndt_requirements",        label: "RT / UT / DP / NDT / IGC / PMI",                                  section: "Inspection & Testing",  required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "dynamic_balancing",       label: "Dynamic Balancing",                                                section: "Inspection & Testing",  required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "hydrotest_witness",       label: "Hydrotest Witness (100% / 1 per Tag)",                            section: "Inspection & Testing",  required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "dimension_witness",       label: "Dimension Witness",                                                section: "Inspection & Testing",  required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "site_test_sat",           label: "Site Test / SAT Guarantee",                                        section: "Inspection & Testing",  required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "testing_standards",       label: "Testing Standards",                                                section: "Inspection & Testing",  required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "painting_dft_witness",    label: "Painting DFT & Shade Witness",                                    section: "Inspection & Testing",  required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "special_inspection",      label: "Any Special Inspection & Testing Requirement",                    section: "Inspection & Testing",  required: false, searchHint: "Pump Datasheet/Specification" },
  { key: "tpi_agency",              label: "Third Party Inspection Agency List",                               section: "Inspection & Testing",  required: false, searchHint: "Pump Datasheet/Specification" },

  // ── DRAWINGS ──────────────────────────────────────────────────────────────
  { key: "pump_house_drawing",      label: "Pump House Drawing",                                               section: "Drawings",              required: false, searchHint: "Drawings" },
  { key: "existing_pump_drawing",   label: "Existing Pump Drawing",                                           section: "Drawings",              required: false, searchHint: "Drawings" },
  { key: "scheme_layout",           label: "Scheme Layout",                                                    section: "Drawings",              required: false, searchHint: "Drawings" },
  { key: "wet_well_drawing",        label: "Wet Well / Sump Drawing",                                          section: "Drawings",              required: false, searchHint: "Drawings" },

  // ── COMMERCIAL ────────────────────────────────────────────────────────────
  { key: "warranty_period",         label: "Warranty / Guarantee Period",                                      section: "Commercial",            required: false, searchHint: "MR/Commercial/Terms-Conditions" },
  { key: "delivery_period",         label: "Delivery Period",                                                  section: "Commercial",            required: false, searchHint: "MR/Commercial/Terms-Conditions" },
  { key: "payment_terms",           label: "Payment Terms",                                                    section: "Commercial",            required: false, searchHint: "MR/Commercial/Terms-Conditions" },
  { key: "liquidated_damages",      label: "Liquidated Damages (LD) Clause",                                   section: "Commercial",            required: false, searchHint: "MR/Commercial/Terms-Conditions" },
  { key: "abg_pbg_cpbg",            label: "ABG / PBG / CPBG / SBLC",                                         section: "Commercial",            required: false, searchHint: "MR/Commercial/Terms-Conditions" },
];

export const WW_SECTIONS = [
  "General",
  "Operating Conditions",
  "Mechanical",
  "Mechanical - Vertical",
  "Electrical",
  "Instrumentation",
  "Spares & Tools",
  "Analysis & Studies",
  "Inspection & Testing",
  "Drawings",
  "Commercial",
] as const;

export type WWSectionName = typeof WW_SECTIONS[number];


// ─────────────────────────────────────────────────────────────────────────────
// SHARED HELPERS — work for any schema
// ─────────────────────────────────────────────────────────────────────────────

export const CHUNK_SIZE = 50;

export const getFieldsBySection = (
  schema: FieldDefinition[],
  section: string
) => schema.filter((f) => f.section === section);

export const getRequiredFields = (schema: FieldDefinition[]) =>
  schema.filter((f) => f.required);

export const getSchemaChunks = (schema: FieldDefinition[]): FieldDefinition[][] => {
  const chunks: FieldDefinition[][] = [];
  for (let i = 0; i < schema.length; i += CHUNK_SIZE) {
    chunks.push(schema.slice(i, i + CHUNK_SIZE));
  }
  return chunks;
};

export const initializeFields = (schema: FieldDefinition[]): Record<string, string> => {
  const obj: Record<string, string> = {};
  for (const f of schema) {
    obj[f.key] = "Not found";
  }
  return obj;
};

export const getFieldByKey = (schema: FieldDefinition[], key: string) =>
  schema.find((f) => f.key === key);


// ─────────────────────────────────────────────────────────────────────────────
// SCHEMA REGISTRY — map format name → schema + sections
// ─────────────────────────────────────────────────────────────────────────────

export type FormatKey = "BSC_HVAC" | "BSC_HYPN" | "IW" | "WW";

export const SCHEMA_REGISTRY = {
  BSC_HVAC: {
    schema: BSC_HVAC_SCHEMA,
    sections: BSC_HVAC_SECTIONS,
    label: "BSC - HVAC",
  },
  BSC_HYPN: {
    schema: BSC_HYPN_SCHEMA,
    sections: BSC_HYPN_SECTIONS,
    label: "BSC - HYPN",
  },
  IW: {
    schema: IW_SCHEMA,
    sections: IW_SECTIONS,
    label: "Industry & Water",
  },
  WW: {
    schema: WW_SCHEMA,
    sections: WW_SECTIONS,
    label: "Waste Water",
  },
} as const;