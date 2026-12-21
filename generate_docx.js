const fs = require('fs');
const { marked } = require('marked');
const HTMLtoDOCX = require('html-to-docx');

async function createDocx() {
  const doc1 = fs.readFileSync('PROJECT_DOCUMENTATION.md', 'utf-8');
  const doc2 = fs.readFileSync('ARCHITECTURE.md', 'utf-8');
  const doc3 = fs.readFileSync('DEVELOPER_QUICK_START.md', 'utf-8');

  const combinedMarkdown = `
# College Gate Pass System
## Complete Technical Project Documentation
*Technology, Architecture, Features, Database, Authentication & Developer Guide*
*Date: ${new Date().toISOString().split('T')[0]}*

---

# Quick Understanding
The College Gate Pass System is a web application that replaces manual paper gate passes. Students log in, request a pass, and their Teacher Guardian (TG) approves or declines it. The system handles all authentication, routing, role-based access, and real-time updates seamlessly.

---

${doc1}

---
# Architecture Details
${doc2}

---
# Developer Quick Start
${doc3}

---
# How Everything Connects

\`\`\`text
   Student/TG
       ↓
   Next.js Portal
       ↓
   Authentication / Middleware
       ↓
   Server Actions
       ↓
   Supabase
       ↓
   PostgreSQL
       ↓
   Realtime
       ↓
   Student/TG Portal
\`\`\`

---
# Most Important Files

| File Path | Purpose | Why a developer should know it |
| --- | --- | --- |
| \`src/app/layout.tsx\` | Root layout | Contains global providers and basic layout logic |
| \`src/app/actions/gate-pass.ts\` | Server Action | Core logic for pass creation and approval |
| \`src/app/actions/tg.ts\` | Server Action | Logic for approving/blocking students |
| \`src/middleware.ts\` | Middleware | Role separation and auth route protection |
| \`supabase/migrations/0000_create_profiles.sql\` | Schema Migration | Core user and role definition and RLS policies |
| \`src/components/realtime/student-realtime-sync.tsx\` | Client Component | Handles real-time websocket updates |
| \`src/app/student/dashboard/page.tsx\` | UI Page | Main student view |
| \`src/app/tg/dashboard/page.tsx\` | UI Page | Main TG view |

---
# For a New Developer — Read These First
1. **\`DEVELOPER_QUICK_START.md\`** (This document section) - Get a high-level view.
2. **\`src/app/layout.tsx\`** - See how providers are wrapped.
3. **\`src/middleware.ts\`** - Understand how routes are protected based on role.
4. **\`supabase/migrations/*\`** - Read through the SQL to see the schema and strict RLS rules.
5. **\`src/app/actions/auth.ts\`** - See how users log in and how their role is retrieved.
6. **\`src/app/actions/gate-pass.ts\`** - Understand how mutations occur.
7. **\`src/components/realtime/*\`** - See how client components listen to Supabase and trigger \`router.refresh()\`.
`;

  // Use marked to convert
  const htmlContent = marked.parse(combinedMarkdown);
  
  // Wrap in a complete HTML document string
  const htmlString = `<!DOCTYPE html>
  <html>
  <head><meta charset="utf-8"></head>
  <body>
  ${htmlContent}
  </body>
  </html>`;

  const docxBuffer = await HTMLtoDOCX(htmlString, null, {
    table: { row: { cantSplit: true } },
    footer: true,
    pageNumber: true
  });

  fs.writeFileSync('COLLEGE_GATE_PASS_PROJECT_DOCUMENTATION.docx', docxBuffer);
  console.log("Successfully created COLLEGE_GATE_PASS_PROJECT_DOCUMENTATION.docx");
}

createDocx().catch(console.error);
