// Single source of truth for the site content. Keep it in step with the résumé PDF in /public.
export const profile = {
  name: 'Mohammed Salman Uddin',
  callsign: 'SALMAN.EXE',
  roles: ['Senior Odoo Developer', 'ERP Automation Engineer', 'Technical & Functional ERP Consultant'],
  summary:
    'Senior Odoo developer with 5 years of experience in finance automation and enterprise ERP, from requirements and process mapping through development, UAT, go-live and support.',
  location: 'Riyadh, Saudi Arabia // Remote worldwide',
  email: 'er.mdsalmanuddin@gmail.com',
  links: [
    { label: 'GITHUB', href: 'https://github.com/MohdSalmanUddin' },
    { label: 'LINKEDIN', href: 'https://www.linkedin.com/in/mohammedsalmanuddin' },
    { label: 'UPWORK', href: 'https://www.upwork.com/freelancers/~01294ae0bedb9ef675?mp_source=share' },
    { label: 'FIVERR', href: 'https://www.fiverr.com/s/e6A8x9D' },
  ],
  resume: '/Mohammed%20Salman%20Uddin.pdf',
  resumeAr: '/Mohammed%20Salman%20Uddin%20-%20Arabic.pdf',
};

export const stats = [
  { value: 5, suffix: '', label: 'YEARS WITH ODOO' },
  { value: 20, suffix: '+', label: 'ODOO.SH PROJECTS' },
  { value: 6, suffix: '', label: 'ODOO VERSIONS (15–20)' },
  { value: 3, suffix: '', label: 'EMPLOYERS' },
];

export const skills = [
  { name: 'Odoo', level: 92 },
  { name: 'Python', level: 90 },
  { name: 'PostgreSQL', level: 82 },
  { name: 'JavaScript', level: 80 },
  { name: 'OWL', level: 78 },
  { name: 'QWeb', level: 85 },
  { name: 'REST APIs', level: 80 },
  { name: 'Odoo.sh', level: 85 },
  { name: 'AWS', level: 66 },
  { name: 'Git', level: 85 },
];

export const services = [
  { code: 'SVC-01', title: 'Finance Automation', text: 'VAT closing, disbursement workflows, payment allocation and reconciliation.' },
  { code: 'SVC-02', title: 'Custom Odoo Development', text: 'Modules that add what standard Odoo does not provide, in Community and Enterprise.' },
  { code: 'SVC-03', title: 'Functional Consulting', text: 'Requirement gathering, process mapping, gap analysis, UAT and go-live.' },
  { code: 'SVC-04', title: 'Accounting Reports', text: 'Interactive OWL reports, XLSX exports and custom invoice layouts.' },
  { code: 'SVC-05', title: 'System Integration', text: 'REST API integrations such as ZKTeco BioTime Cloud and Muqeem.' },
  { code: 'SVC-06', title: 'Migration & Deployment', text: 'Version migrations, Odoo.sh deployments and performance tuning.' },
];

export const missions: { id: string; period: string; title: string; org: string; url?: string; text: string; status: string }[] = [
  {
    id: 'M-03',
    period: 'MAR 2025 — PRESENT',
    title: 'Odoo Developer',
    org: 'TeleNoc Organization',
    url: 'https://telenoc.org/',
    text: 'Finance automation and enterprise ERP delivery for mainly Saudi organizations. Delivers client projects, mentors interns and junior developers, and interviews candidates.',
    status: 'ACTIVE',
  },
  {
    id: 'M-02',
    period: 'AUG 2023 — JAN 2025',
    title: 'Odoo Developer',
    org: 'Netilligence Business Systems',
    url: 'https://www.netilligence.io/',
    text: 'Customized Odoo for enterprise clients, built financial reports and migrated legacy modules (Hyderabad, remote).',
    status: 'COMPLETE',
  },
  {
    id: 'M-01',
    period: 'JAN 2022 — AUG 2023',
    title: 'Odoo Developer',
    org: 'Sidmec Technology',
    text: 'Custom Odoo modules and QWeb PDF reports in Python and XML, and defect fixing (Hyderabad).',
    status: 'COMPLETE',
  },
];

export const projects = [
  { code: 'P-01', name: 'VAT Closing for Odoo Community', text: 'Scheduled closing entries, tax lock-date advance, carryover controls and approval-gated tax payment.', tags: ['Accounting', 'VAT', 'Automation'] },
  { code: 'P-02', name: 'Disbursement Automation', text: 'Multi-stage approval through to vendor bill, payment, reconciliation and project budget control.', tags: ['Payments', 'Approvals', 'Budget'] },
  { code: 'P-03', name: 'Interactive Accounting Reports', text: 'Nine OWL reports including balance sheet, P&L, trial balance, ledgers and aged balances.', tags: ['OWL', 'Reports', 'Accounting'] },
  { code: 'P-04', name: 'Vendor Payment Allocation', text: 'Payments allocated to purchase orders, with currency checks and reconciliation on bill posting.', tags: ['Purchase', 'Reconciliation'] },
  { code: 'P-05', name: 'Tender Management', text: 'Costing, committee approvals, proposals and evaluation through to order or contract.', tags: ['Procurement', 'Workflow'] },
  { code: 'P-06', name: 'BioTime & Muqeem Integrations', text: 'REST integrations with scheduled attendance sync, retries, punch pairing and automated tests.', tags: ['Integration', 'REST API', 'HR'] },
  { code: 'P-07', name: 'HR & Governance Workflows', text: 'Overtime approvals, appraisal escalations, self-service portal and a legal approvals inbox.', tags: ['HR', 'Portal', 'Governance'] },
  { code: 'P-08', name: 'Add-on Release Registry', text: 'Release governance with checksums, approvals and OAuth cloud mirroring.', tags: ['Platform', 'OAuth'] },
];

/* ---------- Added from the résumé (the site's existing content above is unchanged) ---------- */
export const highlights: Record<string, string[]> = {
  'M-03': [
    'Delivered client projects for Majmaa, CLIS, Topnet, Jouf and Belladerm',
    'Engineered VAT closing, disbursement automation and nine OWL accounting reports',
    'Integrated ZKTeco BioTime Cloud and Muqeem over REST APIs',
    'Mentored interns, assisted junior developers and evaluated new joiners',
  ],
  'M-02': [
    'Customizations for clients including Bake Al Arab',
    'Management financial reports, complex XLSX reports and custom invoices',
    'Led migration of multiple legacy Odoo modules to newer versions',
  ],
};

export const clientWork = [
  { name: 'Aramco Stadium', odoo: '19', domain: 'Project & operations ERP', text: 'Contributed to PO-driven advance and retention payments, contract approval, budget reporting and asset close review.' },
  { name: 'Majmaa ISCS', odoo: '17', domain: 'HR & project operations', text: 'Visa/sponsorship management, 9-stage disbursement platform, Employee Self-Service portal with attendance devices and MIS reporting.' },
  { name: 'Wolffkran', odoo: '18', domain: 'Procurement & finance approvals', text: 'Multi-level procurement workflows linked to POs, stock and accounting; automated RFQs; KSA-compliant financial reports.' },
  { name: 'CNTXT', odoo: '17', domain: 'Contract management & integration', text: 'Contract approval workflow and budget-versus-actual reporting.' },
  { name: 'RNF', odoo: '18', domain: 'Budget management', text: 'Budget reservation/transfer workflows and analytic-accounting sync to stop project overspend.' },
  { name: 'Albassami', odoo: '17', domain: 'Automotive spare parts', text: 'Credit-limit enforcement, warehouse restrictions, procurement dashboards, biometric integrations.' },
  { name: 'Universal Car', odoo: '18', domain: 'Automotive service', text: 'Credit-approval workflows and a repair-workshop system with technician assignment and tracking.' },
  { name: 'MTCO', odoo: '18', domain: 'Construction costing', text: 'Job costing, progress billing, RFIs, transmittals, change orders tied to analytic accounting.' },
  { name: 'Ibraq', odoo: '18', domain: 'Retail POS', text: 'POS bundle and promotion engines with tax validation; payment rules and audit dashboards.' },
  { name: 'Belladerm', odoo: '18', domain: 'Healthcare clinic', text: 'Thermal-printer bilingual (Arabic/English) invoice templates.' },
  { name: 'NTSC', odoo: '18', domain: 'HR automation', text: 'Reusable bilingual salary and ID certificate generation.' },
  { name: 'Almehwar', odoo: '17', domain: 'HR & payroll', text: 'Credit workflows, End-of-Service calculation, leave allocation, geo-location attendance validation.' },
  { name: 'HCM Platform', odoo: '18', domain: 'Employee services & payroll', text: 'Employee transfer workflows tied to project reporting; ESS for loans, payroll and documents.' },
  { name: 'Noble', odoo: '17', domain: 'E-commerce & retail', text: 'Tamara and MyFatoorah BNPL gateways; GA4, Facebook Pixel and GTM tracking; POS combo products.' },
  { name: 'Rushd', odoo: '16', domain: 'Publishing book store', text: 'Arabic-localised sales analytics, ZID e-commerce integration, multi-branch inventory reports.' },
  { name: 'UPM', odoo: '16', domain: 'University ERP', text: 'HR and recruitment portals on Google Cloud; Odoo integrated with Oracle SIS.' },
  { name: 'Medar', odoo: '15', domain: 'Multi-branch ERP', text: 'WPS payroll compliance with KSA banking rules; unified multi-branch ERP with loan management.' },
  { name: 'Telenoc HCM', odoo: '15', domain: 'Workforce management', text: 'ZKTeco biometric attendance sync, ESS portals, automated petty cash workflows.' },
];

/** `issuer` is only filled where the credential name itself names it. Drop a scan/PDF named `<slug>.png|jpg|webp|pdf`
 *  into /public/certificates and the Certificate View shows it automatically. */
export const certificates: { slug: string; name: string; issuer?: string; field: string }[] = [
  { slug: 'odoo-developer', name: 'Odoo Developer', field: 'ERP' },
  { slug: 'huawei-hccdp', name: 'Huawei Certified Cloud Developer Professional (HCCDP), Solution Architectures', issuer: 'Huawei · Aug 2026', field: 'Cloud' },
  { slug: 'huawei-hccda', name: 'Huawei Certified Cloud Developer Associate (HCCDA)', issuer: 'Huawei · Jun 2026', field: 'Cloud' },
  { slug: 'fortinet-fca', name: 'Fortinet Certified Associate Cybersecurity (FCA)', issuer: 'Fortinet · Dec 2025', field: 'Security' },
  { slug: 'zero-trust', name: 'Zero Trust Certified Associate (ZTCA)', issuer: 'Zscaler · Feb 2024', field: 'Security' },
  { slug: 'zscaler-fundamentals', name: 'Cybersecurity Fundamentals Associate', issuer: 'Zscaler · Feb 2024', field: 'Security' },
  { slug: 'postman-api-expert', name: 'Postman API Expert', issuer: 'Canvas Credentials · Nov 2024', field: 'Engineering' },
  { slug: 'full-stack-python', name: 'Python Full Stack Developer', issuer: 'iHub Info Systems · Nov 2023', field: 'Engineering' },
];
export const certifications = certificates.map((c) => c.name);

export const education = [
  { degree: "Master's — Computer Science & Engineering", school: 'ISL Engineering College', years: '2023 – 2025' },
  { degree: "Bachelor's — Computer Science & Engineering", school: 'Shadan College of Engineering and Technology', years: '2019 – 2023' },
];

export const languages = ['English', 'Urdu', 'Hindi'];

export const techStack = [
  'Odoo v15–v20', 'Python', 'Odoo ORM', 'PostgreSQL', 'JavaScript', 'OWL', 'XML / QWeb', 'REST APIs',
  'Odoo.sh', 'CI/CD', 'AWS', 'Linux', 'Git', 'XLSX & PDF reporting',
];

export const extras = {
  site: 'salmantech.dev',
  workAuth: 'Transferable Iqama (can transfer within Saudi Arabia)',
};
