/**
 * Calfour — Order webhook for Google Sheets + Drive
 *
 * SETUP (one time):
 * 1. Create a Google Sheet with headers in row 1 (see SETUP.md).
 * 2. Create a folder in Google Drive for order files (optional but recommended).
 * 3. Extensions → Apps Script → paste this file.
 * 4. Set SCRIPT_SECRET, SPREADSHEET_ID, SHEET_NAME, DRIVE_FOLDER_ID below.
 * 5. Deploy → New deployment → Web app → Execute as: Me, Who has access: Anyone.
 * 6. Copy the Web App URL into backend .env as GOOGLE_APPS_SCRIPT_URL
 */

const SCRIPT_SECRET = 'change-this-to-a-long-random-string';
const SPREADSHEET_ID = 'YOUR_SPREADSHEET_ID_HERE';
const SHEET_NAME = 'Orders';
const DRIVE_FOLDER_ID = 'YOUR_DRIVE_FOLDER_ID_HERE'; // leave '' to use Drive root

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    if (body.secret !== SCRIPT_SECRET) {
      return jsonResponse({ ok: false, error: 'Unauthorized' }, 401);
    }

    const orderId = String(body.orderId || Date.now());
    const folder = getOrderFolder(orderId);

    const paymentUrl = saveBase64File_(folder, body.paymentScreenshot, `order-${orderId}-payment`);
    const frontUrl = saveBase64File_(folder, body.frontImage, `order-${orderId}-front`);
    const backUrl = saveBase64File_(folder, body.backImage, `order-${orderId}-back`);
    const pdfUrl = saveBase64File_(folder, body.pdf, `order-${orderId}-design`);

    const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(SHEET_NAME);
    if (!sheet) {
      throw new Error('Sheet not found: ' + SHEET_NAME);
    }

    sheet.appendRow([
      new Date(body.createdAt || new Date()),
      orderId,
      body.customerName || '',
      body.phone || '',
      body.email || '',
      body.address || '',
      body.notes || '',
      body.shirtTheme || '',
      paymentUrl,
      frontUrl,
      backUrl,
      pdfUrl,
    ]);

    return jsonResponse({
      ok: true,
      orderId: orderId,
      paymentUrl: paymentUrl,
      frontUrl: frontUrl,
      backUrl: backUrl,
      pdfUrl: pdfUrl,
    });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) }, 500);
  }
}

function getOrderFolder(orderId) {
  if (!DRIVE_FOLDER_ID) {
    return DriveApp.getRootFolder();
  }
  const root = DriveApp.getFolderById(DRIVE_FOLDER_ID);
  const name = 'Order ' + orderId;
  const existing = root.getFoldersByName(name);
  if (existing.hasNext()) {
    return existing.next();
  }
  return root.createFolder(name);
}

function saveBase64File_(folder, filePayload, baseName) {
  if (!filePayload || !filePayload.base64) {
    throw new Error('Missing file payload for ' + baseName);
  }
  const bytes = Utilities.base64Decode(filePayload.base64);
  const mimeType = filePayload.mimeType || 'application/octet-stream';
  const extension = extensionFromMime_(mimeType, filePayload.name);
  const blob = Utilities.newBlob(bytes, mimeType, baseName + extension);
  const file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return file.getUrl();
}

function extensionFromMime_(mimeType, originalName) {
  if (originalName && originalName.indexOf('.') !== -1) {
    return originalName.slice(originalName.lastIndexOf('.'));
  }
  if (mimeType.indexOf('png') !== -1) return '.png';
  if (mimeType.indexOf('jpeg') !== -1 || mimeType.indexOf('jpg') !== -1) return '.jpg';
  if (mimeType.indexOf('pdf') !== -1) return '.pdf';
  if (mimeType.indexOf('webp') !== -1) return '.webp';
  return '.bin';
}

function jsonResponse(obj, statusCode) {
  const output = ContentService.createTextOutput(JSON.stringify(obj));
  output.setMimeType(ContentService.MimeType.JSON);
  // Apps Script web apps don't support custom HTTP status codes reliably; include ok flag in body.
  return output;
}
