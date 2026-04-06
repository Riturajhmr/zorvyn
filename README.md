# Finance Data Processing and Access Control API

Production-oriented Express + MongoDB API following **Clean Architecture** (Controller → Service → Repository → Model). Includes **JWT authentication**, **RBAC** (`viewer`, `analyst`, `admin`), **Joi** validation middleware, **soft deletes** for users, **indexed** finance records, **OpenAPI docs** at **`/api-docs`**, and **aggregation** dashboard endpoints.

## Requirements

- Node.js **v20+**
- MongoDB **6+** (see [Transactions](#transactions-and-mongodb))

## Setup

```bash
cp .env.example .env
# Edit .env — set MONGODB_URI and a strong JWT_SECRET (min 16 chars)

npm install
npm run seed    # creates default admin if none exists (see below)
npm run dev
```

### Interactive API documentation (Swagger UI)

After the server is running, open:

**[http://localhost:3000/api-docs](http://localhost:3000/api-docs)** (adjust host/port if needed).

The spec is generated from **`src/config/swagger.js`** plus **`@openapi` JSDoc** on files under **`src/routes/`**. `POST /auth/login` is documented with `security: []` so you can obtain a token from the UI, then **Authorize** with `Bearer <token>` for protected routes.

> **Note:** `/api-docs` is registered **before** global `helmet()` so Swagger UI’s scripts/styles load reliably. All JSON APIs still use Helmet on `/api/v1/*`.

### Seed default admin

```bash
npm run seed
```

Runs **`src/utils/seedAdmin.js`**: if no active **admin** user exists, it creates one using (by default) `admin@example.com` / `ChangeMe123!`. Override with optional env vars in `.env`:

- `SEED_ADMIN_NAME`
- `SEED_ADMIN_EMAIL`
- `SEED_ADMIN_PASSWORD`

If an admin already exists, the script exits without changes.

## How to test with Postman

1. **Import the collection**  
   In Postman: **Import** → choose **`finance_api_collection.json`** from the project root (or drag the file into Postman).

2. **Collection variables**  
   Open the collection → **Variables**. **`base_url`** defaults to **`http://localhost:5000/api/v1`**. Set this to match your server (`PORT` in `.env`; if you use port `3000`, set `base_url` to `http://localhost:3000/api/v1`). **`token`** is filled automatically after login.

3. **Login first**  
   Under **Auth** → **Login**, send the request with the sample JSON body (aligned with `npm run seed` defaults unless you changed them).  
   A **Tests** script runs on success and sets the collection variable **`token`** from the API shape **`response.data.token`** (with a fallback to **`response.token`** if present). You do not need to copy the JWT manually.

4. **Call protected routes**  
   Folders **User Management**, **Finance Records**, and **Dashboard** inherit **Bearer Token** auth using **`{{token}}`**. After a successful login, run any of those requests; they will send **`Authorization: Bearer <token>`** automatically.

5. **Optional chaining**  
   Copy a user’s **`_id`** from **List users** into the **`user_id`** collection variable for **Get user by ID**, **Update user**, etc. Copy a record **`_id`** into **`record_id`** for finance **Get / Update / Delete by ID**.

## Security middleware

- **helmet** — security headers on API traffic  
- **cors** — configurable via `CORS_ORIGIN` (comma-separated origins or `*`)  
- **express-rate-limit** — **`POST /api/v1/auth/login`**: **10** requests per **15 minutes** per IP  
- **mongo-sanitize** — Express middleware strips NoSQL operator keys from `body`, `query`, and `params` before handlers run  

## API contract

Base URL: `/api/v1`

| Method | Path | Auth / Roles | Description |
|--------|------|----------------|-------------|
| `POST` | `/auth/login` | Public (rate limited) | Login; returns JWT + user (no password). |
| `GET` | `/users` | `admin` | Paginated list of active (non–soft-deleted) users. |
| `POST` | `/users` | `admin` | Create user (password hashed in Mongoose `pre('save')`). |
| `GET` | `/users/:id` | `admin` | Get user by id. |
| `PATCH` | `/users/:id` | `admin` | Update user; password changes re-hash via `save()`. |
| `DELETE` | `/users/:id` | `admin` | Soft delete (`deletedAt`, `isActive: false`). |
| `PATCH` | `/users/:id/status` | `admin` | Set `isActive`; **MongoDB transaction** + audit log row. |
| `GET` | `/finance/dashboard/summary` | `viewer`, `analyst`, `admin` | **totalIncome**, **totalExpense**, **netBalance** in one pipeline with a single **`$facet`** stage. |
| `GET` | `/finance/dashboard/monthly-trends` | `viewer`, `analyst`, `admin` | Totals by month (`$dateToString` `%Y-%m`) and type. |
| `GET` | `/finance/records` | `viewer`, `analyst`, `admin` | List records; pagination; **default sort `createdAt` descending**; optional **`type`** (`income` \| `expense`), **`search`** (category + description), **`category`**, `userId` (admin only), `from`/`to`. |
| `GET` | `/finance/records/:id` | `viewer`, `analyst`, `admin` | Get one record (non-admins: own `userId` only). |
| `POST` | `/finance/records` | `analyst`, `admin` | Create record; `userId` body optional for **admin** (owner of the record). |
| `PATCH` | `/finance/records/:id` | `analyst`, `admin` | Update record (scoped like delete). |
| `DELETE` | `/finance/records/:id` | `analyst`, `admin` | Delete record. |

### Query parameters

- **Pagination:** `page`, `limit` where applicable.  
- **Dashboard / records:** `from`, `to` (ISO date strings), optional `userId` (**admin** only) to scope aggregations and lists.  
- **Records list:** optional **`type`**, **`category`**, **`search`** (case-insensitive match on **category** and **description**); example: `?category=food&type=expense`.

### Auth header

`Authorization: Bearer <jwt>`

Payload includes `sub` (user id) and `role`.

## Error responses

Central handler in `src/middleware/errorController.js` (re-exported from `error.js`) maps:

- Joi / validation → **400**  
- Mongoose duplicate key (`11000`) → **409**  
- JWT invalid / expired → **401**  
- `AppError` → configured status  

## Transactions and MongoDB

`PATCH /users/:id/status` uses `session.withTransaction`. **Multi-document transactions require a replica set or sharded cluster.** On a standalone `mongod`, this route will fail at runtime until you use Atlas, a local replica set, or similar.

## Project layout

```
src/
 ├── config/        (db, env, swagger)
 ├── constants/
 ├── controllers/
 ├── middleware/    (auth, validate, sanitizeMongo, error.js → errorController.js)
 ├── models/
 ├── repositories/
 ├── routes/        (@openapi JSDoc on each route)
 ├── services/
 ├── utils/         (seedAdmin.js, appError, catchAsync)
 └── validations/
server.js
finance_api_collection.json   # Postman Collection v2.1
```

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Run with `node --watch` |
| `npm start` | Run `server.js` |
| `npm run seed` | Create default admin if missing (`src/utils/seedAdmin.js`) |

## License

MIT
