/**
 * Governed Welfare Scheme Catalogue and document slot requirements for DocuReady.
 * Aligns with docs/governance/SCHEME_SOURCE_AND_RULE_GOVERNANCE.md.
 *
 * Governance invariant:
 * - Only entries with approvalState === "OFFICIAL_SOURCE_VERIFIED" may bind
 *   eligibility or mandatory-document failures.
 * - Advisory entries (HUMAN_REVIEW_REQUIRED, SECONDARY_SOURCE_ONLY, UNVERIFIED)
 *   never invent eligibility thresholds, benefit amounts, or unverified URLs.
 */

import type { SchemeApprovalState } from "../../shared/types.ts";

export type SchemeCategory =
  | "Education/Scholarship"
  | "Pension/Social Support"
  | "Farmer/Agriculture"
  | "Disability/Assistance"
  | "Housing/Livelihood";

export type SchemeJurisdictionLevel = "Central" | "State";

export interface DocumentSlotRequirement {
  slot: string;
  label: string;
  description: string;
  mandatory: boolean;
  patterns: RegExp[];
}

export interface SchemeSourceRecord {
  rule_id: string;
  rule_version: string;
  scheme_id: string;
  issuing_authority: string;
  official_source_url: string;
  source_title: string;
  source_identifier: string;
  clause_page: string;
  published_at: string;
  effective_from: string;
  effective_to: string;
  retrieved_at: string;
  jurisdiction: "Central Government" | "Odisha Government" | "Other State Governments";
  sector:
    | "Scholarships and education assistance"
    | "Pension and social assistance"
    | "Health and medical assistance"
    | "Agriculture and farmer support"
    | "Housing and basic services"
    | "Disability support"
    | "Women, children and family welfare"
    | "Food security and ration-related schemes"
    | "Other officially documented welfare programmes";
  cohort: string;
  rule_text: string;
  interpretation: string;
  exceptions: string;
  reviewer: string;
  approval_state: SchemeApprovalState;
  next_recheck_at: string;
  conflicts: string;
}

export interface SchemeDefinition {
  schemeId: string;
  id: string;
  name: string;
  issuingAuthority: string;
  authority: string;
  description: string;
  jurisdiction: SchemeSourceRecord["jurisdiction"];
  jurisdictionLevel: SchemeJurisdictionLevel;
  category: SchemeCategory;
  sector: SchemeSourceRecord["sector"];
  beneficiaryCategory: string;
  cohort: string;
  officialSource: string;
  ruleVersion: string;
  effectiveFrom: string;
  effectiveTo: string;
  approvalState: SchemeApprovalState;
  applicableDocuments: string[];
  applicableChecks: string[];
  lastVerificationDate: string;
  nextReviewDate: string;
  sourceRecord: SchemeSourceRecord;
  slots: DocumentSlotRequirement[];
}

export interface SchemeRuleVersionMetadata {
  schemeId: string;
  ruleId: string;
  ruleVersion: string;
  approvalState: SchemeApprovalState;
  isBindingAllowed: boolean;
  effectiveFrom: string;
  effectiveTo: string;
  lastVerificationDate: string;
  nextReviewDate: string;
  isReviewDue: boolean;
}

export interface SchemeFilterOptions {
  query?: string;
  category?: SchemeCategory | "ALL";
  jurisdiction?: SchemeSourceRecord["jurisdiction"] | "ALL" | string;
  jurisdictionLevel?: SchemeJurisdictionLevel | "ALL";
  approvalState?: SchemeApprovalState | "ALL";
}

interface RawSchemeSeed {
  id: string;
  name: string;
  issuingAuthority: string;
  description: string;
  jurisdiction: SchemeSourceRecord["jurisdiction"];
  jurisdictionLevel: SchemeJurisdictionLevel;
  category: SchemeCategory;
  sector: SchemeSourceRecord["sector"];
  beneficiaryCategory: string;
  officialSource: string;
  ruleId: string;
  ruleVersion: string;
  sourceTitle: string;
  sourceIdentifier: string;
  clausePage: string;
  publishedAt: string;
  effectiveFrom: string;
  effectiveTo: string;
  lastVerificationDate: string;
  nextReviewDate: string;
  approvalState: SchemeApprovalState;
  ruleText: string;
  interpretation: string;
  exceptions: string;
  conflicts: string;
  applicableChecks: string[];
  slots: DocumentSlotRequirement[];
}

function buildSchemeDefinition(seed: RawSchemeSeed): SchemeDefinition {
  const sourceRecord: SchemeSourceRecord = {
    rule_id: seed.ruleId,
    rule_version: seed.ruleVersion,
    scheme_id: seed.id,
    issuing_authority: seed.issuingAuthority,
    official_source_url: seed.officialSource,
    source_title: seed.sourceTitle,
    source_identifier: seed.sourceIdentifier,
    clause_page: seed.clausePage,
    published_at: seed.publishedAt,
    effective_from: seed.effectiveFrom,
    effective_to: seed.effectiveTo,
    retrieved_at: seed.lastVerificationDate,
    jurisdiction: seed.jurisdiction,
    sector: seed.sector,
    cohort: seed.beneficiaryCategory,
    rule_text: seed.ruleText,
    interpretation: seed.interpretation,
    exceptions: seed.exceptions,
    reviewer: "Smarak (Lane B Governance Review)",
    approval_state: seed.approvalState,
    next_recheck_at: seed.nextReviewDate,
    conflicts: seed.conflicts
  };

  return {
    schemeId: seed.id,
    id: seed.id,
    name: seed.name,
    issuingAuthority: seed.issuingAuthority,
    authority: seed.issuingAuthority,
    description: seed.description,
    jurisdiction: seed.jurisdiction,
    jurisdictionLevel: seed.jurisdictionLevel,
    category: seed.category,
    sector: seed.sector,
    beneficiaryCategory: seed.beneficiaryCategory,
    cohort: seed.beneficiaryCategory,
    officialSource: seed.officialSource,
    ruleVersion: seed.ruleVersion,
    effectiveFrom: seed.effectiveFrom,
    effectiveTo: seed.effectiveTo,
    approvalState: seed.approvalState,
    applicableDocuments: seed.slots.map((s) => s.slot),
    applicableChecks: [...seed.applicableChecks],
    lastVerificationDate: seed.lastVerificationDate,
    nextReviewDate: seed.nextReviewDate,
    sourceRecord,
    slots: seed.slots
  };
}

const SCHEME_SEEDS: RawSchemeSeed[] = [
  // 1. Education/Scholarship (State - Odisha)
  {
    id: "odisha_post_matric",
    name: "Odisha Post-Matric Scholarship",
    issuingAuthority: "ST & SC Development, Minorities & Backward Classes Welfare Dept., Govt. of Odisha",
    description:
      "Post-matriculation scholarship preparation checklist for ST/SC/OBC/SEBC students in Odisha. Thresholds require verification against the active academic-year state notification.",
    jurisdiction: "Odisha Government",
    jurisdictionLevel: "State",
    category: "Education/Scholarship",
    sector: "Scholarships and education assistance",
    beneficiaryCategory: "ST, SC, OBC, SEBC post-matric students domiciled in Odisha",
    officialSource: "https://scholarship.odisha.gov.in/",
    ruleId: "SCH-OD-PMS-001",
    ruleVersion: "2026.11-baseline",
    sourceTitle: "State Scholarship Portal — Post-Matric Scholarship Guidelines",
    sourceIdentifier: "Odisha State Scholarship Portal (historical baseline 2026-11-13)",
    clausePage: "Eligibility & Required Enclosures (portal guidelines)",
    publishedAt: "Not independently verified for 2026-27 cycle",
    effectiveFrom: "2025-04-01",
    effectiveTo: "Pending annual circular verification",
    lastVerificationDate: "2026-11-13",
    nextReviewDate: "2026-12-15",
    approvalState: "HUMAN_REVIEW_REQUIRED",
    ruleText:
      "Requires application form, income certificate, caste certificate, residence certificate, qualifying marksheet, and bank passbook.",
    interpretation:
      "Advisory baseline pending annual circular check; verify category-specific income ceilings against the active state notification.",
    exceptions: "Category-specific income ceilings (e.g., ST/SC vs OBC/EBC) may vary by annual notification.",
    conflicts: "Existing baseline lacks full clause-level 2026-27 Gazette verification.",
    applicableChecks: [
      "document_legibility",
      "cross_doc_name",
      "cross_doc_dob",
      "income_cert_validity",
      "bank_ifsc_format",
      "advisory_slot_completeness"
    ],
    slots: [
      {
        slot: "APPLICATION_FORM",
        label: "Scheme Application Form",
        description: "Application form with applicant details and declarations.",
        mandatory: true,
        patterns: [/appl/i, /form/i, /app_/i]
      },
      {
        slot: "INCOME_CERT",
        label: "Income Certificate",
        description: "Competent revenue authority income certificate (verify active ceiling against current notification).",
        mandatory: true,
        patterns: [/income/i, /inc_/i, /tahasildar/i]
      },
      {
        slot: "CASTE_CERT",
        label: "Caste / Category Certificate",
        description: "Community certificate for ST, SC, OBC, or SEBC category.",
        mandatory: true,
        patterns: [/caste/i, /category/i, /community/i]
      },
      {
        slot: "RESIDENCE_CERT",
        label: "Residence / Domicile Certificate",
        description: "Proof of residence/domicile in Odisha.",
        mandatory: true,
        patterns: [/residence/i, /domicile/i, /nativity/i, /resi_/i]
      },
      {
        slot: "MARKSHEET",
        label: "Academic Marksheet",
        description: "Marksheet or grade report from qualifying examination.",
        mandatory: true,
        patterns: [/mark/i, /transcript/i, /grade/i, /academic/i]
      },
      {
        slot: "BANK_PASSBOOK",
        label: "Bank Passbook / Mandate",
        description: "Bank passbook showing account number and IFSC code.",
        mandatory: true,
        patterns: [/bank/i, /passbook/i, /account/i, /ifsc/i]
      }
    ]
  },

  // 2. Education/Scholarship (Central)
  {
    id: "general_scholarship",
    name: "General Merit-cum-Means Baseline",
    issuingAuthority: "National Scholarship Portal (Ministry of Electronics & IT / Nodal Ministries)",
    description: "Baseline multi-document preparation check for scholarship applications (advisory clerical baseline).",
    jurisdiction: "Central Government",
    jurisdictionLevel: "Central",
    category: "Education/Scholarship",
    sector: "Scholarships and education assistance",
    beneficiaryCategory: "Post-matric / merit-cum-means scholarship applicants",
    officialSource: "https://scholarships.gov.in/",
    ruleId: "SCH-IN-NSP-BASE-001",
    ruleVersion: "2026.11-baseline",
    sourceTitle: "NSP General Document Preparation Baseline",
    sourceIdentifier: "NSP Portal General Checklist",
    clausePage: "Applicant Document Checklist",
    publishedAt: "Not independently verified for current cycle",
    effectiveFrom: "2025-04-01",
    effectiveTo: "Pending scheme-specific circular",
    lastVerificationDate: "2026-11-13",
    nextReviewDate: "2026-12-15",
    approvalState: "SECONDARY_SOURCE_ONLY",
    ruleText: "Baseline check across application form, income certificate, academic marksheet, and bank account proof.",
    interpretation: "Advisory preparation baseline only; specific central ministry schemes may require additional enclosures.",
    exceptions: "Scheme-specific guidelines supersede this baseline.",
    conflicts: "None recorded; advisory baseline only.",
    applicableChecks: [
      "document_legibility",
      "cross_doc_name",
      "cross_doc_dob",
      "bank_ifsc_format",
      "advisory_slot_completeness"
    ],
    slots: [
      {
        slot: "APPLICATION_FORM",
        label: "Application Form",
        description: "Standard scheme application document.",
        mandatory: true,
        patterns: [/appl/i, /form/i]
      },
      {
        slot: "INCOME_CERT",
        label: "Income Certificate",
        description: "Financial means verification.",
        mandatory: true,
        patterns: [/income/i]
      },
      {
        slot: "MARKSHEET",
        label: "Academic Marksheet",
        description: "Merit qualification document.",
        mandatory: true,
        patterns: [/mark/i, /transcript/i]
      },
      {
        slot: "BANK_PASSBOOK",
        label: "Bank Account Proof",
        description: "Disbursement bank account details.",
        mandatory: true,
        patterns: [/bank/i, /passbook/i]
      }
    ]
  },

  // 3. Education/Scholarship (Central - NSP Central Sector)
  {
    id: "nsp_central_sector_scholarship_advisory",
    name: "Central Sector Scheme of Scholarship for College & University Students (Advisory)",
    issuingAuthority: "Department of Higher Education, Ministry of Education, Govt. of India",
    description:
      "Advisory document preparation checklist for Central Sector Scholarship on NSP. Eligibility cutoffs and annual family income limits must be verified on scholarships.gov.in.",
    jurisdiction: "Central Government",
    jurisdictionLevel: "Central",
    category: "Education/Scholarship",
    sector: "Scholarships and education assistance",
    beneficiaryCategory: "Meritorious college and university students (above Class XII board threshold)",
    officialSource: "https://scholarships.gov.in/",
    ruleId: "SCH-IN-CSSS-001",
    ruleVersion: "0.1-advisory",
    sourceTitle: "PM-USP Central Sector Scheme of Scholarship Guidelines",
    sourceIdentifier: "NSP Portal Scheme Listing (Pending clause verification)",
    clausePage: "Pending clause verification",
    publishedAt: "Pending",
    effectiveFrom: "Pending",
    effectiveTo: "Pending",
    lastVerificationDate: "2026-11-29",
    nextReviewDate: "2026-12-31",
    approvalState: "SECONDARY_SOURCE_ONLY",
    ruleText: "Advisory checklist: Class XII marksheet, income certificate, bank passbook, and Aadhaar/identity proof.",
    interpretation: "Advisory clerical readiness only; does not enforce unverified merit or income thresholds.",
    exceptions: "Renewal and fresh application enclosures differ per current Ministry of Education circular.",
    conflicts: "No verified rule pack; advisory only.",
    applicableChecks: ["document_legibility", "cross_doc_name", "bank_ifsc_format"],
    slots: [
      {
        slot: "MARKSHEET",
        label: "Class XII / Qualifying Marksheet",
        description: "Qualifying board/university marksheet.",
        mandatory: false,
        patterns: [/mark/i, /transcript/i, /grade/i]
      },
      {
        slot: "INCOME_CERT",
        label: "Income Certificate",
        description: "Parental/family annual income certificate.",
        mandatory: false,
        patterns: [/income/i, /inc_/i]
      },
      {
        slot: "AADHAAR",
        label: "Aadhaar Card",
        description: "Identity proof for NSP OTR/e-KYC.",
        mandatory: false,
        patterns: [/aadhaar/i, /uidai/i]
      },
      {
        slot: "BANK_PASSBOOK",
        label: "Bank Passbook",
        description: "DBT-enabled student bank account proof.",
        mandatory: false,
        patterns: [/bank/i, /passbook/i, /ifsc/i]
      }
    ]
  },

  // 4. Pension/Social Support (State - Odisha)
  {
    id: "odisha_madhu_babu_pension_advisory",
    name: "Madhu Babu Pension Yojana (Advisory Catalogue Entry)",
    issuingAuthority: "Dept. of Social Security & Empowerment of Persons with Disabilities, Govt. of Odisha",
    description:
      "Advisory catalogue entry for Odisha social-assistance pension preparation. Official clause verification pending.",
    jurisdiction: "Odisha Government",
    jurisdictionLevel: "State",
    category: "Pension/Social Support",
    sector: "Pension and social assistance",
    beneficiaryCategory: "Elderly, widow, and PwD residents of Odisha",
    officialSource: "https://ssepd.odisha.gov.in/",
    ruleId: "SCH-OD-MBPY-001",
    ruleVersion: "0.1-advisory",
    sourceTitle: "Madhu Babu Pension Yojana Guidelines",
    sourceIdentifier: "Pending Gazette/Circular Ingestion",
    clausePage: "Pending clause verification",
    publishedAt: "Pending",
    effectiveFrom: "Pending",
    effectiveTo: "Pending",
    lastVerificationDate: "2026-11-29",
    nextReviewDate: "2026-12-15",
    approvalState: "HUMAN_REVIEW_REQUIRED",
    ruleText: "Advisory catalogue placeholder; official age, income, and residency rules pending verification.",
    interpretation: "Runs general document legibility and cross-document consistency only.",
    exceptions: "Category-specific relaxations not yet encoded.",
    conflicts: "No verified rule pack; advisory only.",
    applicableChecks: ["document_legibility", "cross_doc_name", "bank_ifsc_format"],
    slots: [
      {
        slot: "AADHAAR",
        label: "Aadhaar Card",
        description: "Identity and age reference.",
        mandatory: false,
        patterns: [/aadhaar/i, /uidai/i]
      },
      {
        slot: "INCOME_CERT",
        label: "Income Certificate",
        description: "Annual income proof.",
        mandatory: false,
        patterns: [/income/i]
      },
      {
        slot: "RESIDENCE_CERT",
        label: "Residence Certificate",
        description: "Odisha domicile proof.",
        mandatory: false,
        patterns: [/residence/i, /domicile/i]
      },
      {
        slot: "BANK_PASSBOOK",
        label: "Bank Passbook",
        description: "Bank account details.",
        mandatory: false,
        patterns: [/bank/i, /passbook/i]
      }
    ]
  },

  // 5. Pension/Social Support (Central - NSAP Old Age)
  {
    id: "nsap_ignoaps_advisory",
    name: "Indira Gandhi National Old Age Pension Scheme (IGNOAPS / NSAP) (Advisory)",
    issuingAuthority: "Ministry of Rural Development, Govt. of India",
    description:
      "Advisory document preparation checklist for NSAP Old Age Pension. BPL/SECC eligibility and state top-up norms must be verified with the nodal block/municipality.",
    jurisdiction: "Central Government",
    jurisdictionLevel: "Central",
    category: "Pension/Social Support",
    sector: "Pension and social assistance",
    beneficiaryCategory: "Senior citizens belonging to eligible BPL households",
    officialSource: "https://nsap.nic.in/",
    ruleId: "SCH-IN-NSAP-OAP-001",
    ruleVersion: "0.1-advisory",
    sourceTitle: "NSAP Programme Guidelines — IGNOAPS",
    sourceIdentifier: "NSAP Portal Reference (Pending clause verification)",
    clausePage: "Pending clause verification",
    publishedAt: "Pending",
    effectiveFrom: "Pending",
    effectiveTo: "Pending",
    lastVerificationDate: "2026-11-29",
    nextReviewDate: "2026-12-31",
    approvalState: "SECONDARY_SOURCE_ONLY",
    ruleText: "Advisory checklist: Aadhaar/age proof, ration/BPL proof, residence proof, and bank passbook.",
    interpretation: "Advisory legibility and name/bank consistency check only.",
    exceptions: "State-specific age and BPL verification procedures apply.",
    conflicts: "No verified rule pack; advisory only.",
    applicableChecks: ["document_legibility", "cross_doc_name", "bank_ifsc_format"],
    slots: [
      {
        slot: "AADHAAR",
        label: "Aadhaar Card",
        description: "Identity and age reference.",
        mandatory: false,
        patterns: [/aadhaar/i, /uidai/i]
      },
      {
        slot: "BIRTH_CERT",
        label: "Age / Birth Proof",
        description: "Supporting age verification document if required.",
        mandatory: false,
        patterns: [/birth/i, /age/i]
      },
      {
        slot: "RATION_CARD",
        label: "Ration / BPL Card",
        description: "Household entitlement record.",
        mandatory: false,
        patterns: [/ration/i, /bpl/i, /nfsa/i]
      },
      {
        slot: "BANK_PASSBOOK",
        label: "Bank Passbook",
        description: "Pension disbursement bank account.",
        mandatory: false,
        patterns: [/bank/i, /passbook/i]
      }
    ]
  },

  // 6. Pension/Social Support (Central - NSAP Widow)
  {
    id: "nsap_ignwps_advisory",
    name: "Indira Gandhi National Widow Pension Scheme (IGNWPS / NSAP) (Advisory)",
    issuingAuthority: "Ministry of Rural Development, Govt. of India",
    description:
      "Advisory document preparation checklist for NSAP Widow Pension. Official age, BPL, and death-certificate requirements must be confirmed with the local sanctioning authority.",
    jurisdiction: "Central Government",
    jurisdictionLevel: "Central",
    category: "Pension/Social Support",
    sector: "Pension and social assistance",
    beneficiaryCategory: "Widows belonging to eligible BPL households",
    officialSource: "https://nsap.nic.in/",
    ruleId: "SCH-IN-NSAP-WP-001",
    ruleVersion: "0.1-advisory",
    sourceTitle: "NSAP Programme Guidelines — IGNWPS",
    sourceIdentifier: "NSAP Portal Reference (Pending clause verification)",
    clausePage: "Pending clause verification",
    publishedAt: "Pending",
    effectiveFrom: "Pending",
    effectiveTo: "Pending",
    lastVerificationDate: "2026-11-29",
    nextReviewDate: "2026-12-31",
    approvalState: "SECONDARY_SOURCE_ONLY",
    ruleText: "Advisory checklist: Aadhaar, residence proof, ration/BPL proof, and bank passbook.",
    interpretation: "Advisory legibility and cross-document consistency only.",
    exceptions: "Additional civil records (e.g. spouse death certificate) are verified by local authorities.",
    conflicts: "No verified rule pack; advisory only.",
    applicableChecks: ["document_legibility", "cross_doc_name", "bank_ifsc_format"],
    slots: [
      {
        slot: "AADHAAR",
        label: "Aadhaar Card",
        description: "Identity proof.",
        mandatory: false,
        patterns: [/aadhaar/i, /uidai/i]
      },
      {
        slot: "RESIDENCE_CERT",
        label: "Residence Certificate",
        description: "Local residence proof.",
        mandatory: false,
        patterns: [/residence/i, /domicile/i]
      },
      {
        slot: "RATION_CARD",
        label: "Ration / BPL Card",
        description: "Household entitlement record.",
        mandatory: false,
        patterns: [/ration/i, /bpl/i, /nfsa/i]
      },
      {
        slot: "BANK_PASSBOOK",
        label: "Bank Passbook",
        description: "Pension disbursement bank account.",
        mandatory: false,
        patterns: [/bank/i, /passbook/i]
      }
    ]
  },

  // 7. Farmer/Agriculture (Central)
  {
    id: "pm_kisan_advisory",
    name: "PM-KISAN Samman Nidhi (Advisory Catalogue Entry)",
    issuingAuthority: "Ministry of Agriculture & Farmers Welfare, Govt. of India",
    description: "Advisory catalogue entry. Official rule pack and land-record checks are pending source verification.",
    jurisdiction: "Central Government",
    jurisdictionLevel: "Central",
    category: "Farmer/Agriculture",
    sector: "Agriculture and farmer support",
    beneficiaryCategory: "Landholding farmer families",
    officialSource: "https://pmkisan.gov.in/",
    ruleId: "SCH-IN-PMKISAN-001",
    ruleVersion: "0.1-advisory",
    sourceTitle: "PM-KISAN Operational Guidelines",
    sourceIdentifier: "Pending Gazette/Circular Ingestion",
    clausePage: "Pending clause verification",
    publishedAt: "Pending",
    effectiveFrom: "Pending",
    effectiveTo: "Pending",
    lastVerificationDate: "2026-11-29",
    nextReviewDate: "2026-12-15",
    approvalState: "HUMAN_REVIEW_REQUIRED",
    ruleText: "Advisory catalogue placeholder; do not treat as verified eligibility criteria.",
    interpretation: "Runs only general identity/bank document legibility and cross-document checks.",
    exceptions: "Institutional and exclusion criteria not yet encoded.",
    conflicts: "No verified rule pack; advisory only.",
    applicableChecks: ["document_legibility", "cross_doc_name", "bank_ifsc_format"],
    slots: [
      {
        slot: "AADHAAR",
        label: "Aadhaar Card",
        description: "Identity proof for e-KYC.",
        mandatory: false,
        patterns: [/aadhaar/i, /uidai/i]
      },
      {
        slot: "LAND_RECORD",
        label: "Land Record / RoR",
        description: "Cultivable landholding record (RoR/Khatauni).",
        mandatory: false,
        patterns: [/land/i, /ror/i, /patta/i, /khata/i]
      },
      {
        slot: "BANK_PASSBOOK",
        label: "Bank Passbook",
        description: "DBT-enabled bank account proof.",
        mandatory: false,
        patterns: [/bank/i, /passbook/i]
      }
    ]
  },

  // 8. Farmer/Agriculture (State - Odisha)
  {
    id: "odisha_cm_kisan_kalia_advisory",
    name: "Odisha CM-KISAN / KALIA (Advisory Catalogue Entry)",
    issuingAuthority: "Dept. of Agriculture & Farmers' Empowerment, Govt. of Odisha",
    description:
      "Advisory document preparation checklist for Odisha farmer assistance. Official eligibility and exclusion criteria require verification on the state portal.",
    jurisdiction: "Odisha Government",
    jurisdictionLevel: "State",
    category: "Farmer/Agriculture",
    sector: "Agriculture and farmer support",
    beneficiaryCategory: "Small, marginal, and landless agricultural households in Odisha",
    officialSource: "https://kalia.odisha.gov.in/",
    ruleId: "SCH-OD-KALIA-001",
    ruleVersion: "0.1-advisory",
    sourceTitle: "CM-KISAN / KALIA Portal Guidelines",
    sourceIdentifier: "Pending Gazette/Circular Ingestion",
    clausePage: "Pending clause verification",
    publishedAt: "Pending",
    effectiveFrom: "Pending",
    effectiveTo: "Pending",
    lastVerificationDate: "2026-11-29",
    nextReviewDate: "2026-12-31",
    approvalState: "SECONDARY_SOURCE_ONLY",
    ruleText: "Advisory checklist: Aadhaar, land record / RoR (if applicable), ration card, and bank passbook.",
    interpretation: "Advisory legibility and cross-document name/bank checks only.",
    exceptions: "Landless agricultural household criteria differ from small/marginal farmer criteria.",
    conflicts: "No verified rule pack; advisory only.",
    applicableChecks: ["document_legibility", "cross_doc_name", "bank_ifsc_format"],
    slots: [
      {
        slot: "AADHAAR",
        label: "Aadhaar Card",
        description: "Identity proof.",
        mandatory: false,
        patterns: [/aadhaar/i, /uidai/i]
      },
      {
        slot: "LAND_RECORD",
        label: "Land Record / RoR",
        description: "Record of Rights for landholding farmers.",
        mandatory: false,
        patterns: [/land/i, /ror/i, /patta/i, /khata/i]
      },
      {
        slot: "RATION_CARD",
        label: "Ration Card",
        description: "Household verification document.",
        mandatory: false,
        patterns: [/ration/i, /nfsa/i]
      },
      {
        slot: "BANK_PASSBOOK",
        label: "Bank Passbook",
        description: "DBT-linked bank account proof.",
        mandatory: false,
        patterns: [/bank/i, /passbook/i]
      }
    ]
  },

  // 9. Disability/Assistance (Central)
  {
    id: "udid_adip_advisory",
    name: "UDID & Assistance to Disabled Persons (ADIP) (Advisory)",
    issuingAuthority: "Dept. of Empowerment of Persons with Disabilities (DEPwD), Govt. of India",
    description:
      "Advisory document preparation checklist for UDID card and ADIP assistive device support. Disability percentage and income norms must be verified against current DEPwD guidelines.",
    jurisdiction: "Central Government",
    jurisdictionLevel: "Central",
    category: "Disability/Assistance",
    sector: "Disability support",
    beneficiaryCategory: "Persons with Disabilities (PwD) holding or applying for UDID",
    officialSource: "https://www.swavlambancard.gov.in/",
    ruleId: "SCH-IN-UDID-001",
    ruleVersion: "0.1-advisory",
    sourceTitle: "Swavlamban (UDID) & ADIP Scheme Portal",
    sourceIdentifier: "DEPwD Portal Reference (Pending clause verification)",
    clausePage: "Pending clause verification",
    publishedAt: "Pending",
    effectiveFrom: "Pending",
    effectiveTo: "Pending",
    lastVerificationDate: "2026-11-29",
    nextReviewDate: "2026-12-31",
    approvalState: "SECONDARY_SOURCE_ONLY",
    ruleText: "Advisory checklist: Disability/UDID certificate, Aadhaar, income certificate, and residence proof.",
    interpretation: "Advisory legibility and cross-document name consistency only.",
    exceptions: "Medical board assessment rules are outside automated document checks.",
    conflicts: "No verified rule pack; advisory only.",
    applicableChecks: ["document_legibility", "cross_doc_name"],
    slots: [
      {
        slot: "DISABILITY_CERT",
        label: "Disability Certificate / UDID",
        description: "Medical board disability certificate or UDID card.",
        mandatory: false,
        patterns: [/disability/i, /udid/i, /pwd/i]
      },
      {
        slot: "AADHAAR",
        label: "Aadhaar Card",
        description: "Identity proof.",
        mandatory: false,
        patterns: [/aadhaar/i, /uidai/i]
      },
      {
        slot: "INCOME_CERT",
        label: "Income Certificate",
        description: "Family income proof for assistive device subsidies.",
        mandatory: false,
        patterns: [/income/i]
      },
      {
        slot: "RESIDENCE_CERT",
        label: "Residence Certificate",
        description: "Address / domicile proof.",
        mandatory: false,
        patterns: [/residence/i, /domicile/i]
      }
    ]
  },

  // 10. Disability/Assistance (State - Odisha)
  {
    id: "odisha_bbsa_disability_advisory",
    name: "Bhima Bhoi Bhinnakhyama Samarthya Abhiyan (BBSA) (Advisory)",
    issuingAuthority: "SSEPD Dept., Govt. of Odisha",
    description:
      "Advisory checklist for Odisha disability assessment and assistance camps. Official circular verification pending.",
    jurisdiction: "Odisha Government",
    jurisdictionLevel: "State",
    category: "Disability/Assistance",
    sector: "Disability support",
    beneficiaryCategory: "Persons with Disabilities domiciled in Odisha",
    officialSource: "https://ssepd.odisha.gov.in/",
    ruleId: "SCH-OD-BBSA-001",
    ruleVersion: "0.1-advisory",
    sourceTitle: "SSEPD Odisha — BBSA Guidelines",
    sourceIdentifier: "Pending Gazette/Circular Ingestion",
    clausePage: "Pending clause verification",
    publishedAt: "Pending",
    effectiveFrom: "Pending",
    effectiveTo: "Pending",
    lastVerificationDate: "2026-11-29",
    nextReviewDate: "2026-12-31",
    approvalState: "HUMAN_REVIEW_REQUIRED",
    ruleText: "Advisory checklist: Disability/UDID certificate, Aadhaar, residence certificate, and bank passbook.",
    interpretation: "Advisory legibility and cross-document consistency only.",
    exceptions: "Camp-specific medical board requirements apply.",
    conflicts: "No verified rule pack; advisory only.",
    applicableChecks: ["document_legibility", "cross_doc_name", "bank_ifsc_format"],
    slots: [
      {
        slot: "DISABILITY_CERT",
        label: "Disability Certificate / UDID",
        description: "UDID or medical board certificate.",
        mandatory: false,
        patterns: [/disability/i, /udid/i, /pwd/i]
      },
      {
        slot: "AADHAAR",
        label: "Aadhaar Card",
        description: "Identity proof.",
        mandatory: false,
        patterns: [/aadhaar/i, /uidai/i]
      },
      {
        slot: "RESIDENCE_CERT",
        label: "Residence Certificate",
        description: "Odisha domicile proof.",
        mandatory: false,
        patterns: [/residence/i, /domicile/i]
      },
      {
        slot: "BANK_PASSBOOK",
        label: "Bank Passbook",
        description: "Bank account proof.",
        mandatory: false,
        patterns: [/bank/i, /passbook/i]
      }
    ]
  },

  // 11. Housing/Livelihood (Central)
  {
    id: "pmay_gramin_advisory",
    name: "Pradhan Mantri Awaas Yojana - Gramin (PMAY-G) (Advisory)",
    issuingAuthority: "Ministry of Rural Development, Govt. of India",
    description:
      "Advisory document preparation checklist for PMAY-G rural housing assistance. SECC/Awaas+ inclusion and Gram Sabha verification govern actual eligibility.",
    jurisdiction: "Central Government",
    jurisdictionLevel: "Central",
    category: "Housing/Livelihood",
    sector: "Housing and basic services",
    beneficiaryCategory: "Eligible rural households listed under SECC / Awaas+",
    officialSource: "https://pmayg.nic.in/",
    ruleId: "SCH-IN-PMAYG-001",
    ruleVersion: "0.1-advisory",
    sourceTitle: "PMAY-G Framework for Implementation",
    sourceIdentifier: "PMAY-G Portal Reference (Pending clause verification)",
    clausePage: "Pending clause verification",
    publishedAt: "Pending",
    effectiveFrom: "Pending",
    effectiveTo: "Pending",
    lastVerificationDate: "2026-11-29",
    nextReviewDate: "2026-12-31",
    approvalState: "SECONDARY_SOURCE_ONLY",
    ruleText: "Advisory checklist: Aadhaar, bank passbook, residence/land record, and ration/job card.",
    interpretation: "Advisory legibility and cross-document consistency only.",
    exceptions: "SECC/Awaas+ priority list and Gram Sabha approval are authoritative.",
    conflicts: "No verified rule pack; advisory only.",
    applicableChecks: ["document_legibility", "cross_doc_name", "bank_ifsc_format"],
    slots: [
      {
        slot: "AADHAAR",
        label: "Aadhaar Card",
        description: "Beneficiary identity proof.",
        mandatory: false,
        patterns: [/aadhaar/i, /uidai/i]
      },
      {
        slot: "BANK_PASSBOOK",
        label: "Bank Passbook",
        description: "DBT-enabled bank account proof.",
        mandatory: false,
        patterns: [/bank/i, /passbook/i]
      },
      {
        slot: "RESIDENCE_CERT",
        label: "Residence / Domicile Proof",
        description: "Local residence proof.",
        mandatory: false,
        patterns: [/residence/i, /domicile/i]
      },
      {
        slot: "LAND_RECORD",
        label: "Land / Homestead Record",
        description: "Homestead land document if applicable.",
        mandatory: false,
        patterns: [/land/i, /ror/i, /patta/i]
      }
    ]
  },

  // 12. Housing/Livelihood (State - Odisha)
  {
    id: "odisha_subhadra_advisory",
    name: "Subhadra Yojana (Advisory Catalogue Entry)",
    issuingAuthority: "Dept. of Women & Child Development, Govt. of Odisha",
    description:
      "Advisory document preparation checklist for Odisha Subhadra Yojana. Official SOP, age/exclusion criteria, and e-KYC norms require verification against the active state SOP.",
    jurisdiction: "Odisha Government",
    jurisdictionLevel: "State",
    category: "Housing/Livelihood",
    sector: "Women, children and family welfare",
    beneficiaryCategory: "Eligible women residents of Odisha",
    officialSource: "https://subhadra.odisha.gov.in/",
    ruleId: "SCH-OD-SUBHADRA-001",
    ruleVersion: "0.1-advisory",
    sourceTitle: "Subhadra Yojana Standard Operating Procedure",
    sourceIdentifier: "Pending Gazette/SOP Ingestion",
    clausePage: "Pending clause verification",
    publishedAt: "Pending",
    effectiveFrom: "Pending",
    effectiveTo: "Pending",
    lastVerificationDate: "2026-11-29",
    nextReviewDate: "2026-12-31",
    approvalState: "HUMAN_REVIEW_REQUIRED",
    ruleText: "Advisory checklist: Aadhaar, DBT-enabled bank passbook, ration card, and residence proof.",
    interpretation: "Advisory legibility and cross-document consistency only; does not enforce unverified SOP exclusions.",
    exceptions: "Exclusion criteria in the official state SOP govern eligibility.",
    conflicts: "No verified rule pack; advisory only.",
    applicableChecks: ["document_legibility", "cross_doc_name", "bank_ifsc_format"],
    slots: [
      {
        slot: "AADHAAR",
        label: "Aadhaar Card",
        description: "Aadhaar for e-KYC and DBT seeding.",
        mandatory: false,
        patterns: [/aadhaar/i, /uidai/i]
      },
      {
        slot: "BANK_PASSBOOK",
        label: "Bank Passbook",
        description: "Aadhaar-seeded DBT bank account proof.",
        mandatory: false,
        patterns: [/bank/i, /passbook/i]
      },
      {
        slot: "RATION_CARD",
        label: "Ration / NFSA Card",
        description: "NFSA/SFSS household record if applicable.",
        mandatory: false,
        patterns: [/ration/i, /nfsa/i]
      },
      {
        slot: "RESIDENCE_CERT",
        label: "Residence Certificate",
        description: "Odisha residence proof.",
        mandatory: false,
        patterns: [/residence/i, /domicile/i]
      }
    ]
  },

  // 13. Housing/Livelihood (Central - MGNREGS)
  {
    id: "mgnregs_livelihood_advisory",
    name: "Mahatma Gandhi NREGS Livelihood Job Card (Advisory)",
    issuingAuthority: "Ministry of Rural Development, Govt. of India",
    description:
      "Advisory document preparation checklist for MGNREGS rural wage-employment registration and DBT linkage.",
    jurisdiction: "Central Government",
    jurisdictionLevel: "Central",
    category: "Housing/Livelihood",
    sector: "Other officially documented welfare programmes",
    beneficiaryCategory: "Adult members of rural households willing to do unskilled manual work",
    officialSource: "https://nrega.nic.in/",
    ruleId: "SCH-IN-MGNREGS-001",
    ruleVersion: "0.1-advisory",
    sourceTitle: "MGNREGA Operational Guidelines",
    sourceIdentifier: "NREGA Portal Reference (Pending clause verification)",
    clausePage: "Pending clause verification",
    publishedAt: "Pending",
    effectiveFrom: "Pending",
    effectiveTo: "Pending",
    lastVerificationDate: "2026-11-29",
    nextReviewDate: "2026-12-31",
    approvalState: "SECONDARY_SOURCE_ONLY",
    ruleText: "Advisory checklist: Aadhaar, residence proof, and bank passbook for wage DBT.",
    interpretation: "Advisory legibility and cross-document consistency only.",
    exceptions: "Gram Panchayat registration rules govern job card issuance.",
    conflicts: "No verified rule pack; advisory only.",
    applicableChecks: ["document_legibility", "cross_doc_name", "bank_ifsc_format"],
    slots: [
      {
        slot: "AADHAAR",
        label: "Aadhaar Card",
        description: "Worker identity proof.",
        mandatory: false,
        patterns: [/aadhaar/i, /uidai/i]
      },
      {
        slot: "RESIDENCE_CERT",
        label: "Residence Proof",
        description: "Gram Panchayat residence verification.",
        mandatory: false,
        patterns: [/residence/i, /domicile/i]
      },
      {
        slot: "BANK_PASSBOOK",
        label: "Bank Passbook",
        description: "Wage payment bank account details.",
        mandatory: false,
        patterns: [/bank/i, /passbook/i]
      }
    ]
  }
];

export const SUPPORTED_SCHEMES: SchemeDefinition[] = SCHEME_SEEDS.map(buildSchemeDefinition);

export function getSchemeById(schemeId: string): SchemeDefinition | null {
  if (!schemeId || typeof schemeId !== "string") {
    return null;
  }
  const normalized = schemeId.trim();
  if (!normalized) {
    return null;
  }
  return SUPPORTED_SCHEMES.find((s) => s.id === normalized || s.schemeId === normalized) ?? null;
}

export function isSchemeVerifiedForBindingChecks(scheme: SchemeDefinition): boolean {
  return scheme.sourceRecord.approval_state === "OFFICIAL_SOURCE_VERIFIED";
}

export function searchSchemes(options: SchemeFilterOptions = {}): SchemeDefinition[] {
  const q = (options.query ?? "").trim().toLowerCase();
  const category = options.category ?? "ALL";
  const jurisdiction = options.jurisdiction ?? "ALL";
  const jurisdictionLevel = options.jurisdictionLevel ?? "ALL";
  const approvalState = options.approvalState ?? "ALL";

  return SUPPORTED_SCHEMES.filter((s) => {
    if (category !== "ALL" && s.category !== category) {
      return false;
    }
    if (jurisdiction !== "ALL" && s.jurisdiction !== jurisdiction) {
      return false;
    }
    if (jurisdictionLevel !== "ALL" && s.jurisdictionLevel !== jurisdictionLevel) {
      return false;
    }
    if (approvalState !== "ALL" && s.approvalState !== approvalState) {
      return false;
    }
    if (!q) {
      return true;
    }
    return (
      s.schemeId.toLowerCase().includes(q) ||
      s.name.toLowerCase().includes(q) ||
      s.issuingAuthority.toLowerCase().includes(q) ||
      s.category.toLowerCase().includes(q) ||
      s.jurisdiction.toLowerCase().includes(q) ||
      s.beneficiaryCategory.toLowerCase().includes(q) ||
      s.description.toLowerCase().includes(q)
    );
  });
}

export function filterSchemesByCategory(category: SchemeCategory | "ALL"): SchemeDefinition[] {
  return searchSchemes({ category });
}

export function filterSchemesByJurisdiction(
  jurisdiction: SchemeSourceRecord["jurisdiction"] | "ALL" | string
): SchemeDefinition[] {
  return searchSchemes({ jurisdiction });
}

export function filterSchemesByApprovalState(approvalState: SchemeApprovalState | "ALL"): SchemeDefinition[] {
  return searchSchemes({ approvalState });
}

export function getSchemeRuleVersionMetadata(
  scheme: SchemeDefinition,
  asOfIso?: string
): SchemeRuleVersionMetadata {
  const isBindingAllowed = isSchemeVerifiedForBindingChecks(scheme);
  const nextReview = scheme.nextReviewDate;
  const isReviewDue = Boolean(
    asOfIso &&
      /^\d{4}-\d{2}-\d{2}$/.test(asOfIso) &&
      /^\d{4}-\d{2}-\d{2}$/.test(nextReview) &&
      asOfIso >= nextReview
  );
  return {
    schemeId: scheme.schemeId,
    ruleId: scheme.sourceRecord.rule_id,
    ruleVersion: scheme.ruleVersion,
    approvalState: scheme.approvalState,
    isBindingAllowed,
    effectiveFrom: scheme.effectiveFrom,
    effectiveTo: scheme.effectiveTo,
    lastVerificationDate: scheme.lastVerificationDate,
    nextReviewDate: nextReview,
    isReviewDue
  };
}

export function matchDocumentToSlot(
  fileName: string,
  scheme: SchemeDefinition
): DocumentSlotRequirement | null {
  for (const slotReq of scheme.slots) {
    for (const pattern of slotReq.patterns) {
      if (pattern.test(fileName)) {
        return slotReq;
      }
    }
  }
  return null;
}
