# Google Sheets + Apps Script setup (Calfour orders)

This sends each order to a Google Sheet with **clickable Drive URLs** for:

- Payment screenshot  
- Front shirt PNG  
- Back shirt PNG  
- Design PDF  

Your NestJS backend forwards orders to the script (no change to Products/Users modules).

---

## Step 1 — Create the Google Sheet

1. Open [Google Sheets](https://sheets.google.com) and create a new spreadsheet.
2. Rename the first tab to **`Orders`**.
3. Put these headers in **row 1**:

| A | B | C | D | E | F | G | H | I | J | K | L |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Created At | Order ID | Customer Name | Phone | Email | Address | Notes | Shirt Theme | Payment Screenshot URL | Front Image URL | Back Image URL | PDF URL |

4. Copy the **Spreadsheet ID** from the URL:  
   `https://docs.google.com/spreadsheets/d/THIS_PART/edit` → paste into `Code.gs` as `SPREADSHEET_ID`.

---

## Step 2 — Create a Drive folder (recommended)

1. In Google Drive, create a folder e.g. **Calfour Orders**.
2. Open the folder and copy the ID from the URL:  
   `https://drive.google.com/drive/folders/FOLDER_ID_HERE` → paste into `Code.gs` as `DRIVE_FOLDER_ID`.

Each order gets a subfolder `Order {id}` with the four files inside.

---

## Step 3 — Install the Apps Script

1. In the spreadsheet: **Extensions → Apps Script**.
2. Delete any sample code and paste everything from `Code.gs`.
3. Edit these constants at the top of `Code.gs`:
   - `SCRIPT_SECRET` — long random password (same value goes in backend `.env`)
   - `SPREADSHEET_ID` — from step 1
   - `SHEET_NAME` — `Orders` (unless you renamed the tab)
   - `DRIVE_FOLDER_ID` — from step 2 (or `''` for Drive root)
4. **Save** the project.

---

## Step 4 — Deploy as web app

1. **Deploy → New deployment**
2. Type: **Web app**
3. **Execute as:** Me  
4. **Who has access:** Anyone  
5. Deploy → authorize when prompted → copy the **Web app URL** (ends with `/exec`).

---

## Step 5 — Configure the backend

In `calfour-backend/.env` add:

```env
GOOGLE_APPS_SCRIPT_URL=https://script.google.com/macros/s/AKfycb.../exec
GOOGLE_APPS_SCRIPT_SECRET=your-same-secret-as-SCRIPT_SECRET-in-Code.gs
```

Restart the backend:

```bash
npm run start:dev
```

If `GOOGLE_APPS_SCRIPT_URL` is empty, orders still save to Postgres + `uploads/` only (Sheets sync is skipped).

---

## Step 6 — Test

1. Run frontend + backend.
2. Place a test order from the designer.
3. Check the **Orders** sheet — a new row should appear with four URL columns.
4. Open each URL — files should view/download from Drive.

---

## Troubleshooting

| Issue | Fix |
|--------|-----|
| No new row | Check backend logs for `Google Sheets sync failed`. Verify URL and secret. |
| Unauthorized | `GOOGLE_APPS_SCRIPT_SECRET` must match `SCRIPT_SECRET` in `Code.gs`. |
| Sheet not found | Tab name must match `SHEET_NAME` exactly. |
| Request too large | Reduce `EXPORT_SCALE` in frontend or compress images before send. |
| Script not authorized | Redeploy web app and complete Google authorization again. |

---

## Security notes

- Keep `SCRIPT_SECRET` private; only your backend should call the web app.
- Drive links are set to **anyone with the link can view** so URLs work in the sheet. For stricter access, change sharing in `saveBase64File_` in `Code.gs`.
