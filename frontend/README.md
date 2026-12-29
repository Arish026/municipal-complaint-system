# Frontend Application — Next.js 16 & Turbopack

Client-side municipal operations portal for the Municipal Complaint Management System (MCMS), engineered with Next.js 16, Turbopack, and high-contrast WCAG AAA typography.

---

## Key Portals & Core Modules

### 1. Citizen Redressal Portal
- **Grievance Lodging**: Instant validation with character limits, phone format checking, and dynamic department categorization keywords.
- **GPS Map Location Picker**: Interactive Karachi district pin-drop and landmark detection.
- **Live Ticket Tracker**: Real-time status progress timeline tracking tickets (`CMP-0001` through `CMP-0040`) or resident mobile phone numbers.

### 2. Multi-Factor Dispatch & Command Center
- **Automated Fit Scoring Engine**: Evaluates field technicians across 4 operational factors:
  1. *Workload Queue Weight (35%)*: Live active ticket load.
  2. *Skill Specialization (30%)*: Specific domain match (e.g., Pipeline Specialist, Asphalt Technician, Grid Lead).
  3. *Depot Proximity (20%)*: District zone proximity (<1.5 km, 1.5–3 km, >3 km).
  4. *SLA Urgency Rating (15%)*: Hazard priority matching.
- **One-Click Auto-Dispatch**: Automatically dispatches the #1 ranked candidate officer.
- **Escalation Alert Surveillance**: Review and authorize decision-support agent protocol recommendations (Approved / Dismissed).
- **Executive KPIs**: Real-time resolution rates and capacity metrics across all 6 Karachi municipal agencies.

### 3. Staff Workdesk
- **Mobile-Responsive Field Queue**: Technicians review assigned work orders with site location and citizen reports.
- **Two-Way Status Synchronization**: Marking orders "In Progress" or "Completed" syncs the linked citizen complaint in real time.
- **Action Remarks Logging**: Field repair documentation.

### 4. DBMS 3NF Architecture & Theory Lab (Dr. S. M. Khalid Syllabus)
- **Normalization & Anomaly Simulator**: Demonstrates the step-by-step 1NF $\to$ 2NF $\to$ 3NF decomposition and simulates Insertion, Deletion, and Modification/Update anomalies on unnormalized flat tables (0NF).
- **ANSI-SPARC 3-Level Architecture**: Visual exploration of External Level (role-tailored projections), Conceptual Level (5 3NF relations + audit log), and Internal Level (PostgreSQL/SQLite B-Tree indexes, WAL, and 8KB pages).
- **Live Relational Algebra Workbench**: Interactive query generator translating business operations into formal Relational Algebra ($\sigma, \pi, \bowtie, \gamma$) and SQL, with real-time execution against loaded data.
- **Referential Integrity & Cascades**: Foreign key delete rules matrix (`ON DELETE RESTRICT` for Citizen/Department/Staff vs. `ON DELETE CASCADE` for Work Orders) proving zero orphaned records.
- **ACID Transaction Execution**: Step-by-step atomicity visualizer of concurrent work order dispatch.
- **Connection Traps Audit**: Mathematical verification proving the schema avoids Fan Traps (§ 4.7.5) and Chasm Traps (§ 4.7.6).

---

## Architecture & Integration
- **Hybrid Live-Sync Architecture**: Connects directly to the Django REST Framework API (`http://localhost:8000/api`) when available, while providing seamless local storage offline cache resilience when the API is disconnected.
- **Status Indicator**: Persistent header indicates `🟢 Django API Live` vs `🟡 Offline Cache Mode` with a one-click re-sync trigger.
- **Typography & High-Contrast Theme**: Permanent high-contrast design using **Plus Jakarta Sans** and **JetBrains Mono** for clear visual distinction.

---

## Quickstart

```bash
cd frontend

# Install dependencies
npm install

# Environment configuration
cp .env.example .env.local

# Run development server (port 3000)
npm run dev

# Run production build validation
npm run build
```

Open [http://localhost:3000](http://localhost:3000) to view the portal.

## UI Theme & Accessibility

- **Liquid Glass Translucent Design**: Frosted translucent surfaces (`backdrop-filter: blur(...) saturate(...)`) over soft emerald/gold ambient gradients, preserving the Emerald (`#047857`), Gold (`#d97706`), Obsidian (`#06110a`), and Crisp White palette.
- **Built-in Accessibility Controls**: Navbar `A-` / `A` / `A+` font-scale switcher and `Glass` / `HC` (High Contrast) mode toggle.
