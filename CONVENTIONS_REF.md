# Convenciones del Proyecto SAMI

> **Audiencia**: Desarrolladores y agentes de IA que trabajen en el proyecto.  
> **Regla de oro**: Si no está documentado aquí o en `AGENTS.md`, pregunta antes de inventar.  
> **Contexto**: SAMI es un sistema legacy maduro. Estas convenciones guían tanto el desarrollo nuevo como la refactorización progresiva del código existente.

---

## 1. Idioma / Language

| Contexto | Idioma | Ejemplo existente | Notas |
|----------|--------|-------------------|-------|
| Código (variables, funciones, clases) | Español/Inglés **mezclado** (legacy) | `$instututionEvaluations`, `scopeActive()`, `$documents_uploaded` | El código existente mezcla ambos idiomas — ver sección de refactorización |
| Comentarios en código | Español | `// Crea el registro con el timestamp actual si no existe` | Mantener español |
| Interfaz de usuario (labels, mensajes) | Español | `"Pendiente por Revisión"`, `"Memorias Institucionales"` | Vía `trans()` desde `resources/lang/es/` |
| URLs de rutas | Inglés | `/admin/evaluation`, `/achievements` | Mantener inglés |
| Nombres de tablas y columnas en BD | Inglés | `documents`, `institution_id`, `active` | Excepciones legacy: `etp_institutions`, `etpi_scores` |
| Nombres de archivos de traducción | Español | `resources/lang/es/models.php`, `messages.php` | Siempre en directorio `es/` |

### Regla para código nuevo

Siempre escribir **código nuevo** (variables, funciones, clases) en **inglés**. Mantener **comentarios en español**. Nunca mezclar idiomas dentro de un mismo nombre (`$instututionEvaluations` ← evitar).

### Formato de commits

```
<tipo>: <descripcion en español>
```

Tipos permitidos: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`

```
feat: agregar filtro por tipo de documento en evaluaciones
fix: corregir cálculo de puntuación total por institución
refactor: extraer lógica de scoring a EvaluationScoringService
```

---

## 2. Stack Tecnológico

| Capa | Tecnología | Versión | Notas |
|------|-----------|---------|-------|
| Backend | Laravel | 6.20 | PHP 7.2+ / 8.0 |
| Frontend | jQuery | 1.11 | Vanilla JS + jQuery — **no hay SPA** |
| CSS Framework | Bootstrap | 3/4 (mezclado) | Grid Bootstrap 3 en master, clases Bootstrap 4 en vistas |
| Tablas de datos | DataTables | jQuery plugin | Configurado globalmente en `master.blade.php` |
| Selectores | Select2 | jQuery plugin | Usado para dropdowns de instituciones |
| Gráficas | Chart.js | 1.x | Vía `public/js/chartjs/Chart.js` |
| Iconos | Font Awesome 5 Pro | — | Vía `public/fontawesome5pro/` — única librería permitida |
| Formularios HTML | LaravelCollective/html | 6.x | `{!! Form::select() !!}`, `{!! Form::label() !!}` |
| Generación Word | PhpOffice/PhpWord | 1.2 | Templates `.docx` en `evaluationTemplate/` |
| Reportes | JasperReports | Tomcat 9 + JDK11 | Servidor contenedor Docker separado |
| Activity Log | spatie/laravel-activitylog | 3.17 | Trait `LogsActivity` en modelos principales |
| Flash messages | laracasts/flash | 3.2.1 | `flash()->success()`, renderizado en `master.blade.php` |
| Base de datos | MySQL | 5.7 | Contenedor Docker `sami-mysql` |
| Cache/Colas | Redis | latest | Contenedor Docker `sami-redis`, driver: `predis/predis` |
| Assets build | Laravel Mix (webpack) | 2.x | `npm run dev` / `npm run prod` |
| Generación DOCX (JS) | docx.js | 7.7.0 | `public/js/docx-7.7.0.js` + `FileSaver-2.0.4.min.js` |

### Comandos esenciales

```bash
# Dentro del contenedor Docker
docker-compose exec webserver bash

php artisan migrate           # Migraciones
php artisan db:seed           # Seeds
php artisan queue:work        # Procesar colas (Redis)
php artisan tinker            # REPL
php artisan notify:institutions  # Notificar instituciones pendientes

./vendor/bin/phpunit          # Tests PHPUnit
./vendor/bin/phpspec run      # Tests phpspec

npm run dev                   # Compilar assets (desarrollo)
npm run prod                  # Compilar assets (producción)

# Después de cambios en config
php artisan config:clear
php artisan cache:clear
```

---

## 3. Roles y Control de Acceso

### Roles del sistema

| Rol (BD) | Descripción | Bypass global | Asignación |
|----------|-------------|---------------|------------|
| `webadmin` | Superadministrador — acceso total al sistema | **Sí** (`isAdmin()` y `hasRole()` siempre retornan `true`) | Manual |
| `administrador` | Administrador de memorias/evaluaciones | No (pero `isMemoriesAdmin()` incluye `webadmin`) | Manual |
| `analista` | Analista de memorias | No (pero `isMemoriesAnalyst()` incluye `webadmin`) | Manual |
| `liderAdministrador` | Líder administrativo (acceso a historial de acciones de usuarios y rankings) | No | Manual |
| `institucion` | Usuario institucional (sube documentos, ve sus evaluaciones) | No | Manual |

**Regla crítica**: El rol `webadmin` es **todopoderoso**. Los métodos `isAdmin()` y `hasRole()` en `User.php` siempre retornan `true` si el usuario tiene rol `webadmin`. **Nunca** restringir acceso al `webadmin` en ningún nivel.

### Implementación de roles (custom, NO Spatie Permission)

Los roles se gestionan con una relación `belongsToMany` entre `User` y `Role` (tabla pivot `role_user`). **No** se usa Spatie Laravel Permission para roles (solo `spatie/laravel-activitylog` para logging).

```php
// app/User.php — Métodos de verificación de rol
$user->isAdmin();           // true si tiene rol 'webadmin'
$user->isMemoriesAdmin();   // true si tiene 'administrador' O 'webadmin'
$user->isMemoriesAnalyst(); // true si tiene 'analista' O 'webadmin'
$user->hasRole('nombre');   // true si tiene el rol O es 'webadmin'
$user->hasSpecificRole('nombre'); // true SOLO si tiene exactamente ese rol
```

### Control de acceso en 2 niveles

#### Nivel 1 — Middleware de rutas (`routes/web.php`)

```php
// Grupo admin — middleware 'privileges:administrador'
Route::group(['prefix' => 'admin', 'middleware' => ['auth', 'privileges:administrador', 'bindings', 'verified']], function() {
    Route::resource('users', 'UsersController');
    // ...rutas admin
});

// Grupo institución — solo auth + verified
Route::group(['prefix' => '/', 'middleware' => ['auth', 'verified']], function() {
    Route::get('/', 'ClientController@index');
    // ...rutas institución
});

// Rutas con doble restricción
Route::get('user-informs-history/...')->middleware('privileges:liderAdministrador');
```

El middleware `privileges` (`RoleMiddleware`) hace:
1. Si la ruta contiene `*api*` → permite paso (API bypass).
2. Si el usuario `isAdmin()` (es `webadmin`) → permite paso siempre.
3. Si el usuario **no** tiene el rol especificado → redirige a `/home`.

#### Nivel 2 — Sidebar Blade (`partials/nav_left.blade.php`)

```blade
@if (Auth::user()->isAdmin() || Auth::user()->isMemoriesAdmin())
    {{-- Menú completo de administrador --}}
@endif

@if (Auth::user()->hasRole('institucion'))
    {{-- Menú limitado de institución --}}
@endif
```

Siempre verificar roles en Blade con los métodos de `User.php`. **Nunca** hardcodear nombres de roles directamente — usar los métodos `isAdmin()`, `isMemoriesAdmin()`, `hasRole()`.

### Verificación de roles en Controllers

```php
// Preferido: usar middleware en rutas (routes/web.php)
->middleware('privileges:administrador')
->middleware('privileges:liderAdministrador')

// En controller (cuando se necesita lógica más granular)
if (auth()->user()->isAdmin() || auth()->user()->isMemoriesAdmin()) {
    return redirect()->action('AdministratorController@getDashboard');
}
```

### Middleware `InstitutionEvaluationAccess`

Guarda rutas de resultados de evaluación para usuarios institucionales:
```php
Route::get('memories/{evaluation}/results', 'EvaluationController@evaluationResults')
    ->middleware('InstitutionEvaluationAccess');
```

---

## 4. Estructura de Archivos

### Backend

```
app/
├── Http/
│   ├── Controllers/
│   │   ├── Auth/                          # Autenticación Laravel
│   │   ├── api/                           # Controllers API (CommentsController, AchievementCommentsController, HistoryController)
│   │   ├── EvaluationController.php       # Lógica core de evaluaciones (2550+ líneas) ← candidato principal a refactorizar
│   │   ├── ClientController.php           # Vista principal instituciones
│   │   ├── DocumentsController.php        # CRUD documentos (1010+ líneas) ← candidato a refactorizar
│   │   ├── InstitutionAchievementsController.php  # Gestión admin de logros
│   │   ├── AchievementsController.php     # Vista instituciones para logros
│   │   ├── AdministratorController.php    # Dashboard admin
│   │   ├── ConfigurationController.php    # Configuración JSON
│   │   ├── EvaluationTemplateController.php  # Templates de evaluación
│   │   └── ...Controller.php              # CRUD estándar por entidad
│   ├── Middleware/
│   │   ├── RoleMiddleware.php             # 'privileges' — verificación de roles
│   │   └── InstitutionEvaluationAccess.php # Acceso a resultados de evaluación
│   └── Requests/
│       ├── Request.php                    # Clase base custom
│       ├── DocumentRequest.php            # Validación de documentos
│       ├── UserRequest.php                # Validación de usuarios
│       ├── InstitutionRequest.php         # Validación de instituciones
│       └── ResourceRequest.php            # Validación de recursos
├── Models/                                # Modelos Eloquent (namespace App\Models)
│   ├── Configuration.php                  # Acceso a storage/app/configuration.json
│   ├── EvaluationInstitutions.php         # Evaluación por institución
│   ├── EvaluationTemplate.php             # Template de evaluación
│   ├── EvaluationTemplatePeriod.php       # Template por período
│   ├── Document.php                       # Documentos (scopes: active, memory, inform)
│   ├── Institution.php                    # Instituciones (scopes: active, target, ranked)
│   ├── InstitutionAchievements.php        # Logros por institución
│   ├── Achievement.php                    # Items de logros
│   ├── DropdownCollection.php             # Valores enumerados (tipo + nombre)
│   ├── Sorting.php                        # Orden polymorphic (morphTo)
│   ├── VisitToComment.php                 # Tracking de lectura de comentarios
│   └── ...                                # Demás modelos
├── User.php                               # ← namespace App\ (legacy), NO en Models/
├── ResourceType.php                       # ← namespace App\ (legacy), duplicado en Models/
├── Notifications/                         # Notificaciones (mail via Queueable)
├── Jobs/                                  # Jobs de cola Redis (CloseCurrentEvaluationJob, etc.)
├── Console/Commands/
│   └── NotifyInstitutions.php             # php artisan notify:institutions
├── Libraries/Jaspersoft/                  # Integración JasperReports (classmap autoload)
└── helpers.php                            # Funciones globales (autoloaded via composer.json)
```

**Regla**: `User.php` y `ResourceType.php` existen en `app/` con namespace `App\`. Ambas ubicaciones (`App\` y `App\Models\`) son válidas por legacy. Para modelos **nuevos**, siempre usar `app/Models/` con namespace `App\Models\`.

### Frontend (Blade + Assets estáticos)

```
resources/views/
├── master.blade.php                       # Layout principal — @yield('title'), @yield('content'), @yield('footer')
├── partials/
│   ├── nav_top.blade.php                  # Barra superior autenticados
│   ├── nav_left.blade.php                 # Sidebar izquierdo (281 líneas, role-dependent)
│   ├── nav_left_public.blade.php          # Sidebar público
│   ├── nav_top_public.blade.php           # Barra superior pública
│   ├── delete_dialog.blade.php            # Modal de confirmación de eliminación
│   ├── confirm_dialog.blade.php           # Modal genérica de confirmación
│   ├── comments.blade.php                 # Componente de comentarios
│   ├── loading.blade.php                  # Spinner de carga
│   └── ...                                # Modales específicos de evaluación
├── client/                                # Vistas de usuario institucional
├── administrator/                         # Vistas de dashboard admin
├── documents/                             # CRUD documentos
├── achievements/                          # Gestión de logros
├── evaluationTemplates/                   # Templates de evaluación
├── ranking/                               # Rankings de evaluación
├── institutions/                          # Gestión de instituciones
├── users/                                 # Gestión de usuarios
├── emails/                                # Templates de email (Blade)
├── auth/                                  # Login, registro, verificación
└── errors/                                # Páginas de error

public/
├── js/
│   ├── commons.js                         # Utilidades jQuery globales (AJAX, DataTables, validación)
│   ├── jquery-1.11.1.min.js              # jQuery core
│   ├── bootstrap.js                       # Bootstrap JS
│   ├── DataTables/                        # Plugin DataTables + extensiones (buttons, responsive, export)
│   ├── chartjs/Chart.js                   # Chart.js para gráficas
│   ├── libs/select2.min.js               # Plugin Select2
│   ├── jquery.validate.js                # Plugin de validación jQuery
│   ├── jquery.fileupload*.js             # Plugin de carga de archivos
│   ├── docx-7.7.0.js                     # Generación DOCX client-side
│   └── FileSaver-2.0.4.min.js            # Descarga de archivos JS
├── css/                                   # Hojas de estilo (Bootstrap, DataTables, custom)
├── fontawesome5pro/                       # Font Awesome 5 Pro
├── images/                                # Imágenes del sistema
└── uploads/                               # Archivos subidos por usuarios
```

---

## 5. Vistas Blade y Frontend

### Layout principal (`master.blade.php`)

Todas las vistas extienden `master.blade.php` que define:

```blade
@yield('title')           {{-- Título de la página --}}
@section('header')        {{-- Barra superior + flash messages --}}
@yield('content')          {{-- Contenido principal --}}
@yield('footer')           {{-- Scripts adicionales por página --}}
```

**Patrón obligatorio para toda vista nueva:**

```blade
@extends('master')

@section('title')
    {{ trans('models.mi_titulo') }}
@endsection

@section('content')
<div id="right_side_container" class="col-sm-9 col-sm-offset-3 col-md-10 col-md-offset-2 main">
    <h1 class="page-header">{{ trans('models.mi_titulo') }}</h1>
    {{-- Contenido aquí --}}
</div>
@endsection

@section('footer')
<script type="text/javascript">
    $(document).ready(function() {
        // JavaScript específico de la página
    });
</script>
@endsection
```

**Reglas imperativas:**
- Siempre usar `@extends('master')` — **nunca** crear un layout alternativo.
- Siempre envolver el contenido en `div.col-sm-9.col-sm-offset-3.col-md-10.col-md-offset-2.main` (offset del sidebar).
- Siempre colocar JavaScript específico de la página dentro de `@section('footer')`.
- **Nunca** agregar `<script>` tags dentro de `@section('content')` — usar `@section('footer')`.
- Siempre usar `{{ trans('models.key') }}` o `{{ trans('messages.key') }}` para textos — **nunca** hardcodear strings en español en las vistas.

### Partials reutilizables

Siempre extraer HTML repetitivo a `resources/views/partials/`:

```blade
{{-- Incluir un partial --}}
@include('partials.comments', ['document' => $document])
@include('partials.delete_dialog')
@include('partials.loading')
```

Para agregar un nuevo modal de confirmación:
```blade
{{-- 1. Crear partial en partials/ --}}
{{-- 2. Incluir condicionalmente en la vista --}}
@if(isset($showConfirmDialog))
    @include('partials.confirm_dialog')
@endif
```

### Formularios con LaravelCollective

Siempre usar los helpers de `laravelcollective/html`:

```blade
{!! Form::open(['action' => 'DocumentsController@store', 'method' => 'POST', 'enctype' => 'multipart/form-data']) !!}
    {!! Form::label('name', trans('models.document_name')) !!}
    {!! Form::text('name', old('name'), ['class' => 'form-control']) !!}

    {!! Form::label('institution_id', trans('models.institution')) !!}
    {!! Form::select('institution_id', $institutions, old('institution_id'), ['id' => 'institution_id', 'class' => 'form-control']) !!}

    {!! Form::submit(trans('messages.save_changes'), ['class' => 'btn btn-primary']) !!}
{!! Form::close() !!}
```

**Nunca** usar HTML raw de `<form>` — siempre LaravelCollective. Excepción: formularios de upload con jQuery FileUpload plugin.

### DataTables

La tabla `#data_table` se inicializa **globalmente** en `master.blade.php` con idioma español y botones de export (CSV, Excel, PDF, Print, columnas visibles). Para tablas adicionales en una página:

```javascript
// En @section('footer')
$(document).ready(function() {
    $('#mi_tabla').DataTable({
        language: { /* Heredar config de master o definir aquí */ },
        dom: 'Bfrtip',
        buttons: ['copy', 'csv', 'excel', 'pdf', 'print'],
        initComplete: function() {
            $('#loading-spinner').hide();
            $('.data_table_container').show();
        }
    });
});
```

**Regla**: Siempre usar `id="data_table"` para la tabla principal (aprovecha la inicialización global). Para tablas secundarias, usar IDs diferentes y inicializar en `@section('footer')`.

### Select2

```javascript
// Patrón estándar para selects de instituciones
$('#institution_id').select2({
    placeholder: "{!! trans('models.choose_institution') !!}",
    allowClear: true
});
```

Siempre inicializar Select2 en `@section('footer')` o en `master.blade.php` si es global.

### AJAX con jQuery

Usar las funciones utilitarias de `commons.js`:

```javascript
// GET request
get(url, function(data) {
    // manejar respuesta
});

// POST request
post(url, data, function(data) {
    // manejar éxito
}, function(error) {
    // manejar error
});
```

Para AJAX nuevo, preferir el patrón jQuery estándar con CSRF token:

```javascript
$.ajax({
    type: 'POST',
    url: '/api/endpoint',
    data: { _token: '{{ csrf_token() }}', campo: valor },
    success: function(response) { /* ... */ },
    error: function(xhr) { /* ... */ }
});
```

**Nunca** usar `fetch()` ni `axios` en código nuevo dentro de Blade — mantener consistencia con jQuery.

### Flash messages

Se renderizan automáticamente en `master.blade.php` vía `@include('flash::message')` del paquete `laracasts/flash`.

```php
// En controllers — usar flash() helper
flash()->success(trans('messages.success_created', ['model' => trans('models.document')]));
flash()->error('Mensaje de error');

// O con redirect
return redirect()->back()->with('success', 'Mensaje');
```

---

## 6. Rutas

### Estructura de grupos

```php
// Grupo 1: Rutas públicas (sin auth)
Route::get('/memories/public', 'ClientController@publicMemories');

// Grupo 2: Rutas autenticadas (instituciones + admin)
Route::group(['prefix' => '/', 'middleware' => ['auth', 'verified']], function() {
    Route::get('/', 'ClientController@index');                    // Dashboard institución
    Route::resource('achievements', 'AchievementsController');    // CRUD logros
    Route::get('documentLog/{id}', 'DocumentsController@documentLog');
    // ...
});

// Grupo 3: Rutas admin exclusivas
Route::group(['prefix' => 'admin', 'middleware' => ['auth', 'privileges:administrador', 'bindings', 'verified']], function() {
    Route::resource('users', 'UsersController');
    Route::resource('evaluation', 'EvaluationController');
    // ...con sub-restricciones:
    Route::get('user-informs-history/...')->middleware('privileges:liderAdministrador');
});

// Grupo 4: API (routes/api.php)
// Públicas: /api/documents/
// Admin:    /api/admin/... (con middleware auth+privileges)
```

### Convenciones vigentes

- Siempre usar **string** controller references (Laravel 6 style): `'UsersController@index'`, **no** `[UsersController::class, 'index']`.
- `Route::resource()` para CRUD estándar.
- API controllers viven en `app/Http/Controllers/api/` — namespace corto en rutas: `'api\CommentsController'`.
- Sub-restricciones con `->middleware('privileges:rolEspecifico')` encadenado.
- **Nunca** crear nuevos prefijos de ruta fuera de `/`, `admin/` y `api/` sin aprobación.

---

## 7. Base de Datos

### Convenciones de tablas

- Tablas en **inglés**, plural, snake_case: `documents`, `institutions`, `achievements`.
- Excepciones legacy (no renombrar): `etp_institutions`, `etpi_scores`, `etpCriterionScores`, `role_user`.
- Columnas en inglés, snake_case: `institution_id`, `document_type_id`, `active`.
- Timestamps siempre incluidos: `created_at`, `updated_at`.
- Soft deletes **no** se usan actualmente — usar campo `active` (boolean `0`/`1`) para desactivar registros.

### Estados como enteros

Los estados de documentos y evaluaciones se almacenan como **enteros** (no strings):

| Entero | Documentos (`documents.status`) | Evaluaciones (`etp_institutions.status`) |
|--------|--------------------------------|------------------------------------------|
| `1` | Pendiente por Revisión | No iniciado / Pendiente |
| `2` | Aprobado | Iniciada / Aprobado |
| `3` | Devuelto | Completada / Devuelto |
| `4` | — | Cerrada / Evaluación incompleta |

**Regla**: Siempre usar los enteros en queries — **nunca** comparar contra strings de estado. Los nombres legibles se resuelven en el modelo o vista:

```php
// En DocumentsController (patrón existente)
public static $documentStatus = ["1" => "Pendiente por Revisión", "2" => "Aprobado", "3" => "Devuelto"];
```

### Tipos de documento (IDs hardcodeados)

Los scopes en `Document.php` usan IDs fijos de la tabla `document_types`:

| ID | Tipo | Scope |
|----|------|-------|
| `1` | Memoria Institucional | `->memory()` |
| `2` | Resumen Ejecutivo | `->resume()` |
| `3` | Otro | `->other()` |
| `4` | Informe | `->inform()` |

**Nunca** cambiar estos IDs en la base de datos. Siempre usar los scopes del modelo `Document` en vez de hardcodear IDs en controller nuevo.

### `DropdownCollection` — Valores enum dinámicos

Tabla `dropdown_collections` almacena valores tipo enumerado, filtrados por `type` + `name`:

```php
// Tipos existentes:
DropdownCollection::where('type', 'criteria_behaviors')->get();  // Comportamientos de criterios
DropdownCollection::where('type', 'achievement_status')->get();  // Estados de logros: 'Sometido', 'Revisado'
DropdownCollection::where('type', 'evaluation_template_type')->get();
```

**Regla**: Para nuevos valores tipo enum, **siempre** usar `DropdownCollection` — nunca crear tablas separadas para listas cortas de opciones.

### Configuración vía JSON — no BD

La configuración global se almacena en `storage/app/configuration.json`, no en base de datos:

```php
$config = Configuration::get();      // stdClass con toda la config
$period = $config->period;           // Período actual
$config->memoryUpload->state;        // ¿Está activa la carga de memorias?
$config->informUpload->state;        // ¿Está activa la carga de informes?
$config->evaluation->notifyBefore;   // Días antes para notificar (default: 7)
$config->evaluationRankingVisible;   // ¿Es visible el ranking?
$config->evaluationResultsVisible;   // ¿Son visibles los resultados?

Configuration::store($config);       // Guardar configuración
Configuration::getPeriodValues();    // Array de períodos desde 2015 hasta año actual
```

**Nunca** acceder directamente a `Storage::get('configuration.json')` — siempre usar `Configuration::get()`.

---

## 8. Patrones de Código Backend

### Modelos Eloquent

#### Scopes obligatorios

Todo modelo con campo `active` **debe** tener el scope `scopeActive`:

```php
public function scopeActive($query)
{
    $query->where('active', 1);
}
```

Usar scopes existentes en queries — **nunca** hardcodear `->where('active', 1)` en controllers:
```php
// ✅ Correcto
Document::active()->memory()->where('period', $period)->get();

// ❌ Incorrecto
Document::where('active', 1)->where('document_type_id', 1)->where('period', $period)->get();
```

#### Activity Log (`LogsActivity`)

Modelos principales **deben** usar el trait de Spatie:

```php
use Spatie\Activitylog\Traits\LogsActivity;

class Document extends Model
{
    use LogsActivity;

    protected static $logName = 'Memorias/informes';           // Nombre legible del log
    protected static $logAttributes = ['relative_url', 'url', 'active', ...]; // Campos a trackear
    protected static $ignoreChangeAttributes = ['updated_at', 'created_at'];  // Ignorar estos
    protected static $recordEvents = ['created', 'updated', 'deleted'];       // Eventos
    protected static $logOnlyDirty = true;                     // Solo cambios reales

    public function getDescriptionForEvent(string $eventName): string
    {
        $fullName = auth()->check() ? auth()->user()->fullName() : $this->user->fullName();
        return strtoupper($fullName) . " ha <b>" . trans('models.' . $eventName) . "</b> ...";
    }
}
```

**Regla**: Siempre definir `getDescriptionForEvent()` en español. El formato es: `NOMBRE_USUARIO ha ACCION ENTIDAD "nombre_del_registro"`.

#### Relaciones — usar strings de clase (patrón existente)

```php
// Patrón existente (mantener por consistencia)
return $this->belongsTo('App\Models\Institution');
return $this->hasMany('App\Models\Document');
return $this->belongsTo('App\User');  // Para User en raíz

// Para código nuevo también se acepta:
return $this->belongsTo(Institution::class);
```

### FormRequests

Todas las validaciones **deben** ir en FormRequest, no en controllers:

```php
// app/Http/Requests/DocumentRequest.php (patrón existente)
class DocumentRequest extends Request  // Extiende Request base custom
{
    public function authorize() { return true; }

    public function rules()
    {
        return [
            'document_type_id' => 'required|not_in:0',
            'institution_id'   => 'required',
            'tempurl'          => 'required|file|mimes:pdf,doc,docx,odf,zip|max:81920',
        ];
    }

    public function messages()
    {
        return [
            'document_type_id.required' => 'Debe seleccionar un tipo de documento.',
            'tempurl.max'               => 'El documento debe de tener un peso máximo de 80MB.',
        ];
    }
}
```

**Regla**: Mensajes de validación siempre en **español** dentro de `messages()`. Para mensajes genéricos compartidos, usar `resources/lang/es/validation.php`.

### Notificaciones

Todas las notificaciones extienden `Notification` con `Queueable`:

```php
use Illuminate\Notifications\Notification;
use Illuminate\Bus\Queueable;

class EvaluationNotification extends Notification
{
    use Queueable;
    // Siempre via 'mail' channel
    public function via($notifiable) { return ['mail']; }
    public function toMail($notifiable) { return (new MailMessage)->view('emails.template', $data); }
}
```

**Envío de notificaciones:**
```php
// A usuarios específicos
Notification::send($users, new DocumentNotification($data));

// A emails directamente (sin modelo User)
Notification::route('mail', $emailArray)->notify(new PendingDocumentUploadNotification($institution, $docType));
```

Templates de email viven en `resources/views/emails/` como vistas Blade simples.

### Helper global (`app/helpers.php`)

Funciones globales autoloaded vía `composer.json`. Actualmente solo contiene `unread_comment_count()`:

```php
function unread_comment_count(string $table, string $column, int $document_id, string $type): int
```

**Regla**: **Nunca** agregar más funciones globales a `helpers.php`. Para nueva lógica compartida, crear clases **Service** en `app/Services/` (ver sección de refactorización).

---

## 9. Naming Conventions

### Modelos

| Convención | Ejemplo correcto | Contraejemplo legacy (no renombrar) |
|-----------|------------------|--------------------------------------|
| PascalCase singular | `EvaluationInstitutions`, `Achievement` | `etpi_scores`, `etpCriterionScores` |
| Namespace `App\Models\` | `App\Models\Document` | `App\User`, `App\ResourceType` |

**Para modelos nuevos**: Siempre PascalCase, singular, en `app/Models/`. Nunca abreviar (`EvaluationTemplatePeriodInstitutionScores` > `etpi_scores`).

### Controllers

| Patrón | Ejemplo |
|--------|---------|
| Web CRUD | `{Entity}Controller` → `DocumentsController`, `UsersController` |
| API específicos | `api\CommentsController`, `api\AchievementCommentsController` |
| Funcionalidad especial | `AdministratorController`, `ConfigurationController` |
| Nombre plural para recursos | `InstitutionsController`, `DocumentsController` |

### Notificaciones (inconsistencia legacy)

| Estilo existente | Ejemplo |
|-----------------|---------|
| PascalCase | `EvaluationNotification`, `ApprovedEvaluationNotification` |
| camelCase (legacy) | `newCommentNotification`, `closeEvaluationNotification`, `evaluationCommentsNotification` |

**Para notificaciones nuevas**: Siempre PascalCase: `NewFeatureNotification`.

### Vistas Blade

```
resources/views/{entidad}/
├── index.blade.php      # Listado
├── create.blade.php     # Formulario de creación
├── edit.blade.php       # Formulario de edición
├── show.blade.php       # Detalle (si aplica)
```

Nombres de directorio en **minúsculas**, plural: `documents/`, `users/`, `achievements/`, `institutions/`.

### Archivos de traducción (`resources/lang/es/`)

| Archivo | Contenido |
|---------|-----------|
| `models.php` | Labels de entidades, campos de formularios, nombres de secciones de UI |
| `messages.php` | Flash messages, confirmaciones, textos genéricos de operaciones |
| `validation.php` | Mensajes de validación Laravel |
| `auth.php` | Mensajes de autenticación |
| `passwords.php` | Mensajes de reset de contraseña |
| `pagination.php` | Labels de paginación |

**Regla**: Para nuevas traducciones usar `models.php` para labels de entidades y `messages.php` para mensajes de operaciones. **Nunca** crear archivos de traducción adicionales sin justificación (el proyecto usa solo estos 6).

---

## 10. Estrategia de Refactorización Legacy

### Principio rector

**Refactorización progresiva, no rewrite.** Cada cambio debe ser retrocompatible. Nunca romper funcionalidad existente por "mejorar" código.

### Prioridad ALTA — Controllers monolíticos

| Archivo | Líneas | Problema | Estrategia |
|---------|--------|----------|------------|
| `EvaluationController.php` | 2550+ | God controller: scoring, reports, Word generation, ranking, CRUD | Extraer a Services (ver abajo) |
| `DocumentsController.php` | 1010+ | CRUD + ZIP + batch downloads + historial | Separar descarga masiva a `DocumentExportService` |
| `ClientController.php` | 308 | Instancia `EvaluationController` directamente | Mover lógica compartida a Service |

**Patrón de extracción a Service:**

```php
// Paso 1: Crear app/Services/EvaluationScoringService.php
namespace App\Services;

class EvaluationScoringService
{
    public function getTotalScore(EvaluationInstitutions $evi): float
    {
        // Mover lógica de EvaluationController::getTotalScore() aquí
    }

    public function scoreEvaluationCriteria(EvaluationInstitutions $evi, int $criteriaId, array $data): void
    {
        // Mover lógica de scoring aquí
    }
}

// Paso 2: Inyectar en controller
class EvaluationController extends Controller
{
    private $scoringService;

    public function __construct(EvaluationScoringService $scoringService)
    {
        $this->scoringService = $scoringService;
    }
}
```

**Services recomendados a crear:**

| Service | Responsabilidad | Extraer de |
|---------|----------------|------------|
| `EvaluationScoringService` | Cálculo de puntuación, scoring de criterios | `EvaluationController` |
| `EvaluationReportService` | Generación Word/PDF, templates PhpWord | `EvaluationController` |
| `DocumentExportService` | ZIP de memorias, descarga masiva | `DocumentsController` |
| `NotificationDispatchService` | Lógica de cuándo/a quién notificar | Disperso en controllers |

### Prioridad ALTA — `master.blade.php` monolítico

El archivo `master.blade.php` (370 líneas) mezcla:
- ~110 líneas de `<script>` tags de librerías
- ~130 líneas de JavaScript inline (DataTables init, Select2, utilidades)
- Layout HTML

**Estrategia de extracción:**

```blade
{{-- 1. Crear partial para scripts de librerías --}}
@include('partials.scripts_head')    {{-- jQuery, Bootstrap, DataTables CSS --}}

{{-- 2. Crear partial para scripts de pie --}}
@include('partials.scripts_footer')  {{-- DataTables init, Select2, utilidades --}}

{{-- 3. Mantener master limpio con solo estructura --}}
```

### Prioridad MEDIA — Limpieza de código

| Problema | Ejemplo | Acción |
|----------|---------|--------|
| `dd()` en producción | `dd($evi)`, `dd($documentOntimeDate)` | Eliminar todos los `dd()` — usar `Log::debug()` si se necesita |
| Código comentado | Bloques grandes de `//Route::get(...)`, `/* ... */` | Eliminar — está en Git |
| `array()` legacy | `$documents = array();` | Reemplazar por `$documents = [];` |
| Asignación dinámica en modelo | `$evi->document_id = $document->id;` (en loop del controller) | Mover a accessor o presenter |
| Try-catch vacío | `catch (\Exception $e) {}` | Siempre logear: `Log::error($e->getMessage());` |
| Imports no usados | `use Mockery\Exception;` en DocumentsController | Eliminar imports no utilizados |
| Duplicación de jQuery | jQuery DataTables cargado 2 veces en master | Eliminar duplicados |
| `Mockery\Exception` en producción | Usado en DocumentsController | Reemplazar por `\Exception` o `\RuntimeException` |

### Prioridad MEDIA — SQL raw en helpers

```php
// ACTUAL (helpers.php) — vulnerable a SQL injection
$result = \DB::select("SELECT count(*) ... WHERE user_id != $userId AND $comment_collumn_name = $document_id ...");

// REFACTORIZADO — usar bindings
$result = \DB::select(
    "SELECT count(*) AS pending_comments_count
     FROM {$comment_table_name}
     WHERE user_id != ?
       AND {$comment_collumn_name} = ?
       AND created_at > (SELECT last_visit FROM visit_to_comments WHERE document_id = ? AND user_id = ? AND type = ?)",
    [$userId, $document_id, $document_id, $userId, $visit_to_comment_type]
);
```

**Nota**: Los nombres de tabla/columna no pueden usar bindings — sanitizar con whitelist.

### Prioridad BAJA — Consistencia de naming

| Actual | Ideal | Cuándo renombrar |
|--------|-------|------------------|
| `etpi_scores` (modelo) | `EtpiScore` | Solo si se refactoriza la feature completa |
| `etpCriterionScores` (modelo) | `EtpCriterionScore` | Solo si se refactoriza la feature completa |
| `newCommentNotification` | `NewCommentNotification` | Al modificar la notificación |
| `downloadFile` (controller) | `DownloadFileController` | Al modificar las rutas de descarga |
| `$instututionEvaluations` | `$institutionEvaluations` | Al tocar esa variable (typo) |

**Regla de refactorización**: Renombrar **solo** cuando estés modificando el archivo por otra razón. Nunca hacer un PR solo de renaming masivo.

---

## 11. Git Flow

### Branches

| Branch | Propósito |
|--------|----------|
| `main` / `master` | Producción |
| `develop` | Desarrollo (branch por defecto) |
| `feature/{descripcion}` | Nuevas funcionalidades |
| `fix/{descripcion}` | Correcciones |
| `refactor/{descripcion}` | Refactorizaciones (sin cambio funcional) |

### Reglas

- Siempre commitear a `develop`, nunca directo a `main`.
- PR de `develop` a `main` para despliegue a producción.
- Título de PR en español.
- Nunca commitear `vendor/`, `node_modules/`, `storage/app/configuration.json`.
- Migraciones son **aditivas** — nunca modificar una migración ya ejecutada en producción.

---

## 12. Checklist para Nueva Funcionalidad

> Revisar antes de considerar cualquier tarea como terminada.

### Backend

- [ ] **Migración**: Tabla en inglés, plural, con timestamps. Campo `active` si la entidad puede desactivarse.
- [ ] **Modelo**: En `app/Models/`, con `scopeActive()`, `LogsActivity` si es entidad principal, `$fillable` explícito.
- [ ] **Controller**: Lógica de negocio en Service (no en controller). Usar FormRequest para validación.
- [ ] **Rutas**: En el grupo correcto (`/` o `admin/`), con middleware apropiado.
- [ ] **Traducciones**: Labels en `models.php`, mensajes en `messages.php`.

### Frontend

- [ ] **Vista Blade**: Extiende `master`. Contenido en `@section('content')`, JS en `@section('footer')`.
- [ ] **Sidebar**: Entrada en `partials/nav_left.blade.php` con verificación de roles Blade.
- [ ] **DataTables**: Si hay tabla de datos, usar `#data_table` o inicializar en `@section('footer')`.
- [ ] **Textos**: Todos los textos vía `trans()` desde archivos `lang/es/`.

### Código

- [ ] **Sin `dd()`** en código comiteado.
- [ ] **Sin código comentado** extenso (bloques de más de 3 líneas).
- [ ] **Try-catch** siempre con `Log::error()` — nunca catch vacío.
- [ ] **Tests** — `./vendor/bin/phpunit` pasa sin errores.
- [ ] **Assets** — `npm run dev` compila sin errores (si se tocaron assets).

### Integridad

- [ ] **No rompe funcionalidad existente** — probar flujos principales después del cambio.
- [ ] **Migraciones aditivas** — no se modifican migraciones ejecutadas.
- [ ] **AGENTS.md** y **CONVENTIONS.md** actualizados si cambia arquitectura, patrones o convenciones.

