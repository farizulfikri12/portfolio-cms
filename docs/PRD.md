# PRD — Portfolio Website with CMS

## Project
- **Name:** Portfolio CMS
- **Target folder:** `/Users/farizul.fikri/OpenBot/Agents/agent-bd470e5d-5cb6-4c8b-940a-898621cc2696/portfolio-cms`
- **Tech stack:** Vue.js (frontend), Node.js (backend), PostgreSQL (database)

## 1. Product Goal
Provide a personal portfolio website with an admin CMS so the owner can manage portfolio content without code changes.

## 2. Target Users
- **Visitor (public):** views portfolio content.
- **Admin (owner):** manages all portfolio content via CMS.

## 3. Scope
### In scope
- Public portfolio pages: Home, About, Skills, Projects, Experience, Contact.
- Admin authentication and CMS dashboard.
- CRUD for projects, skills, experience, about profile, and contact messages.
- Media upload for project images.
- Contact form submission and admin inbox.

### Non-goals
- Multi-user roles beyond Admin.
- Blog/comments.
- Payment or e-commerce.
- Multi-language (initial release English/Indonesian? default Indonesian; i18n later).

## 4. Prioritized Features (MoSCoW)
### Must
- Admin login/logout.
- Manage profile/about.
- Manage projects (create/edit/delete/publish).
- Manage skills.
- Manage experience.
- View contact messages.
- Public portfolio rendering from CMS data.

### Should
- Project image upload.
- Draft/publish status for projects.
- Reorder items (skills/experience/projects).
- SEO meta fields (title/description).

### Could
- Dark mode.
- Analytics (basic page views).
- Export contact messages CSV.

### Won't (this release)
- Blog.
- Comments.
- Multi-admin.

## 5. User Stories
### Admin
- As an admin, I want to log in securely, so that only I can manage content.
- As an admin, I want to create/edit/delete projects, so that my portfolio stays current.
- As an admin, I want to upload project images, so that projects are visually presented.
- As an admin, I want to manage skills and experience, so that my profile is accurate.
- As an admin, I want to read contact messages, so that I can respond to inquiries.

### Visitor
- As a visitor, I want to view projects and details, so that I can evaluate the portfolio owner.
- As a visitor, I want to submit a contact form, so that I can reach the owner.
- As a visitor, I want fast, responsive pages, so that browsing is smooth.

## 6. User Journey (High Level)
1. Visitor opens Home → views featured projects → opens Project detail → submits contact form.
2. Admin logs in → opens CMS dashboard → edits project → publishes → visitor sees updated content.

## 7. Acceptance Criteria (Given-When-Then)
### AC-1 Admin Login
- Given valid credentials, when admin submits login, then a session/token is issued and dashboard loads.
- Given invalid credentials, when admin submits login, then an error message is shown and no session is created.

### AC-2 Project CRUD
- Given admin is authenticated, when creating a project with required fields, then project is saved and appears in CMS list.
- Given a project exists, when admin edits and saves, then changes are persisted.
- Given a project exists, when admin deletes, then it is removed from CMS and public site.

### AC-3 Publish Control
- Given a draft project, when published, then it appears on public portfolio.
- Given an unpublished project, when viewed publicly, then it is not visible.

### AC-4 Contact Form
- Given valid form input, when visitor submits, then message is stored and admin can view it.
- Given invalid email, when visitor submits, then validation error is shown and no message is stored.

### AC-5 Public Rendering
- Given published content exists, when visitor loads portfolio, then content is displayed without admin UI.

## 8. Success Metrics
- Admin can update portfolio content without redeploy.
- Public pages load under 3 seconds on standard connection.
- Zero unauthorized CMS access.
- Contact messages captured with 100% success for valid submissions.
