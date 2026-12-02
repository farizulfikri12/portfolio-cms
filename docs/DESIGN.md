# DESIGN — Portfolio CMS

UI package: `apps/web` (`@portfolio/web`). Root scripts run it with `npm run dev:web` and `npm run build:web`.

## Design Tokens
Public pages follow the Segment Six reference (forest ground, cream type, peach accent, numbered bands, large tight headings). The site does not reuse that site's copy, logo, or artwork.

### Colors
- bg: #111f18
- surface: #1b3528
- header: #213c2c
- text: #f0f1e7
- muted: #c9d4c4
- border: rgba(240, 241, 231, 0.16)
- primary (peach): #e8bc9f, ink on it #142820
- sage panel: #d0dcba
- paper: #e7dfc9
- danger: #ffb4a8
- success: #c9e2b2

Cream on forest and ink on peach stay above 4.5:1 for body text.

### Typography
- Font: Outfit, then Avenir Next, Segoe UI, sans-serif.
- Display headings: weight 400, tracking about -0.045em, size up to 88px.
- Labels and numbers: 12px, wide tracking, uppercase.

### Spacing scale (4px base): 4,8,12,16,20,24,32,40,48,64.
### Radius: controls 2px, buttons full pill.
### Shadows: sm, md, lg.
### Z-index: base 0, dropdown 10, sticky 20, modal 50, toast 60.

## Layout
- Container max 1120px, responsive grid.
- Mobile-first breakpoints: sm 640, md 768, lg 1024, xl 1280.

## UI States
All components implement default/hover/focus-visible/active/disabled/loading/empty/error/success.

## Accessibility
- Semantic HTML, keyboard navigation, focus trap in modals, ARIA labels.

## Component Inventory
- BaseButton, BaseInput, BaseCard, BaseModal, BaseToast, BaseSpinner, BaseEmptyState, BaseErrorState.
- Layout: AppHeader, AppFooter, AdminSidebar, AdminTopbar.
- Pages: Home, About, Skills, Projects, ProjectDetail, Contact, Admin Login/Dashboard/Projects/Skills/Experience/Profile/Messages.