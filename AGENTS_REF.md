# AGENTS.md — SAMI Project Guide

> **Convenciones detalladas**: Ver `CONVENTIONS.md` para reglas de código, naming, patrones y estrategia de refactorización.

## Overview
**SAMI** is a Laravel 6 (PHP 7.2+/8.0) web application for managing institutional evaluations, document submissions (memorias/informes), and achievement tracking. The UI is server-rendered Blade with jQuery, Bootstrap 4, Vue 2, and Chart.js on the front-end (compiled via Laravel Mix/webpack). Language: Spanish (UI, variable names, comments).

## Architecture
- **Two user domains:**
  - `admin/*` routes — administrators with `privileges:administrador` middleware
  - `/` routes (auth+verified) — institutional users (role: `institucion`)
- **Three route layers:**
  - `routes/web.php` — all web routes (two main groups: `/` and `admin/`)
  - `routes/api.php` — REST API: public document endpoints, evaluation template CRUD, admin-scoped evaluation/comment APIs
  - `app/Http/Controllers/api/` — API-specific controllers (`CommentsController`, `AchievementCommentsController`, `HistoryController`)
- **Evaluation flow:** `EvaluationTemplate` → `EvaluationTemplatePeriod` → `EvaluationInstitutions` (table: `etp_institutions`) → per-criterion scores in `etpi_scores` and `etpCriterionScores`
- **Document types** are hardcoded by ID in scopes: `document_type_id=1` = Memoria, `2` = Resumen, `4` = Informe
- **Configuration** is stored as JSON in `storage/app/configuration.json` (not DB). Access via `Configuration::get()` — returns a stdClass.
- **Reports** are generated via a JasperReports server (Tomcat container) using `app/Libraries/Jaspersoft/`.
- **Word documents** are generated with `phpoffice/phpword` and `TemplateProcessor` from `.docx` templates in `evaluationTemplate/`.
- **Notifications** in `app/Notifications/` — evaluation lifecycle (`EvaluationNotification`, `closeEvaluationNotification`, `ApprovedEvaluationNotification`, `IncompleteEvaluationNotification`, `noDocumentCloseEvaluationNotification`), document events (`DocumentNotification`, `PendingDocumentUploadNotification`), achievements (`PendingAchievementSubmissionNotification`, `StatusChangeNotification`), comments (`newCommentNotification`, `evaluationCommentsNotification`), user management (`NewUserNotification`, `ActivateAccountNotification`, `ResetPasswordNotification`).
- **Queue jobs** in `app/Jobs/` — `CloseCurrentEvaluationJob`, `CloseMemoriesEvaluationsJob`, `CloseEvaluations` handle scheduled evaluation closures via Redis.
- **Form Requests** in `app/Http/Requests/` — `UserRequest`, `DocumentRequest`, `ResourceRequest`, `InstitutionRequest` for validation.
- **Artisan Commands** in `app/Console/Commands/` — `NotifyInstitutions` (`php artisan notify:institutions`) sends email reminders to institutions with pending document submissions based on evaluation date criteria and `configuration.json` settings (`evaluation.notifyBefore` days).
- **Achievement flow:** `InstitutionAchievements` (per-institution, per-period) → `Achievement` items; status tracked via pivot table `institution_achievement_status` with `DropdownCollection` statuses (e.g., `Sometido`, `Revisado`). Managed by `InstitutionAchievementsController` (admin) and `AchievementsController` (institution).
- **Sorting** uses a polymorphic `Sorting` model (`sorteable` morphTo) for configurable report ordering.
 
## Infrastructure (Docker)
```bash
docker-compose up -d          # Start all services
docker-compose exec webserver bash  # PHP/Apache container
```
Services: `sami-webserver` (Apache+PHP), `sami-mysql` (MySQL 5.7), `sami-redis`, `sami-jasperreports` (Tomcat 9+JDK11), `sami-mariadb` (MariaDB 10.6 for JasperReports), `sami-phpmyadmin`.

## Key Commands
```bash
php artisan migrate           # Run DB migrations
php artisan db:seed           # Seed database
php artisan queue:work        # Process queued jobs (Redis)
php artisan tinker            # REPL
./vendor/bin/phpunit          # Run tests
./vendor/bin/phpspec run      # Run phpspec specs
npm run dev / npm run prod    # Compile assets (Laravel Mix/webpack)
```

## Auth & Roles
- Custom middleware `privileges` (`RoleMiddleware`) checks `auth()->user()->hasRole($role)` or `isAdmin()`.
- Admins bypass all `privileges` checks automatically.
- Key roles passed as middleware args: `administrador`, `institucion`, `liderAdministrador`.
- `InstitutionEvaluationAccess` middleware guards institution-facing evaluation results.

## Conventions
- **Models** live in `app/Models/`; `User` and `ResourceType` also exist at `app/` root (namespace `App\`) — both locations are valid legacy placements.
- Models use Eloquent query scopes extensively (e.g., `->active()`, `->memory()`, `->inform()`).
- Activity logging via `spatie/laravel-activitylog` — models using it include `LogsActivity` trait and define `$logAttributes`.
- `unread_comment_count()` helper in `app/helpers.php` uses raw SQL with `visit_to_comments` table.
- Evaluation status integers: `1`=Pendiente, `2`=Iniciada/Aprobado, `3`=Completada/Devuelto, `4`=Closed.
- `DropdownCollection` model stores enum-like values (criteria types, behaviors) keyed by `type` + `name`.

## Key Files
| File | Purpose |
|------|---------|
| `app/Http/Controllers/EvaluationController.php` | Core evaluation logic (2500+ lines) |
| `app/Models/Configuration.php` | App-wide settings from JSON file |
| `app/Models/EvaluationInstitutions.php` | Per-institution evaluation record (`etp_institutions`) |
| `app/Libraries/Jaspersoft/` | JasperReports integration (classmap-autoloaded) |
| `routes/web.php` | All web routes — two main groups: `/` and `admin/` |
| `routes/api.php` | REST API routes — public docs, evaluation template, admin evaluation/comments |
| `app/Http/Controllers/api/` | API controllers (`CommentsController`, `AchievementCommentsController`, `HistoryController`) |
| `app/Http/Controllers/InstitutionAchievementsController.php` | Admin achievements review, status management, user stats |
| `app/Console/Commands/NotifyInstitutions.php` | Scheduled institution reminder notifications |
| `evaluationTemplate/` | `.docx` templates for Word report generation |

