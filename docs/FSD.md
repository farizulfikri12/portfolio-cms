# FSD — Portfolio Website with CMS

## Project
- **Name:** Portfolio CMS
- **Target folder:** `/Users/farizul.fikri/OpenBot/Agents/agent-bd470e5d-5cb6-4c8b-940a-898621cc2696/portfolio-cms`
- **Tech stack:** Vue.js (frontend), Node.js/Express (backend), PostgreSQL (database)

## 1. Functional Overview
System consists of:
- Public Vue app rendering portfolio content.
- Admin CMS (Vue routes guarded by auth).
- Node.js REST API.
- PostgreSQL persistence.

## 2. Roles & Access (RBAC)
| Role | Access |
|---|---|
| Visitor | Public pages only |
| Admin | CMS dashboard + all content CRUD + messages |

Admin-only endpoints require valid JWT/session.

## 3. Data Entities
### User (Admin)
- id (uuid), email (unique), password_hash, created_at, updated_at

### Profile
- id, full_name, title, bio, avatar_url, location, email, github_url, linkedin_url, website_url, updated_at

### Project
- id, title, slug (unique), summary, description, tech_stack (array/text), image_url, demo_url, repo_url, status (draft/published), sort_order, created_at, updated_at

### Skill
- id, name, category, level (1-5), sort_order, created_at

### Experience
- id, company, role, start_date, end_date, description, sort_order, created_at

### ContactMessage
- id, name, email, subject, message, is_read, created_at

## 4. Screen/Feature Specifications

### 4.1 Public: Home
- Display hero (name, title, short bio).
- Display featured published projects (max 6).
- CTA to Projects and Contact.

Validation: none (read-only).

### 4.2 Public: Projects List
- List published projects sorted by sort_order then created_at desc.
- Each card: image, title, summary, tech stack.

### 4.3 Public: Project Detail
- Show full description, tech stack, links.
- 404 if project not published or not found.

### 4.4 Public: Contact
- Form fields: name (required, 2-100), email (required, valid email), subject (optional, max 150), message (required, 10-2000).
- On success: show confirmation, store message.

### 4.5 Admin: Login
- Fields: email (required, valid email), password (required, min 8).
- On success: redirect to dashboard; store token securely (httpOnly cookie preferred).
- On failure: generic error "Invalid credentials".

### 4.6 Admin: Dashboard
- Summary counts: projects, skills, experience, unread messages.

### 4.7 Admin: Projects Management
- List all projects with status.
- Create/edit form:
  - title (required, 3-120)
  - slug (required, unique, lowercase letters/numbers/hyphens)
  - summary (required, 10-300)
  - description (required, min 20)
  - tech_stack (array, at least 1)
  - image upload (optional, jpg/png/webp, max 5MB)
  - demo_url/repo_url (optional, valid URL)
  - status (draft/published)
  - sort_order (integer >=0)
- Delete with confirmation.

### 4.8 Admin: Skills Management
- name (required, 2-50), category (required), level (1-5), sort_order.

### 4.9 Admin: Experience Management
- company (required), role (required), start_date (required), end_date (optional, >= start_date), description (optional), sort_order.

### 4.10 Admin: Profile Management
- full_name (required), title (required), bio (required), avatar_url (optional URL), location, email (valid email), social links (valid URLs).

### 4.11 Admin: Messages Inbox
- List messages sorted by created_at desc.
- Mark as read/unread.
- View full message.

## 5. API Contracts (High-Level)
Base: `/api`

### Auth
- POST `/auth/login` {email,password} → {user} plus httpOnly cookie
- POST `/auth/logout`
- GET `/auth/me`

### Profile
- GET `/profile` (public)
- PUT `/profile` (admin)

### Projects
- GET `/projects` (public, published only)
- GET `/projects/:slug` (public)
- GET `/admin/projects` (admin, all)
- POST `/admin/projects`
- PUT `/admin/projects/:id`
- DELETE `/admin/projects/:id`
- POST `/admin/projects/:id/image` (multipart)

### Skills
- GET `/skills`
- GET `/admin/skills`
- POST/PUT/DELETE `/admin/skills`

### Experience
- GET `/experience`
- GET `/admin/experience`
- POST/PUT/DELETE `/admin/experience`

### Messages
- POST `/contact`
- GET `/admin/messages`
- PATCH `/admin/messages/:id/read`

## 6. Validation Rules Summary
- All required fields enforced server-side.
- URLs validated.
- Email validated.
- File upload type/size validated.
- Slug uniqueness enforced at DB level.

## 7. Notifications / Audit
- Contact submission stored; optional email notification to admin (configurable).
- Audit log for admin create/update/delete actions (who, what, when).

## 8. Edge Cases
- Duplicate slug → return 409 with message.
- Upload invalid file type → 400.
- Deleting project with image → remove image file (best effort).
- Public request for draft project → 404 (do not leak existence).
- Expired/invalid token → 401 and redirect to login.

## 9. Non-Functional Requirements
- Performance: public pages < 3s on standard connection; API p95 < 500ms.
- Security: password hashing (bcrypt/argon2), JWT with expiry, rate limiting on login/contact, input validation, CORS allowlist, secure headers.
- Availability: 99% (initial), backups daily.
- Privacy: store only necessary contact data; retain messages 12 months (configurable).
- Accessibility: WCAG 2.1 AA for public pages.

## 10. Dependencies
- Vue.js, Vue Router, Pinia (frontend)
- Node.js, Express, pg (backend)
- PostgreSQL
- Multer (uploads)
- JWT/bcrypt

## 11. Open Questions
- Hosting/deployment target (DevOps to decide).
- Email notification provider (optional).
- Indonesian vs English default copy.
