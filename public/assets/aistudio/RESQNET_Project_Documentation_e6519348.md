# RESQNET — Project Documentation

> **Project tagline:** When the network fails, response information should still survive.
>
> **Document status:** Working project specification  
> **Version:** 1.0  
> **Prepared:** 25 November 2026  
> **Project category (proposed):** Open Innovation  
> **Team:** To be confirmed

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Problem Statement](#2-problem-statement)
3. [Vision, Objectives and Design Principles](#3-vision-objectives-and-design-principles)
4. [Users and Access Roles](#4-users-and-access-roles)
5. [Feature Catalogue](#5-feature-catalogue)
   - [5.1 Offline-First Mobile Application](#51-offline-first-mobile-application)
   - [5.2 Offline Maps and Geospatial Information](#52-offline-maps-and-geospatial-information)
   - [5.3 Structured Incident Reporting](#53-structured-incident-reporting)
   - [5.4 Resource and Facility Status Reporting](#54-resource-and-facility-status-reporting)
   - [5.5 Local Storage and Pending Queue](#55-local-storage-and-pending-queue)
   - [5.6 Automatic Internet Synchronization](#56-automatic-internet-synchronization)
   - [5.7 Central Control-Centre Dashboard](#57-central-control-centre-dashboard)
   - [5.8 Role-Based Access and Public Information](#58-role-based-access-and-public-information)
   - [5.9 Direct Phone-to-Phone Data Transfer](#59-direct-phone-to-phone-data-transfer)
   - [5.10 Store-and-Forward / Multi-Device Relaying](#510-store-and-forward--multi-device-relaying)
   - [5.11 Voice Communication and Voice-to-Text](#511-voice-communication-and-voice-to-text)
   - [5.12 Resource Matching and Allocation Recommendations](#512-resource-matching-and-allocation-recommendations)
   - [5.13 Alerts and Public Safety Information](#513-alerts-and-public-safety-information)
   - [5.14 Audit, Verification and Data Freshness](#514-audit-verification-and-data-freshness)
   - [5.15 Future IoT and Data Analytics](#515-future-iot-and-data-analytics)
6. [System Architecture](#6-system-architecture)
7. [Core Workflows](#7-core-workflows)
8. [Data Model and Example Payloads](#8-data-model-and-example-payloads)
9. [Recommended Technology Stack](#9-recommended-technology-stack)
10. [Security, Privacy and Reliability](#10-security-privacy-and-reliability)
11. [Feasibility, Constraints and Risks](#11-feasibility-constraints-and-risks)
12. [Implementation Roadmap](#12-implementation-roadmap)
13. [Testing and Acceptance Criteria](#13-testing-and-acceptance-criteria)
14. [Impact and Success Metrics](#14-impact-and-success-metrics)
15. [Assumptions and Open Decisions](#15-assumptions-and-open-decisions)
16. [Glossary](#16-glossary)
17. [Research and Technical Resources](#17-research-and-technical-resources)

---

# 1. Project Overview

**RESQNET** is a proposed offline-first disaster information, communication and resource-coordination platform. It is intended to help authorized field responders preserve and exchange operational information when mobile networks or internet connectivity are slow, congested, damaged or unavailable.

The core application allows responders to:

- Access preloaded maps and disaster-relevant locations without an internet connection.
- Record structured incident, infrastructure and resource-status reports.
- Save reports securely on the device while offline.
- Synchronize pending reports with a central system when internet connectivity returns.
- View relevant information through a centralized control-centre dashboard.

The broader roadmap extends this foundation with direct phone-to-phone data exchange, store-and-forward relaying between nearby devices, voice-assisted reporting, and resource-allocation recommendations.

### 1.1 Product positioning

RESQNET is not intended to be merely another disaster map or public alert application. Its central purpose is to reduce the information gap between people operating at the disaster site and the authorities coordinating the response.

### 1.2 Core proposition

**Capture information offline → preserve it locally → exchange it when a communication path exists → synchronize it with the control centre when internet connectivity returns.**

### 1.3 Project scope at a glance

| Capability | Role in the project | Status in this specification |
|---|---|---|
| Offline incident/resource reporting | Core capability | Core MVP |
| Preloaded offline maps | Core capability | Core MVP |
| Local database and pending queue | Core capability | Core MVP |
| Automatic synchronization | Core capability | Core MVP |
| Control-centre dashboard | Core capability | Core MVP |
| Verified responder access | Core capability | Core MVP |
| Direct Bluetooth phone-to-phone transfer | Resilience extension | Planned extension |
| Multi-device store-and-forward relay | Resilience extension | Advanced future feature |
| Voice communication and transcription | Communication extension | Future feature |
| Resource matching recommendations | Decision-support extension | Future feature |
| IoT and predictive analysis | Intelligence extension | Long-term future scope |

**Status note:** The project discussions describe a proposed system and development direction. This document does not claim that any feature is already implemented or production-ready. The team should update the status column as development progresses.

---

# 2. Problem Statement

During disasters, mobile networks can become congested, slow or unavailable because of infrastructure damage, power failures, physical obstructions or a sudden increase in network traffic.

Responders may then rely on walkie-talkies, phone calls, radio communication and manual reporting. These methods remain important, but they can have limitations:

- Radio communication depends on compatible equipment, channel availability and usable radio range.
- Voice updates may be difficult to record, search, organize and relay consistently.
- Manual reporting can delay the transfer of information to control centres.
- Local responders may know about a shortage or damaged route before central authorities do.
- Information can become fragmented across different teams and facilities.
- Authorities may not have a timely view of resource availability, shelter capacity or infrastructure conditions.

### 2.1 Example operational situations

- A warehouse runs out of food packets or drinking water.
- A hospital is running low on oxygen, medicines, medical supplies or available beds.
- A relief centre reaches its capacity.
- A road or bridge becomes damaged or unusable by vehicles.
- A police station or fire station requires additional personnel or supplies.
- A shelter becomes unsafe or needs evacuation support.

### 2.2 Problem summary

The key issue is not simply that communication may fail. It is that critical ground-level information may not be captured in a consistent form, preserved reliably and delivered to decision-makers as soon as a communication opportunity becomes available.

---

# 3. Vision, Objectives and Design Principles

## 3.1 Vision

To support a resilient disaster-response ecosystem in which essential operational information can be captured and preserved despite communication disruptions, and can reach the appropriate authorities when a communication path becomes available.

## 3.2 Objectives

1. Enable authorized responders to access essential regional information offline.
2. Standardize the way incidents, damage and resource shortages are reported.
3. Preserve reports locally when the device has no internet connection.
4. Synchronize pending reports reliably when connectivity returns.
5. Give control centres a consolidated view of synchronized field information.
6. Restrict sensitive operational information to authorized users.
7. Explore alternative local communication channels for nearby devices.
8. Build a foundation for better resource visibility and decision support.

## 3.3 Design principles

- **Offline-first:** Local workflows must not depend on a live internet connection.
- **Store before transmit:** A report must be safely saved before any attempt to send it.
- **Structured information:** Use defined report categories and fields rather than relying only on free-form text.
- **Clear data freshness:** Show when information was recorded and when it reached the server.
- **Least-privilege access:** Each user should see only the information required for their role.
- **Resilient synchronization:** Failed transfers should remain queued and be retried safely.
- **Human oversight:** Resource recommendations and unverified reports should not automatically trigger operational decisions.
- **Honest connectivity model:** Offline storage is not the same as communication. Data can only leave a device when some usable communication channel exists.

---

# 4. Users and Access Roles

RESQNET is designed for multiple types of users. The exact role names and permissions should be configurable by the deploying authority.

## 4.1 Field responder

Examples: police personnel, firefighters, rescue teams, field officers and authorized volunteers.

Possible permissions:

- View preloaded maps and permitted infrastructure information.
- Submit incident and damage reports.
- Submit resource requests or status updates.
- Receive reports from authorized nearby devices where peer-to-peer transfer is enabled.
- View synchronization status for reports submitted from their device.

## 4.2 Facility operator

Examples: hospital staff, warehouse personnel, shelter managers and relief-centre staff.

Possible permissions:

- Update facility capacity and availability.
- Report resource levels and shortages.
- Submit requests for supplies or assistance.
- View relevant updates for their facility.

## 4.3 Control-centre operator

Examples: local, district or state disaster-management control-centre personnel.

Possible permissions:

- View synchronized reports across authorized regions.
- Filter reports by type, severity, time, status and location.
- Review, verify, flag or resolve reports.
- View resource and facility status.
- Publish verified public information, subject to authority policy.
- Export or relay information to other authorized systems where integration is supported.

## 4.4 System administrator

Possible permissions:

- Create and manage user accounts and roles.
- Configure report categories and regions.
- Manage map packages and predefined locations.
- Configure system policies, retention and audit settings.
- Review system health and synchronization activity.

## 4.5 General public viewer

The public view is optional and should expose only information approved for public release, such as:

- Verified emergency facilities.
- Approved shelters and relief centres.
- Publicly confirmed safe or restricted areas.
- Public alerts and official instructions.

The public view must not expose sensitive responder locations, confidential facility inventories, personal information or unverified operational reports.

---

# 5. Feature Catalogue

This section treats each feature as a separate module. The first modules form the core product; later modules extend the system's resilience and intelligence.

## 5.1 Offline-First Mobile Application

**Purpose:** Provide responders with a field application that remains useful when internet connectivity is unavailable.

### Main functions

- Open the application without requiring an active network connection after the necessary initial setup.
- Display locally available map data and previously downloaded operational information.
- Create, view and edit eligible local reports according to user permissions.
- Show whether each report is a draft, pending synchronization, being transferred, synchronized or needs attention.
- Preserve unsent reports when the application closes or the device restarts.
- Resume pending synchronization when connectivity returns.

### Offline behaviour

The mobile application should use a local database and locally stored map resources. It must not depend on live API calls for essential offline screens.

### Important implementation considerations

- The application should distinguish a cached screen from genuinely usable offline data.
- Authentication for offline use must be designed deliberately. A user may need to authenticate or be provisioned while connected before entering an offline area.
- Offline permissions should have an expiry or revocation strategy appropriate to the deployment.
- Device loss or theft must be considered because local storage may contain sensitive information.

**Priority:** Core MVP.

## 5.2 Offline Maps and Geospatial Information

**Purpose:** Let responders understand their surroundings and locate disaster-relevant places without depending on live map services.

### Map content

The application may preload selected regions or administrative blocks containing:

- Hospitals and clinics.
- Police stations.
- Fire stations.
- Warehouses and supply depots.
- Relief centres and shelters.
- Important government and emergency facilities.
- Roads, bridges and other critical infrastructure.
- Other locations approved by the deploying authority.

### Map interactions

- Pan and zoom within the downloaded region.
- Display predefined points of interest using category-specific symbols.
- Show a location's name and available metadata when selected.
- Display responder-submitted incident waypoints using standardized categories.
- Filter map markers by type, severity and status.
- Show the age or last update time of relevant information.

### Standardized markers and controlled waypoints

The initial concept emphasizes predefined categories and locations rather than unrestricted random pins. The evolved application plan also includes responder-created disaster waypoints.

These can be reconciled by allowing users to create waypoints only through controlled report forms and predefined categories. A responder may select a location or use an authorized current location, but should not create an unclassified arbitrary marker.

Example categories:

- Road blocked.
- Road damaged.
- Bridge unusable.
- Building damaged.
- Flooded area.
- Fire or hazardous area.
- Medical assistance required.
- Resource shortage.
- Shelter full or unavailable.

### Offline map preparation

- An administrator or deployment team selects the operational region.
- Required map data or tiles are downloaded before deployment.
- Facility and infrastructure points are packaged with the regional map data.
- The application indicates which regions are available offline.
- Updated map packages can be downloaded when connectivity is available.

### Important limitations

- Map data can be incomplete or outdated; local authority verification is important.
- A downloaded map does not automatically contain current disaster conditions.
- The application should show map package date/version where possible.
- Device location may still depend on the phone's GNSS/GPS hardware and environmental conditions. Internet is not generally required for satellite positioning, but location accuracy is not guaranteed in every environment.
- The selected map library and tile distribution method must comply with the applicable map-data licensing and attribution requirements.

**Priority:** Core MVP.

## 5.3 Structured Incident Reporting

**Purpose:** Convert field observations into consistent, searchable records.

### Report fields

A standard incident report should support:

- Unique report ID.
- Incident category.
- Short description.
- Geographic location or selected map point.
- Severity or priority.
- Current status.
- Time observed or reported on the device.
- Reporter identity and role.
- Device or installation identifier, where appropriate.
- Optional supporting notes.
- Synchronization status.
- Server-received timestamp after successful synchronization.

### Example incident categories

- Road or bridge damage.
- Flooding or waterlogging.
- Fire or hazardous condition.
- Building or infrastructure damage.
- Medical emergency or facility shortage.
- Shelter or relief-centre issue.
- Food, water or essential-supply shortage.
- Request for personnel, equipment or assistance.

### Severity levels

A configurable severity scale can be used, for example:

- **Critical:** Immediate attention required.
- **High:** Urgent action required.
- **Medium:** Requires attention but is not immediately critical.
- **Low:** Informational or lower-priority report.

The meaning of each severity level should be defined by the deploying authority to avoid inconsistent interpretation.

### Example

`Warehouse A → Food packets → Exhausted → Critical`

The application should convert this selection into a structured record rather than storing only a sentence.

### Validation

- Require mandatory fields.
- Check that coordinates fall within a valid range.
- Confirm that the selected category and status are valid.
- Record who submitted the report.
- Permit corrections while preserving an audit history.
- Mark unverified reports clearly until reviewed where the workflow requires verification.

**Priority:** Core MVP.

## 5.4 Resource and Facility Status Reporting

**Purpose:** Give authorities a structured view of resource availability and facility capacity.

### Supported facilities

- Hospitals and medical centres.
- Warehouses and supply depots.
- Relief centres.
- Shelters.
- Police and fire stations.
- Other designated emergency facilities.

### Example resources and operational information

- Food packets.
- Drinking water.
- Oxygen cylinders or medical oxygen supply.
- Medicines and medical supplies.
- Available beds.
- Shelter capacity.
- Vehicles, fuel or equipment.
- Available personnel, where policy permits.

### Suggested resource record fields

- Facility ID and name.
- Resource type.
- Quantity or capacity.
- Unit of measurement.
- Availability status.
- Required quantity, if applicable.
- Last reported time.
- Reporter identity.
- Verification status.
- Optional notes.

### Suggested status values

- Available.
- Limited.
- Low.
- Exhausted.
- Unavailable.
- Request submitted.
- Unknown / not recently reported.

Resource information must always show its last update time. A previously reported stock level must not be presented as guaranteed current availability.

**Priority:** Core MVP, beginning with a small set of resource categories.

## 5.5 Local Storage and Pending Queue

**Purpose:** Preserve reports reliably until they can be delivered.

### Main functions

- Save a report locally before attempting transmission.
- Maintain a persistent outbox or pending synchronization queue.
- Preserve unsent data after app closure or device restart.
- Track the transfer status of each report.
- Retain the original report ID across retries.
- Prevent accidental deletion of pending reports.
- Support controlled editing and audit history.

### Suggested local statuses

| Status | Meaning |
|---|---|
| `DRAFT` | Created but not submitted by the user |
| `PENDING` | Saved locally and waiting to be sent |
| `SENDING` | A transfer attempt is in progress |
| `SYNCED` | Server or receiving device acknowledged the report |
| `RETRY_REQUIRED` | A transfer failed and should be retried |
| `NEEDS_REVIEW` | The report has a validation or conflict issue |
| `REJECTED` | A reviewer or validation rule rejected the report |

### Reliability requirements

- A report must not be removed from the queue merely because a request was attempted.
- The report should be marked synchronized only after an acknowledgement from the receiver/server.
- Repeated attempts must not create duplicate reports.
- Local timestamps and server timestamps should be stored separately.

**Priority:** Core MVP.

## 5.6 Automatic Internet Synchronization

**Purpose:** Deliver pending reports to the centralized system when internet connectivity becomes available.

### Main functions

- Monitor network availability.
- Identify pending reports in the local queue.
- Send small structured records through backend APIs.
- Retry failed requests when connectivity returns.
- Receive server acknowledgements.
- Update local synchronization status.
- Fetch relevant updates where permitted.

### Suggested synchronization sequence

1. A responder creates a report.
2. The application validates and saves the report locally.
3. The report enters the pending queue.
4. The connectivity monitor detects a usable network.
5. The sync engine sends the report to the backend.
6. The backend validates the payload and checks its unique ID.
7. The backend stores the report and returns an acknowledgement.
8. The application marks the report as synchronized.
9. If a request fails, the report remains queued for a later retry.

### Reliability mechanisms

- Unique report IDs.
- Idempotent server-side submission.
- Retry with increasing delays rather than continuous rapid retries.
- Server acknowledgement before queue completion.
- Request timeouts and error handling.
- Conflict review rather than blind overwriting.
- Optional batching of small records when appropriate.

### Conflict handling

If multiple responders submit different information about the same facility or event, RESQNET should preserve the individual reports and mark conflicting information for review. A simple timestamp comparison alone may not be sufficient to determine which report is correct.

### Important limitation

Synchronization cannot happen while every usable communication channel is unavailable. RESQNET preserves information locally and sends it when a communication opportunity becomes available.

**Priority:** Core MVP.

## 5.7 Central Control-Centre Dashboard

**Purpose:** Give authorized authorities a consolidated view of reports received from field devices.

### Main dashboard areas

- Map view of synchronized incidents and infrastructure reports.
- Incident list with category, severity, location and timestamp.
- Resource and facility status view.
- Filters for region, incident type, severity and time.
- Report detail view with reporter and synchronization metadata.
- Verification, flagging and resolution workflow.
- Indicators for old or potentially stale information.
- Summary of pending, verified, active and resolved reports.

### Suggested dashboard actions

- Review a newly synchronized report.
- Mark a report as verified, needs review or rejected.
- Add an official note or follow-up status.
- View reports affecting a selected region.
- Identify reported resource shortages.
- Publish a sanitized public update where authorized.

### Data freshness

The dashboard should distinguish:

- **Observed/reported time:** When the responder recorded the information.
- **Received time:** When the central server received it.
- **Last updated time:** When the report or resource record was most recently changed.

This distinction is important when a report is delivered long after it was first recorded.

**Priority:** Core MVP.

## 5.8 Role-Based Access and Public Information

**Purpose:** Protect sensitive operational information while allowing verified public guidance to be shared.

### Access separation

| Information | Authorized responders / authorities | General public |
|---|---:|---:|
| Detailed incident reports | Yes, based on role and region | No, unless explicitly approved |
| Internal resource stock levels | Yes, based on role | No |
| Operational waypoints | Yes, based on role | No |
| Verified shelters and emergency facilities | Yes | Yes, if approved |
| Public safety alerts | Yes | Yes, if approved |
| Responder identities and contact details | Restricted | No |

### Requirements

- Authenticate users.
- Assign role and region permissions.
- Validate access on the server, not only in the interface.
- Restrict offline access to previously provisioned users and data.
- Support revocation and expiry policies.
- Avoid exposing confidential information in public APIs or map layers.

**Priority:** Basic role separation is core; complete administrative controls can be expanded later.

## 5.9 Direct Phone-to-Phone Data Transfer

**Purpose:** Allow nearby authorized devices to exchange small emergency reports when internet access is unavailable.

This feature was introduced as an extension to the original offline reporting concept. It provides an alternative local communication path, separate from cloud synchronization.

### Proposed first implementation

An Android-first prototype can explore Bluetooth Low Energy (BLE) using a suitable device-to-device service or GATT-based transfer design.

### Example workflow

1. Phone A creates and saves an incident report.
2. Phone A searches for a nearby authorized RESQNET device.
3. The user selects or confirms the intended receiving device.
4. The devices establish a secure connection.
5. Phone A sends a compact structured report.
6. Phone B validates the sender and payload.
7. Phone B saves the report locally.
8. Phone B displays the new report as a map marker.
9. Phone B sends an acknowledgement to Phone A.

### Information that can be transferred

- Report ID.
- Original sender/device identifier.
- Incident/resource category.
- Coordinates.
- Severity/status.
- Observation timestamp.
- Optional short text description.
- Report version and integrity metadata.

### Example payload

```json
{
  "id": "R102",
  "type": "ROAD_BLOCKED",
  "latitude": 20.2961,
  "longitude": 85.8245,
  "severity": "CRITICAL",
  "observed_at": "2026-11-25T18:30:00+05:30",
  "origin_device_id": "DEVICE_A",
  "schema_version": 1
}
```

This is an illustrative structure, not a finalized API contract.

### Security and reliability considerations

- Use an authorization or pairing process to prevent arbitrary devices from injecting reports.
- Validate all received fields and payload sizes.
- Preserve the original report ID and origin metadata.
- Acknowledge receipt only after successful local persistence.
- Protect the transfer against tampering where feasible.
- Record whether a report arrived through a direct device transfer or through the central server.

### BLE limitations

- Practical range depends on devices, environment, antenna design and radio conditions; it must be measured in testing.
- BLE is suitable for small structured reports, not continuous voice streaming.
- Mobile operating systems may restrict background discovery and communication.
- Devices must have Bluetooth enabled and be within usable range.
- Direct phone-to-phone exchange is not the same as a long-range radio network.

**Priority:** Planned resilience extension; not required to prove the original offline reporting workflow.

## 5.10 Store-and-Forward / Multi-Device Relaying

**Purpose:** Allow a report to move beyond the original sender's immediate range by being carried and forwarded by participating devices.

### Example

- Phone A creates a report.
- Phone B receives it directly from A.
- Phone B later encounters Phone C and forwards the report.
- Phone C stores it and may later deliver it to an internet-connected device or control-centre gateway.

### Required protocol concepts

- **Origin ID:** Identifies the device or account that originally created the report.
- **Message ID:** Uniquely identifies the report across all relays.
- **Hop count / TTL:** Limits how many times or how far a report can be relayed.
- **Deduplication:** Prevents the same report being repeatedly stored or forwarded.
- **Expiry:** Stops forwarding information after its useful lifetime.
- **Acknowledgement:** Tracks which device has accepted the report.
- **Provenance:** Records the path or relay metadata where appropriate.
- **Priority:** Allows urgent reports to be transferred before low-priority records.

### Relay rules to define

1. A device should not repeatedly forward a report it already has.
2. A report should have a maximum hop count or expiry time.
3. The original report content and origin should remain identifiable.
4. A relay device must not silently modify the source report.
5. The receiving device must validate the report before storing it.
6. Conflicting or expired information should be flagged rather than treated as current.

### Important distinction

A collection of Bluetooth-enabled phones does not automatically form a mesh network. A store-and-forward protocol, device discovery strategy, routing rules and background-execution behaviour must be deliberately implemented and tested.

**Priority:** Advanced future feature, after direct device-to-device transfer is stable.

## 5.11 Voice Communication and Voice-to-Text

**Purpose:** Reduce manual typing and preserve voice-based operational updates as structured records.

The original idea includes a walkie-talkie-style feature in which voice communication is connected to the application and converted into text. This area contains several distinct capabilities and should be designed as separate modules.

### A. In-app push-to-talk

- Authorized users press and hold a control to record/transmit a voice message.
- The message is delivered to a selected user, team or channel.
- The recipient can listen to the message.
- Delivery status may be shown.

**Connectivity requirement:** Internet-based push-to-talk requires a working network path. A local direct connection would require a separate transport design and is not the same as conventional long-range radio.

### B. Voice-to-text transcription

- Convert a recorded voice update into text.
- Attach the transcript to an incident or resource report.
- Allow the responder to review and correct the transcript before submission.
- Preserve the original audio only where necessary and permitted by policy.

### C. Offline speech recognition

An on-device speech-recognition engine may allow transcription without internet, provided the device has a compatible model installed and sufficient processing resources. Offline support, accuracy and language availability must be tested on target devices.

### D. Multilingual support

Future versions may support transcription in languages used by local response teams. Language selection, mixed-language speech, accents and technical vocabulary require validation.

### E. Integration with physical walkie-talkies or radios

Connecting an existing radio system to RESQNET is a separate hardware/integration project. It may require:

- Compatible radio equipment or an approved audio interface.
- A gateway device that can receive radio audio and pass it to the application/backend.
- Push-to-talk control or radio interface integration.
- Permission from the radio-system owner and compliance with applicable communication rules.
- Careful handling of emergency-channel priority and audio recording policies.

An ordinary phone application cannot automatically connect to or intercept every walkie-talkie system.

### Recommended development order

1. Voice note recording within the app.
2. Transcription while online.
3. On-device/offline transcription tests.
4. Review and attach transcript to a structured report.
5. In-app push-to-talk where a suitable communication channel exists.
6. Evaluate physical radio integration separately.

**Priority:** Future feature.

## 5.12 Resource Matching and Allocation Recommendations

**Purpose:** Help authorities identify possible resources that may satisfy a reported need.

### Example scenario

A hospital reports that it is running low on oxygen. RESQNET could identify nearby facilities or warehouses that have reported available oxygen and display possible matches to authorized decision-makers.

### Required inputs

- Resource type required.
- Required quantity and unit.
- Requesting facility and location.
- Urgency or severity.
- Candidate facilities or warehouses.
- Reported available quantity.
- Last updated time and verification status.
- Road access or route condition, if available.

### Possible recommendation factors

- Whether the resource type matches.
- Whether sufficient quantity is reported.
- Distance between the source and destination.
- Road accessibility and reported blockages.
- Urgency of the request.
- Freshness and verification of the inventory data.
- Other constraints defined by authorities.

### Output

The system may present ranked candidate sources with the reason each was suggested. An authorized person should confirm the allocation.

### Safety and accuracy considerations

- A reported inventory level is not guaranteed to be current.
- The system should display the age and source of availability data.
- Recommendations should not be treated as confirmed dispatch orders.
- Final allocation remains with authorized human decision-makers.

**Priority:** Future decision-support feature.

## 5.13 Alerts and Public Safety Information

**Purpose:** Share approved information with responders or the public.

### Potential alert types

- Confirmed shelter information.
- Official evacuation instructions.
- Approved safe/unsafe area notices.
- Road closures or route restrictions.
- Public emergency instructions.
- Facility status updates approved for publication.

### Requirements

- Only authorized roles can issue official alerts.
- Every alert should include a source, issue time, region and expiry/review time where possible.
- Public-facing information must be separated from internal operational data.
- Old alerts must be marked expired or withdrawn.
- The application should not present an unverified field report as an official public instruction.

**Priority:** Optional extension after the core reporting and dashboard workflow.

## 5.14 Audit, Verification and Data Freshness

**Purpose:** Make it possible to assess who submitted information, when it was recorded, how it arrived and whether it has been reviewed.

### Suggested metadata

- Reporter ID and role.
- Device ID or app installation ID.
- Original report ID.
- Device observation time.
- Server-received time.
- Last modification time.
- Verification status.
- Reviewer ID and review time.
- Transfer source: internet sync, direct device transfer or relay.
- Report version.

### Verification states

- Unreviewed.
- Verified.
- Needs clarification.
- Conflicting information.
- Rejected.
- Resolved/closed.

### Data freshness indicators

The dashboard should make stale information visible. For example, a warehouse status reported several hours ago should not look identical to a status confirmed moments ago.

**Priority:** Basic timestamps and provenance are core; full audit and verification workflow can be expanded.

## 5.15 Future IoT and Data Analytics

**Purpose:** Extend RESQNET with automated observations and larger-scale operational insight.

### Potential IoT integrations

- Water-level or flood sensors.
- Environmental monitoring devices.
- Temperature or air-quality sensors.
- Facility-level monitoring systems.
- Equipment or storage monitoring where appropriate.

### Potential analytics

- Trends in resource shortages.
- Areas with repeated infrastructure damage reports.
- Demand patterns across shelters and hospitals.
- Report clustering and duplicate-event detection.
- Estimated resource demand based on historical and current data.

### Potential predictive capabilities

Future analysis may help authorities anticipate demand or identify developing patterns. Predictive outputs must be validated against reliable data and should be presented as decision support, not guaranteed forecasts.

**Priority:** Long-term future scope.

---

# 6. System Architecture

RESQNET is best represented as a mobile field application supported by a local data layer, one or more communication paths, a central backend and an authority dashboard.

## 6.1 Logical architecture

```text
                AUTHORIZED FIELD RESPONDERS
                            |
                            v
                 RESQNET MOBILE APPLICATION
              +-------------------------------+
              | Incident / Resource Reporting |
              | Offline Map and Waypoints     |
              | User Role and Permissions     |
              | Transfer and Sync Status      |
              +-------------------------------+
                     |               |
                     v               v
              LOCAL DATA LAYER   OFFLINE MAP DATA
              +-------------+   +----------------+
              | Local DB    |   | Map Tiles /    |
              | Report Outbox|  | POI Data        |
              | Received Data|  +----------------+
              +-------------+
                     |
            +--------+---------------------+
            |                              |
            v                              v
    INTERNET SYNCHRONIZATION       LOCAL DEVICE TRANSFER
    (when available)               (BLE / later transports)
            |                              |
            v                              v
       BACKEND API                 NEARBY RESQNET DEVICES
            |
            v
       CENTRAL DATABASE
       (PostgreSQL + PostGIS)
            |
            v
    CONTROL-CENTRE DASHBOARD
            |
            v
    REVIEW / VERIFY / COORDINATE
```

## 6.2 Mobile application layer

Responsibilities:

- User interface and navigation.
- Offline report creation and editing.
- Map display and marker interaction.
- Local authentication/session handling.
- Local database operations.
- Synchronization queue management.
- Device-to-device communication where enabled.

## 6.3 Local data layer

Responsibilities:

- Persist reports and resource updates.
- Store pending outgoing records.
- Store received peer-to-peer records.
- Store map and facility metadata.
- Track sync state, retries and report versions.

## 6.4 Communication layer

Two main communication paths are envisioned:

1. **Internet synchronization:** Mobile application ↔ backend API ↔ central database/dashboard.
2. **Local device transfer:** Responder device ↔ nearby responder device through BLE or another supported local transport.

A later version may add store-and-forward relaying across multiple devices.

## 6.5 Backend layer

Responsibilities:

- Authenticate and authorize requests.
- Validate incoming reports.
- Enforce unique IDs and idempotent submission.
- Store incident, resource and location data.
- Maintain verification and audit information.
- Provide filtered data to authorized dashboards.
- Provide controlled public information where enabled.

## 6.6 Control-centre dashboard

Responsibilities:

- Display synchronized reports.
- Visualize incidents and resources geographically.
- Filter and search operational information.
- Review and verify reports.
- Track data freshness and status.
- Support authorized coordination and decision-making.

---

# 7. Core Workflows

## 7.1 Offline incident reporting

1. Responder opens RESQNET.
2. Application loads the downloaded map and permitted local data.
3. Responder selects an incident category.
4. Responder selects a known location or records coordinates.
5. Responder selects severity and adds relevant details.
6. Application validates the form.
7. Report is stored locally with a unique ID and timestamp.
8. Report appears on the local map and in the pending queue.

## 7.2 Internet synchronization

1. The device detects a usable internet connection.
2. Sync engine selects pending reports.
3. Reports are transmitted to the backend.
4. Backend validates and stores each report idempotently.
5. Backend returns acknowledgement.
6. Device marks acknowledged reports as synchronized.
7. Control-centre dashboard displays the received information.

## 7.3 Direct phone-to-phone transfer

1. Two authorized devices enable the local transfer feature.
2. Devices discover and authenticate each other.
3. Sender selects a report or a permitted batch of reports.
4. Sender transmits the data packet.
5. Receiver validates and persists the packet.
6. Receiver acknowledges successful receipt.
7. Received report appears on the local map.

## 7.4 Resource shortage reporting

1. Facility operator selects the facility.
2. Operator selects the resource type.
3. Operator enters available quantity/status and any required quantity.
4. The application records the update with a timestamp.
5. The report is stored locally or synchronized immediately if online.
6. The control centre reviews the status and can identify reported shortages.
7. Future resource-matching functionality may suggest potential supply sources.

## 7.5 Report verification

1. A report reaches the central dashboard.
2. The dashboard labels the report as unreviewed.
3. An authorized operator checks its content and supporting context.
4. The operator marks it verified, needs clarification, conflicting or rejected.
5. The review action is recorded in the audit history.
6. Only approved information is eligible for public display.

---

# 8. Data Model and Example Payloads

The following is a suggested starting model. It should be refined during database and API design.

## 8.1 Incident report

| Field | Description |
|---|---|
| `report_id` | Globally unique report identifier |
| `incident_type` | Standardized incident category |
| `description` | Optional explanatory text |
| `latitude` / `longitude` | Report location |
| `severity` | Configured priority level |
| `status` | Current report state |
| `observed_at` | Time recorded on the responder device |
| `received_at` | Time received by the central server |
| `reporter_id` | Authenticated responder identifier |
| `device_id` | Device or installation identifier where permitted |
| `source_type` | Internet sync, direct device transfer or relay |
| `verification_status` | Review/verification state |
| `version` | Record version for update handling |

## 8.2 Resource status record

| Field | Description |
|---|---|
| `resource_record_id` | Unique record identifier |
| `facility_id` | Facility reporting the status |
| `resource_type` | Food, water, oxygen, medicine, beds, etc. |
| `available_quantity` | Reported available amount |
| `required_quantity` | Requested amount, if applicable |
| `unit` | Units such as packets, litres, cylinders or beds |
| `availability_status` | Available, limited, low, exhausted, unavailable or unknown |
| `reported_at` | Time of the update |
| `reporter_id` | Authorized person submitting the update |
| `verification_status` | Review status |

## 8.3 Facility record

A facility may contain:

- Facility ID.
- Official or approved name.
- Facility category.
- Geographic coordinates.
- Address or administrative region.
- Available public contact information, if approved.
- Capacity or resource metadata.
- Verification status.
- Last updated time.

## 8.4 Transfer metadata

For direct device transfer or relaying, a report may additionally require:

- Origin device ID.
- Current sending device ID.
- Message ID.
- Hop count or TTL.
- Expiry time.
- Payload schema version.
- Integrity/authentication metadata.
- Acknowledgement status.

## 8.5 Example resource report

```json
{
  "report_id": "RES-2048",
  "facility_id": "WH-A",
  "resource_type": "FOOD_PACKETS",
  "available_quantity": 0,
  "required_quantity": 500,
  "unit": "packets",
  "availability_status": "EXHAUSTED",
  "severity": "CRITICAL",
  "observed_at": "2026-11-25T18:30:00+05:30"
}
```

---

# 9. Recommended Technology Stack

The technology stack is a proposal and should be finalized based on team experience, target devices and hackathon constraints.

| Layer | Recommended option | Purpose |
|---|---|---|
| Mobile app | Flutter (Android-first) | Cross-platform mobile UI and application logic |
| Android-native alternative | Kotlin | Deeper Android and Bluetooth platform control |
| Mapping | MapLibre | Offline-capable map rendering and map layers |
| Map data | OpenStreetMap-based data | Base geography and points of interest |
| Local database | SQLite | Offline reports and synchronization queue |
| Device transfer | Bluetooth Low Energy (BLE/GATT) | Small nearby data packets |
| Backend API | Python + FastAPI | Authentication, validation and synchronization endpoints |
| Central database | PostgreSQL + PostGIS | Structured and geospatial data |
| Web dashboard | React / Next.js + TypeScript | Control-centre interface |
| Authentication | Token-based authentication + role-based permissions | Identity and access control |

### 9.1 Mobile framework decision

- **Flutter:** Recommended where the team wants one mobile codebase and a consistent interface across supported platforms.
- **Kotlin:** Recommended where the immediate target is Android and the team needs direct access to Android BLE, background execution and platform APIs.

For the initial prototype, an Android-first target is practical because direct phone-to-phone Bluetooth behaviour can be tested on a controlled set of devices.

### 9.2 Important architecture note

A browser-based dashboard and a mobile field application have different requirements. The dashboard may use React/Next.js, while the field application should use a mobile approach capable of local storage, offline maps and device-level communication. A normal website alone should not be assumed to provide reliable background synchronization or BLE behaviour on every phone.

---

# 10. Security, Privacy and Reliability

Disaster-response information may include sensitive facility status, operational locations and responder identities. Security must be part of the design from the beginning.

## 10.1 Authentication and authorization

- Only approved users should access operational features.
- Roles and region permissions should be checked by the backend.
- Offline access should be limited to previously provisioned users and data.
- User sessions and credentials should have expiry and revocation rules.

## 10.2 Data protection

- Use encrypted network transport for backend communication.
- Consider encrypted local storage for sensitive reports.
- Protect cryptographic keys using platform-supported secure storage where available.
- Avoid storing unnecessary personal information.
- Restrict public API responses to approved information.

## 10.3 Data integrity

- Assign unique IDs to reports.
- Validate data both on the device and server.
- Use server acknowledgements.
- Preserve original timestamps and origin metadata.
- Keep an audit trail of important changes.
- Use idempotent processing to handle retries.

## 10.4 Information verification

- Distinguish submitted information from verified information.
- Make stale data visible.
- Preserve conflicting observations for review.
- Avoid turning a single unverified report into an official public instruction.

## 10.5 Reliability

- Keep pending reports persistent.
- Retry failed transmission safely.
- Handle application closure and device restart.
- Avoid requiring large uploads for essential reporting.
- Test low battery, weak network, repeated disconnection and limited storage conditions.

---

# 11. Feasibility, Constraints and Risks

| Risk or constraint | Potential effect | Mitigation / design response |
|---|---|---|
| Complete communication loss | Central system cannot receive live updates | Preserve reports locally; use local device transfer where available; sync later |
| Network intermittency | Transfers fail partway through | Persistent queue, retries, acknowledgements and idempotent requests |
| Duplicate submissions | Repeated incident records | Unique IDs and server-side deduplication |
| Conflicting reports | Incorrect operational picture | Preserve individual observations and flag conflicts for review |
| Outdated maps | Responders may rely on old roads or facilities | Versioned map packages and visible update dates |
| Incorrect resource inventory | Poor allocation decisions | Show last-reported time and verification state |
| Unauthorized access | Sensitive data exposure | Authentication, role-based access and data protection |
| Device battery failure | Field application becomes unavailable | Battery-efficient design and operational power provisions |
| Device loss or damage | Local reports may be lost or exposed | Encrypted storage, backup/sync opportunities and device policies |
| BLE range limits | Nearby transfer may not reach distant teams | Treat BLE as short-range; evaluate relay or other transports separately |
| Background execution restrictions | Discovery or sync may pause | Platform-specific implementation and foreground/manual transfer fallback |
| Voice transcription errors | Incorrect incident details | Human review and editable transcript before submission |
| Incomplete external data | Map or facility information may be wrong | Verify important locations with local authorities |
| Overreliance on automation | Unsafe allocation or public alerts | Human approval for consequential decisions |

## 11.1 Feasibility assessment

The core workflow is feasible to prototype using established mobile storage, map rendering, backend API and database technologies. Offline map preparation and structured local reporting are achievable within a focused MVP.

The most technically uncertain extensions are reliable background peer-to-peer communication, multi-hop relaying across devices, physical radio integration and dependable offline voice recognition across devices and languages. These should be developed and tested as separate milestones rather than assumed capabilities.

---

# 12. Implementation Roadmap

The following roadmap prioritizes a demonstrable core product before advanced features.

## Phase 0 — Foundation and project setup

- Finalize platform and framework.
- Establish repository, branching and coding conventions.
- Define report categories and data fields.
- Create initial UI design system.
- Define database schema and API contracts.

**Deliverable:** Running application skeleton and agreed data model.

## Phase 1 — Offline field application

- Build login or responder provisioning flow.
- Integrate offline map rendering.
- Package a test region and predefined facilities.
- Build incident and resource reporting forms.
- Add standardized map waypoints.
- Persist records in a local database.
- Display report status and local history.

**Deliverable:** A responder can open the app offline, view the downloaded map and save a structured report.

## Phase 2 — Backend and control-centre synchronization

- Build backend report endpoints.
- Add user and role validation.
- Implement a persistent synchronization queue.
- Add connectivity monitoring and retry handling.
- Add unique IDs and server-side deduplication.
- Build the initial control-centre dashboard.
- Display synchronized incidents and resources.

**Deliverable:** A report created offline reaches the dashboard after internet connectivity returns.

## Phase 3 — Direct device-to-device transfer

- Implement nearby device discovery.
- Establish authorized BLE connection.
- Define compact report payload format.
- Transfer reports and receive acknowledgements.
- Validate and persist received reports.
- Display received reports on the map.

**Deliverable:** Two test phones exchange an incident report without internet connectivity.

## Phase 4 — Multi-device relaying

- Define message TTL and expiry rules.
- Implement duplicate detection across devices.
- Preserve origin and relay metadata.
- Add store-and-forward behaviour.
- Test multiple phones in different physical arrangements.

**Deliverable:** A report can move across more than one device under controlled test conditions.

## Phase 5 — Voice and decision-support features

- Add voice note recording.
- Add transcription and transcript review.
- Evaluate offline speech recognition.
- Add in-app push-to-talk where a supported communication path exists.
- Prototype resource matching and recommendations.
- Evaluate radio and IoT integration separately.

**Deliverable:** Optional communication and decision-support modules.

---

# 13. Testing and Acceptance Criteria

Testing should prove the behaviour of each module, not merely that the interface looks correct.

## 13.1 Core offline application tests

- The app opens when internet is unavailable after required setup.
- A downloaded map region renders without a network connection.
- Preloaded facilities and points of interest remain visible offline.
- A responder can create a valid incident report offline.
- The report persists after closing and reopening the app.
- The report appears in the local report list and on the map.

## 13.2 Synchronization tests

- A pending report remains queued while offline.
- Restoring connectivity triggers or permits synchronization.
- Successful server acknowledgement updates the local status.
- A failed transfer does not delete the local report.
- Repeating a submission does not create duplicate server records.
- Device and server timestamps remain available.

## 13.3 Dashboard tests

- Synchronized reports appear on the dashboard.
- Map location and incident category are displayed correctly.
- Filters return the expected reports.
- Unverified reports are visually distinguishable.
- Stale information is identifiable by timestamp.
- Role restrictions prevent unauthorized access.

## 13.4 Peer-to-peer tests

- Two supported Android devices can discover one another under the intended conditions.
- Authorized devices can establish a connection.
- A small structured report transfers successfully.
- Receiver validates and saves the report.
- Sender receives acknowledgement.
- Duplicate report transfer does not create a duplicate local record.
- Transfer behaviour is documented for distance, obstacles, battery and background state.

## 13.5 Voice tests

- Recorded audio is playable by the intended recipient.
- Transcription is editable before being treated as a report.
- Offline speech recognition works only on devices and languages verified by testing.
- Errors and unsupported languages are handled clearly.

## 13.6 Suggested measurable indicators

- Percentage of offline reports successfully preserved after app restart.
- Percentage of queued reports successfully synchronized in test conditions.
- Median time from connectivity restoration to server acknowledgement.
- Duplicate report rate in retry tests.
- Percentage of peer-to-peer test transfers acknowledged.
- Accuracy of location/category display after transfer.
- Battery consumption during map use and nearby discovery.
- Percentage of reports with complete mandatory fields.

The team should measure these values during testing rather than claim unverified performance numbers.

---

# 14. Impact and Success Metrics

## 14.1 Target beneficiaries

- Ground-level responders.
- Police and fire services.
- Hospitals and healthcare facilities.
- Warehouses and supply depots.
- Relief centres and shelter operators.
- NGOs and authorized volunteers.
- Government and disaster-management control centres.

## 14.2 Expected benefits

- Continuity of field information capture during network disruptions.
- Better organization of incident and resource updates.
- Reduced dependence on manually transcribing every voice update into a central record.
- Improved visibility of reported shortages and infrastructure damage.
- Better awareness of when information was observed and received.
- More informed resource prioritization.
- A foundation for local device-to-device information exchange.

## 14.3 Suggested pilot success measures

A pilot in one selected region could evaluate:

1. Whether responders can complete essential reporting tasks without internet.
2. Whether preloaded map and facility information is usable in the field.
3. Whether queued reports survive device restarts and intermittent connectivity.
4. Whether the control centre receives reports correctly after connectivity returns.
5. Whether responders can exchange small reports directly between supported nearby devices.
6. Whether authorities can identify stale, conflicting and verified information.

No specific reduction in disaster casualties, response time or resource wastage should be claimed without a properly designed evaluation.

---

# 15. Assumptions and Open Decisions

The following decisions still need confirmation by the project team.

| Topic | Current direction | Decision still required |
|---|---|---|
| Initial target platform | Android-first | Flutter or native Kotlin |
| Mobile mapping | MapLibre with downloaded map data | Exact offline map/tile packaging approach |
| Local storage | SQLite | Exact schema and encryption approach |
| Peer-to-peer transport | BLE for small reports | BLE library/API, pairing and background behaviour |
| Multi-hop relay | Store-and-forward concept | Relay protocol, TTL, expiry and routing policy |
| Backend | FastAPI | Hosting, deployment and API specification |
| Central database | PostgreSQL + PostGIS | Final schema, indexing and retention policy |
| Dashboard | React/Next.js + TypeScript | Exact screens and role permissions |
| Authentication | Verified responder accounts | Provisioning, offline session and revocation policy |
| Map region | Selected regional/block-level package | Initial pilot area and authoritative facility dataset |
| Public information | Verified/approved information only | Approval workflow and publishing authority |
| Voice-to-text | Future feature | Offline engine, supported languages and target devices |
| Radio integration | Possible future hardware integration | Compatible equipment and permissions |
| Resource recommendation | Future decision support | Scoring factors and human approval workflow |

### 15.1 Recommended first prototype boundary

For a credible first working prototype, the team should prioritize:

- One selected map region.
- A small set of predefined emergency facilities.
- A controlled list of incident categories.
- Offline incident and resource reporting.
- Persistent local storage.
- Automatic synchronization to a basic backend.
- A basic control-centre dashboard.

After this works reliably, add a two-phone BLE proof of concept. Multi-hop relaying, voice integration, IoT and intelligent allocation should remain separate extensions.

---

# 16. Glossary

| Term | Meaning |
|---|---|
| Offline-first | An application design in which essential functions use local data and do not require continuous internet access |
| Local database | Data storage maintained on the device |
| Synchronization queue / outbox | A persistent list of records waiting to be transmitted |
| Acknowledgement | Confirmation that a receiving system successfully accepted and stored a record |
| Idempotency | A property that prevents repeated processing of the same request from creating repeated effects |
| BLE | Bluetooth Low Energy, a short-range wireless technology suitable for small data exchanges |
| GATT | A BLE framework for defining services and characteristics used to exchange data |
| Store-and-forward | A method in which a device stores a message and forwards it later when another connection becomes available |
| TTL / hop count | A limit on how long or how many times a message may be relayed |
| PostGIS | A geospatial extension for PostgreSQL |
| Waypoint | A location marker associated with a defined incident, facility or report |
| GNSS / GPS | Satellite-based positioning systems used to estimate a device's location |
| Push-to-talk | A voice communication interaction in which a user presses a control to transmit audio |
| Speech-to-text | Conversion of spoken audio into written text |
| Data provenance | Information describing where a record originated and how it was transferred or changed |

---

# 17. Research and Technical Resources

The following resources were identified during project planning as useful technical starting points. The team should check current documentation and licensing before selecting implementation details.

1. **Android Developers — Offline-first architecture**  
   https://developer.android.com/topic/architecture/data-layer/offline-first  
   Useful for local data sources, synchronization and offline-first application design.

2. **OpenStreetMap**  
   https://www.openstreetmap.org/  
   Potential source of geographic data. Check applicable attribution and usage requirements for the selected data and tile services.

3. **MapLibre**  
   https://maplibre.org/  
   Mapping technology to evaluate for offline map rendering and map-layer presentation.

4. **ODK Documentation**  
   https://docs.getodk.org/  
   A useful reference for offline data collection and synchronization patterns.

5. **PostGIS Documentation**  
   https://postgis.net/documentation/  
   Reference for storing, indexing and querying geographic data in PostgreSQL.

6. **FastAPI Documentation**  
   https://fastapi.tiangolo.com/  
   Reference for backend API development.

7. **Flutter Documentation**  
   https://docs.flutter.dev/  
   Reference for cross-platform mobile application development.

8. **ITU — Common Alerting Protocol resources**  
   https://www.itu.int/  
   Reference area for standardized emergency alerting and communication concepts. Evaluate the relevant current CAP specification and local authority requirements before implementing alert interoperability.

---

## Closing Summary

RESQNET is designed to preserve the flow of operational information during disasters, even when conventional connectivity becomes unreliable. Its core is an offline-first mobile reporting workflow supported by preloaded maps, structured incident and resource records, persistent local storage, automatic synchronization and a centralized control-centre dashboard.

Direct device-to-device transfer can extend the system to nearby responders without internet. Store-and-forward relaying may extend information movement across multiple devices. Voice-to-text, push-to-talk, resource recommendations and IoT integration are further opportunities for expansion.

The project's defining principle remains:

> **RESQNET does not promise to eliminate communication failures. It aims to prevent critical information from being lost because of them.**

---

*End of document.*
