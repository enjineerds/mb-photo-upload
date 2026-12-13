// Paste this whole file into a new project at https://script.google.com,
// then deploy it as a web app (Execute as: Me, Who has access: Anyone).

const FOLDER_NAME = 'The Wedding of Michelle and Benjo 12.18.26';
const MAX_BYTES = 20 * 1024 * 1024;
const PAGE_SIZE = 60;

/** Run once from the editor. Authorizes Drive access and creates the shared folder. */
function setup() {
  Logger.log('Folder ready: ' + getFolder().getUrl());
}

/**
 * Forget the saved folder. Run this if you deleted the folder or want a new one
 * named FOLDER_NAME, then run setup() again. Photos in the old folder stay in Drive.
 */
function resetFolder() {
  PropertiesService.getScriptProperties().deleteProperty('FOLDER_ID');
}

function validateUpload(name, type, size) {
  if (!name || name.length > 255) return 'Bad file name.';
  if (!/^image\/[\w.+-]+$/.test(type || '')) return 'Only images can be uploaded.';
  if (!(size > 0)) return 'Empty file.';
  if (size > MAX_BYTES) return 'File is over ' + Math.round(MAX_BYTES / 1024 / 1024) + ' MB.';
  return null;
}

function doPost(e) {
  try {
    const req = JSON.parse(e.postData.contents);
    const estimatedSize = Math.floor(String(req.data || '').length * 3 / 4);
    const error = validateUpload(req.name, req.type, estimatedSize);
    if (error) return json({ error: error });
    const blob = Utilities.newBlob(Utilities.base64Decode(req.data), req.type, req.name);
    const file = getFolder().createFile(blob);
    return json({ id: file.getId() });
  } catch (err) {
    console.error(err);
    return json({ error: 'Upload failed.' });
  }
}

function doGet(e) {
  try {
    const token = e.parameter && e.parameter.token;
    const files = token
      ? DriveApp.continueFileIterator(token)
      : getFolder().searchFiles("mimeType contains 'image/' and trashed = false");
    const photos = [];
    while (photos.length < PAGE_SIZE && files.hasNext()) {
      const file = files.next();
      photos.push({ id: file.getId(), name: file.getName() });
    }
    return json({ photos: photos, nextToken: files.hasNext() ? files.getContinuationToken() : null });
  } catch (err) {
    console.error(err);
    return json({ error: 'Could not list photos.' });
  }
}

function getFolder() {
  const props = PropertiesService.getScriptProperties();
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const id = props.getProperty('FOLDER_ID');
    if (id) return DriveApp.getFolderById(id);
    const folder = DriveApp.createFolder(FOLDER_NAME);
    // View-by-link lets guests' browsers load thumbnails straight from Drive.
    folder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    props.setProperty('FOLDER_ID', folder.getId());
    return folder;
  } finally {
    lock.releaseLock();
  }
}

function json(body) {
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);
}
